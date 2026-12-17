import { randomUUID } from "node:crypto";

import { alpacaFetch, getAlpacaConfig, normalizeSnapshot, type AlpacaSnapshot } from "../../../../lib/alpaca";
import { isCatalogSymbol } from "../../../../lib/market-catalog";
import { getBuyingPower, TRADING_GUARDS } from "../../../../lib/trading-risk";
import { ApiRequestError, assertSameOrigin, checkRateLimit, jsonError, jsonResponse, logApiError, readJson } from "../../../../lib/http";
import { AuthRequiredError, getCurrentUserId } from "../../../../lib/user-session";
import { getUser, recalculateAccount, roundMoney, roundQuantity, timestamp, updateUser, type UserOrder, type UserPosition } from "../../../../lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SnapshotPayload = Record<string, AlpacaSnapshot>;

class TradingGuardrailError extends Error {}

function policyValue(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function getPolicy() {
  return {
    maxOrderQuantity: policyValue("TRADEBIT_MAX_ORDER_QUANTITY", TRADING_GUARDS.maxOrderQuantity),
    maxOrderNotional: policyValue("TRADEBIT_MAX_ORDER_NOTIONAL", TRADING_GUARDS.maxOrderNotional),
    buyingPowerReserve: Math.min(.5, Math.max(0, Number(process.env.TRADEBIT_BUYING_POWER_RESERVE) || TRADING_GUARDS.buyingPowerReserve)),
    maxLimitDeviation: Math.min(.5, Math.max(.01, Number(process.env.TRADEBIT_MAX_LIMIT_DEVIATION) || TRADING_GUARDS.maxLimitDeviation)),
  };
}

async function getReferencePrice(symbol: string) {
  const config = getAlpacaConfig();
  const snapshots = await alpacaFetch<SnapshotPayload>(`${config.dataUrl}/v2/stocks/snapshots?symbols=${encodeURIComponent(symbol)}&feed=${config.feed}`);
  const reference = normalizeSnapshot(symbol, snapshots[symbol] || {}).price;
  return reference > 0 ? reference : 0;
}

export async function GET(request: Request) {
  try {
    const userId = await getCurrentUserId();
    const symbol = new URL(request.url).searchParams.get("symbol")?.toUpperCase();
    if (symbol && !isCatalogSymbol(symbol)) return jsonError("A supported symbol is required", 400, "INVALID_SYMBOL");
    const user = await getUser(userId);
    const orders = symbol
      ? user.orders.filter(order => order.symbol === symbol)
      : user.orders;

    return jsonResponse({ orders: orders.slice(0, 100), source: "tradebit-backend" });
  } catch (error) {
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("trading.orders.get", error);
    return jsonError("Orders unavailable", 502, "ORDERS_UNAVAILABLE");
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJson<{ symbol?: unknown; qty?: unknown; side?: unknown; type?: unknown; limit_price?: unknown }>(request);
    const symbol = typeof body.symbol === "string" ? body.symbol.toUpperCase() : undefined;
    const qty = Number(body.qty);
    const side: "buy" | "sell" | undefined = body.side === "buy" ? "buy" : body.side === "sell" ? "sell" : undefined;
    const type: "market" | "limit" | undefined = body.type === "market" ? "market" : body.type === "limit" ? "limit" : undefined;
    const limitPrice = Number(body.limit_price);
    const idempotencyKey = request.headers.get("idempotency-key")?.trim() || "";

    if (!symbol || !isCatalogSymbol(symbol) || !Number.isFinite(qty) || qty <= 0 || qty > 1_000_000 || !side || !type || (type === "limit" && (!Number.isFinite(limitPrice) || limitPrice <= 0))) {
      return jsonError("Choose a valid symbol, quantity, side, and order type", 400, "INVALID_ORDER");
    }
    if (idempotencyKey && !/^[A-Za-z0-9._~-]{8,80}$/.test(idempotencyKey)) {
      return jsonError("Idempotency-Key must contain 8 to 80 safe characters", 400, "INVALID_IDEMPOTENCY_KEY");
    }

    const policy = getPolicy();
    if (qty > policy.maxOrderQuantity) {
      throw new TradingGuardrailError(`Order blocked: maximum quantity is ${policy.maxOrderQuantity.toLocaleString()} shares.`);
    }

    // Alpaca is used here only as the external market-data reference for a
    // paper fill. Account state and the resulting order never leave Tradebit.
    const userId = await getCurrentUserId();
    const limit = checkRateLimit(`orders:${userId}`, 30, 60_000);
    if (!limit.allowed) return jsonError("Too many order attempts. Try again shortly.", 429, "RATE_LIMITED", { "Retry-After": String(limit.retryAfter) });

    const referencePrice = await getReferencePrice(symbol);
    if (!referencePrice || !Number.isFinite(referencePrice)) {
      throw new TradingGuardrailError("Order blocked: a current reference price is unavailable.");
    }

    if (type === "limit" && Math.abs(limitPrice - referencePrice) / referencePrice > policy.maxLimitDeviation) {
      throw new TradingGuardrailError(`Order blocked: limit price must be within ${Math.round(policy.maxLimitDeviation * 100)}% of the current reference price.`);
    }

    const fillPrice = type === "limit" ? limitPrice : referencePrice;
    const notional = qty * fillPrice;
    if (!Number.isFinite(notional) || notional > policy.maxOrderNotional) {
      throw new TradingGuardrailError(`Order blocked: maximum order value is $${policy.maxOrderNotional.toLocaleString()}.`);
    }

    const result = await updateUser(userId, user => {
      const idempotentOrderId = idempotencyKey ? `tradebit-${idempotencyKey}` : undefined;
      const existingOrder = idempotentOrderId ? user.orders.find(existing => existing.client_order_id === idempotentOrderId) : undefined;
      if (existingOrder) return { order: existingOrder, duplicate: true };

      const cash = Number(user.account.cash || 0);
      if (!Number.isFinite(cash) || cash < 0) throw new TradingGuardrailError("Order blocked: account cash is unavailable.");
      const availableAfterReserve = getBuyingPower(cash, policy.buyingPowerReserve);

      if (side === "buy" && notional > availableAfterReserve) {
        throw new TradingGuardrailError(`Order blocked: keep ${(policy.buyingPowerReserve * 100).toFixed(0)}% of buying power available.`);
      }

      const positionIndex = user.positions.findIndex(position => position.symbol === symbol);
      const existing = positionIndex >= 0 ? user.positions[positionIndex] : undefined;
      const held = Number(existing?.qty || 0);

      if (side === "sell" && !held) {
        throw new TradingGuardrailError(`Order blocked: you do not hold any ${symbol} shares.`);
      }
      if (side === "sell" && qty > held) {
        throw new TradingGuardrailError(`Order blocked: you can sell up to ${held} ${symbol} shares.`);
      }

      if (side === "buy") {
        const nextQuantity = held + qty;
        const averageEntry = ((held * Number(existing?.avg_entry_price || 0)) + notional) / nextQuantity;
        const nextPosition: UserPosition = {
          asset_id: existing?.asset_id || `asset-${symbol.toLowerCase()}`,
          symbol,
          exchange: "NASDAQ",
          asset_class: "us_equity",
          qty: roundQuantity(nextQuantity),
          avg_entry_price: roundMoney(averageEntry),
          side: "long",
          market_value: roundMoney(nextQuantity * fillPrice),
          cost_basis: roundMoney(nextQuantity * averageEntry),
          unrealized_pl: "0.00",
          unrealized_plpc: "0.00",
          unrealized_intraday_pl: "0.00",
          unrealized_intraday_plpc: "0.00",
          updated_at: timestamp(),
        };

        if (positionIndex >= 0) user.positions[positionIndex] = nextPosition;
        else user.positions.push(nextPosition);
        user.account.cash = roundMoney(Number(user.account.cash) - notional);
      } else {
        const remaining = held - qty;
        if (remaining <= 0) user.positions.splice(positionIndex, 1);
        else if (existing) {
          existing.qty = roundQuantity(remaining);
          existing.market_value = roundMoney(remaining * fillPrice);
          existing.cost_basis = roundMoney(remaining * Number(existing.avg_entry_price));
          existing.unrealized_pl = "0.00";
          existing.unrealized_plpc = "0.00";
          existing.unrealized_intraday_pl = "0.00";
          existing.unrealized_intraday_plpc = "0.00";
          existing.updated_at = timestamp();
        }
        user.account.cash = roundMoney(Number(user.account.cash) + notional);
      }

      const submittedAt = timestamp();
      const createdOrder: UserOrder = {
        id: randomUUID(),
        client_order_id: idempotentOrderId || `tradebit-${randomUUID().slice(0, 8)}`,
        user_id: user.id,
        symbol,
        asset_class: "us_equity" as const,
        exchange: "NASDAQ",
        qty: roundQuantity(qty),
        filled_qty: roundQuantity(qty),
        side,
        type,
        time_in_force: "day" as const,
        limit_price: type === "limit" ? roundMoney(limitPrice) : null,
        filled_avg_price: roundMoney(fillPrice),
        status: "filled" as const,
        submitted_at: submittedAt,
        filled_at: submittedAt,
      };

      user.orders.unshift(createdOrder);
      recalculateAccount(user);
      return { order: createdOrder, duplicate: false };
    });

    const updatedUser = await getUser(userId);
    return jsonResponse({ order: result.order, duplicate: result.duplicate, account: updatedUser.account, positions: updatedUser.positions, source: "tradebit-backend" }, { status: result.duplicate ? 200 : 201 });
  } catch (error) {
    if (error instanceof TradingGuardrailError) return jsonError(error.message, 409, "TRADING_GUARDRAIL");
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("trading.orders.post", error);
    return jsonError("Order could not be submitted", 502, "ORDER_SUBMISSION_FAILED");
  }
}
