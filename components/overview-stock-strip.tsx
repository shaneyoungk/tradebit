"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatCurrency, formatPct } from "../lib/formatters";
import { stocks, withLiveData, type Stock } from "../lib/market-catalog";
import { apiJson } from "./api-client";
import { CompanyLogo, Icon, Sparkline } from "./ui";
import { useMarketData } from "./use-market-data";

function WatchlistCard({ stock }: { stock: Stock }) {
  const positive = stock.change >= 0;
  return <Link className="overview-stock-card" href={`/symbol/${stock.symbol}`} aria-label={`Trade ${stock.symbol}`}>
    <div className="overview-stock-card-top"><span className="overview-stock-identity"><CompanyLogo stock={stock} /><span><strong>{stock.symbol}</strong><small>{stock.name}</small></span></span><Icon name="chevron-right" size={15} /></div>
    <div className="overview-stock-card-metric"><span>Last price</span><strong>{stock.isQuoted ? formatCurrency(stock.price) : "—"}</strong></div>
    <div className="overview-stock-card-bottom"><span className={stock.isQuoted ? (positive ? "positive" : "negative") : "muted-value"}>{stock.isQuoted ? formatPct(stock.changePercent) : "Unavailable"} <small>{stock.isQuoted ? "at close" : "No quote"}</small></span>{stock.isQuoted ? <Sparkline values={stock.spark} positive={positive} /> : <span className="quote-unavailable-mark">—</span>}</div>
  </Link>;
}

export function OverviewStockStrip() {
  const { data } = useMarketData();
  const [symbols, setSymbols] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const loadWatchlist = () => {
      apiJson<{ symbols?: unknown }>("/api/user/watchlist", { cache: "no-store" })
        .then(payload => { if (!cancelled) setSymbols(Array.isArray(payload.symbols) ? payload.symbols.map(String) : []); })
        .catch(() => { if (!cancelled) setSymbols([]); })
        .finally(() => { if (!cancelled) setLoading(false); });
    };
    const onUserDataChanged = (event: Event) => {
      const resource = (event as CustomEvent<{ resource?: string }>).detail?.resource;
      if (resource === "watchlist") loadWatchlist();
    };
    loadWatchlist();
    window.addEventListener("tradebit:user-data-changed", onUserDataChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("tradebit:user-data-changed", onUserDataChanged);
    };
  }, []);

  const watchlistStocks = useMemo(() => symbols.map(symbol => stocks.find(stock => stock.symbol === symbol)).filter((stock): stock is Stock => Boolean(stock)).map(stock => withLiveData(stock, data[stock.symbol])), [data, symbols]);

  return <section className="overview-stock-strip" aria-labelledby="overview-stock-title">
    <div className="overview-stock-heading"><div><span className="section-kicker">Watchlist</span><h2 id="overview-stock-title">Keep your shortlist close</h2></div><div className="overview-stock-heading-actions"><span className="overview-stock-count">{loading ? "Loading" : `${watchlistStocks.length} ${watchlistStocks.length === 1 ? "symbol" : "symbols"}`}</span><Link className="overview-stock-link" href="/watchlist">Open watchlist <Icon name="chevron-right" size={13} /></Link></div></div>
    {watchlistStocks.length ? <div className="overview-stock-scroller" id="overview-stock-carousel">{watchlistStocks.map(stock => <WatchlistCard key={stock.symbol} stock={stock} />)}</div> : <div className="watchlist-strip-empty"><div><strong>{loading ? "Loading your watchlist" : "Your watchlist is empty"}</strong><span>{loading ? "Checking your saved symbols." : "Save a symbol to compare price action here."}</span></div><Link className="secondary-button" href="/markets">Explore markets <Icon name="chevron-right" size={13} /></Link></div>}
  </section>;
}
