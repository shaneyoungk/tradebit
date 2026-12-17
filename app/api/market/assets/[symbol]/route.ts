import { findCompanyProfile, findStock, isCatalogSymbol } from "../../../../../lib/market-catalog";
import { ApiRequestError, jsonError, jsonResponse, logApiError } from "../../../../../lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ symbol: string }> }) {
  try {
    const { symbol: rawSymbol } = await params;
    const symbol = rawSymbol.toUpperCase();
    if (!isCatalogSymbol(symbol)) return jsonError("A supported symbol is required", 400, "INVALID_SYMBOL");

    const stock = findStock(symbol);
    const profile = findCompanyProfile(symbol);
    return jsonResponse({
      asset: {
        id: `asset-${symbol.toLowerCase()}`,
        symbol,
        name: stock.name,
        exchange: stock.sector === "ETF" ? "NYSE ARCA" : "NASDAQ",
        class: "us_equity",
        status: "active",
        tradable: true,
        marginable: true,
        shortable: true,
        fractionable: true,
        easy_to_borrow: true,
        industry: profile.industry,
      },
      source: "tradebit-catalog",
    });
  } catch (error) {
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("market.assets", error);
    return jsonError("Company details unavailable", 502, "COMPANY_DETAILS_UNAVAILABLE");
  }
}
