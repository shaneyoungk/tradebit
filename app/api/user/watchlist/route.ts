import { isCatalogSymbol } from "../../../../lib/market-catalog";
import { ApiRequestError, assertSameOrigin, checkRateLimit, jsonError, jsonResponse, logApiError, readJson } from "../../../../lib/http";
import { AuthRequiredError, getCurrentUserId } from "../../../../lib/user-session";
import { getUser, updateUser } from "../../../../lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sanitizeSymbols(value: unknown) {
  if (!Array.isArray(value)) return null;
  if (value.length > 50 || value.some(symbol => typeof symbol !== "string")) return null;
  const normalized = value.map(symbol => (symbol as string).toUpperCase());
  if (normalized.some(symbol => !isCatalogSymbol(symbol))) return null;
  return Array.from(new Set(normalized));
}

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const user = await getUser(userId);
    return jsonResponse({ symbols: user.watchlist, source: "tradebit-backend" });
  } catch (error) {
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("user.watchlist.get", error);
    return jsonError("Watchlist unavailable", 502, "WATCHLIST_UNAVAILABLE");
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJson<{ symbols?: unknown }>(request);
    const symbols = sanitizeSymbols(body.symbols);
    if (!symbols) return jsonError("Watchlist must contain up to 50 supported symbols", 400, "INVALID_WATCHLIST");

    const userId = await getCurrentUserId();
    const limit = checkRateLimit(`watchlist:${userId}`, 60, 60_000);
    if (!limit.allowed) return jsonError("Too many watchlist updates. Try again shortly.", 429, "RATE_LIMITED", { "Retry-After": String(limit.retryAfter) });
    const user = await updateUser(userId, currentUser => {
      currentUser.watchlist = symbols;
      return currentUser;
    });
    return jsonResponse({ symbols: user.watchlist, source: "tradebit-backend" });
  } catch (error) {
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("user.watchlist.put", error);
    return jsonError("Watchlist could not be updated", 502, "WATCHLIST_UPDATE_FAILED");
  }
}
