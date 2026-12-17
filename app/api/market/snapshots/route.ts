import { alpacaFetch, getAlpacaConfig, normalizeSnapshot, type AlpacaSnapshot } from "../../../../lib/alpaca";
import { parseCatalogSymbols } from "../../../../lib/market-catalog";
import { ApiRequestError, jsonError, jsonResponse, logApiError } from "../../../../lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const symbols = parseCatalogSymbols(new URL(request.url).searchParams.get("symbols"));
    if (!symbols.length) return jsonError("Provide at least one supported symbol", 400, "INVALID_SYMBOLS");
    const config = getAlpacaConfig();
    const data = await alpacaFetch<Record<string, AlpacaSnapshot>>(`${config.dataUrl}/v2/stocks/snapshots?symbols=${encodeURIComponent(symbols.join(","))}&feed=${config.feed}`);
    return jsonResponse({ snapshots: Object.fromEntries(Object.entries(data).filter(([symbol]) => symbols.includes(symbol)).map(([symbol, snapshot]) => [symbol, normalizeSnapshot(symbol, snapshot || {})])), source: "alpaca" });
  } catch (error) {
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("market.snapshots", error);
    return jsonError("Market data unavailable", 502, "MARKET_DATA_UNAVAILABLE");
  }
}
