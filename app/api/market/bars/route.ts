import { alpacaFetch, getAlpacaConfig } from "../../../../lib/alpaca";
import { isCatalogSymbol, type Range } from "../../../../lib/market-catalog";
import { ApiRequestError, jsonError, jsonResponse, logApiError } from "../../../../lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const symbol = params.get("symbol")?.toUpperCase();
    const range = params.get("range") as Range | null;
    const ranges: Range[] = ["1D", "1W", "1M", "3M", "1Y", "5Y", "ALL"];
    if (!symbol || !isCatalogSymbol(symbol)) return jsonError("A supported symbol is required", 400, "INVALID_SYMBOL");
    if (!range || !ranges.includes(range)) return jsonError("Choose a supported chart range", 400, "INVALID_RANGE");
    const timeframe = range === "1D" ? "5Min" : range === "1W" ? "1Hour" : range === "1Y" ? "1Week" : range === "5Y" || range === "ALL" ? "1Month" : "1Day";
    const limit = range === "1D" ? 78 : range === "1W" ? 35 : range === "1M" ? 31 : range === "3M" ? 66 : range === "1Y" ? 53 : range === "5Y" ? 60 : 120;
    // Alpaca can return an empty default window after a session has closed.
    // Bound the request explicitly so the latest completed session remains
    // available without inventing chart values in the UI.
    const end = new Date();
    const lookbackDays = range === "1D" ? 7 : range === "1W" ? 21 : range === "1M" ? 60 : range === "3M" ? 150 : range === "1Y" ? 560 : range === "5Y" ? 2_200 : 8_000;
    const start = new Date(end.getTime() - lookbackDays * 24 * 60 * 60 * 1000);
    const config = getAlpacaConfig();
    const query = new URLSearchParams({ timeframe, limit: String(limit), feed: config.feed, start: start.toISOString(), end: end.toISOString() });
    const data = await alpacaFetch<{ bars?: Array<{ c: number; t: string; o?: number; h?: number; l?: number; v?: number }> }>(`${config.dataUrl}/v2/stocks/${symbol}/bars?${query.toString()}`);
    const bars = (data.bars || []).filter(bar => Number.isFinite(bar.c) && Number.isFinite(Date.parse(bar.t))).slice(0, limit);
    return jsonResponse({ symbol, range, bars, source: "alpaca" });
  } catch (error) {
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("market.bars", error);
    return jsonError("Historical market data unavailable", 502, "HISTORICAL_DATA_UNAVAILABLE");
  }
}
