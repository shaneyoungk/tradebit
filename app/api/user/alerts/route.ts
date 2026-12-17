import { randomUUID } from "node:crypto";

import { isCatalogSymbol } from "../../../../lib/market-catalog";
import { ApiRequestError, assertSameOrigin, checkRateLimit, jsonError, jsonResponse, logApiError, readJson } from "../../../../lib/http";
import { AuthRequiredError, getCurrentUserId } from "../../../../lib/user-session";
import { getUser, updateUser } from "../../../../lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const user = await getUser(userId);
    return jsonResponse({ alerts: user.alerts, source: "tradebit-backend" });
  } catch (error) {
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("user.alerts.get", error);
    return jsonError("Alerts unavailable", 502, "ALERTS_UNAVAILABLE");
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJson<{ symbol?: unknown; target?: unknown; direction?: unknown }>(request);
    const symbol = typeof body.symbol === "string" ? body.symbol.toUpperCase() : "";
    const target = Number(body.target);
    const direction: "above" | "below" | undefined = body.direction === "above" ? "above" : body.direction === "below" ? "below" : undefined;

    if (!isCatalogSymbol(symbol) || !Number.isFinite(target) || target <= 0 || target > 1_000_000_000 || !direction) {
      return jsonError("Choose a valid symbol, target price, and direction", 400, "INVALID_ALERT");
    }

    const userId = await getCurrentUserId();
    const limit = checkRateLimit(`alerts:${userId}`, 30, 60_000);
    if (!limit.allowed) return jsonError("Too many alert changes. Try again shortly.", 429, "RATE_LIMITED", { "Retry-After": String(limit.retryAfter) });
    const alert = await updateUser(userId, user => {
      const nextAlert = {
        id: randomUUID(),
        symbol,
        target: Number(target.toFixed(4)),
        direction,
        createdAt: new Date().toISOString(),
      };
      user.alerts = user.alerts.filter(existing => existing.symbol !== symbol);
      user.alerts.push(nextAlert);
      return nextAlert;
    });

    return jsonResponse({ alert, source: "tradebit-backend" }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("user.alerts.post", error);
    return jsonError("Alert could not be saved", 502, "ALERT_SAVE_FAILED");
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const symbol = new URL(request.url).searchParams.get("symbol")?.toUpperCase();
    if (symbol && !isCatalogSymbol(symbol)) return jsonError("A supported symbol is required", 400, "INVALID_SYMBOL");
    const userId = await getCurrentUserId();
    const limit = checkRateLimit(`alerts:${userId}`, 30, 60_000);
    if (!limit.allowed) return jsonError("Too many alert changes. Try again shortly.", 429, "RATE_LIMITED", { "Retry-After": String(limit.retryAfter) });
    const user = await updateUser(userId, currentUser => {
      currentUser.alerts = symbol ? currentUser.alerts.filter(alert => alert.symbol !== symbol) : [];
      return currentUser;
    });
    return jsonResponse({ alerts: user.alerts, source: "tradebit-backend" });
  } catch (error) {
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("user.alerts.delete", error);
    return jsonError("Alert could not be removed", 502, "ALERT_DELETE_FAILED");
  }
}
