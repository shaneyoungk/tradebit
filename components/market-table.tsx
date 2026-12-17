"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency, formatPct } from "../lib/formatters";
import { stocks, stocksForMarketGroup, withLiveData, type MarketGroupKey } from "../lib/market-catalog";
import { apiJson, notifyUserDataChanged } from "./api-client";
import { CompanyLogo, Icon, Sparkline } from "./ui";
import { useMarketData } from "./use-market-data";

type Filter = "all" | "watchlist" | "gainers" | "losers" | "active" | "etfs" | "popular" | "indices";

export function MarketTable({ compact = false, initialFilter = "all", watchlistOnly = false }: { compact?: boolean; initialFilter?: Filter; watchlistOnly?: boolean }) {
  const router = useRouter();
  const { data, status, refresh } = useMarketData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [ownedSymbols, setOwnedSymbols] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [savingSymbol, setSavingSymbol] = useState<string | null>(null);
  const [watchlistError, setWatchlistError] = useState("");

  useEffect(() => setFilter(initialFilter), [initialFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiJson<{ symbols?: unknown }>("/api/user/watchlist", { cache: "no-store" }),
      apiJson<{ positions?: Array<{ symbol?: string; qty?: string }> }>("/api/trading/positions", { cache: "no-store" }),
    ]).then(([watchlistPayload, positionsPayload]) => {
      if (cancelled) return;
      if (Array.isArray(watchlistPayload.symbols)) setWatchlist(watchlistPayload.symbols.map(String));
      if (Array.isArray(positionsPayload.positions)) setOwnedSymbols(positionsPayload.positions.filter(position => Number(position.qty || 0) > 0).map(position => String(position.symbol)));
    }).catch(() => { /* Empty account data is a valid first-run state. */ });
    return () => { cancelled = true; };
  }, []);

  const quotedStocks = useMemo(() => stocks.map(stock => withLiveData(stock, data[stock.symbol])), [data]);
  const groupSymbols = useMemo(() => {
    if (filter !== "popular" && filter !== "indices" && filter !== "active") return new Set<string>();
    return new Set(stocksForMarketGroup(filter as MarketGroupKey, quotedStocks).map(stock => stock.symbol));
  }, [filter, quotedStocks]);
  const visible = useMemo(() => quotedStocks.filter(stock => {
    const matchesQuery = `${stock.symbol} ${stock.name}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "all" || (filter === "watchlist" && watchlist.includes(stock.symbol)) || (filter === "gainers" && stock.isQuoted && stock.changePercent > 0.5) || (filter === "losers" && stock.isQuoted && stock.changePercent < -0.5) || (filter === "active" && groupSymbols.has(stock.symbol)) || (filter === "etfs" && stock.sector === "ETF") || ((filter === "popular" || filter === "indices") && groupSymbols.has(stock.symbol));
    return matchesQuery && matchesFilter;
  }), [filter, groupSymbols, query, quotedStocks, watchlist]);

  const toggle = async (symbol: string) => {
    if (savingSymbol) return;
    setWatchlistError("");
    setSavingSymbol(symbol);
    const previous = watchlist;
    const next = watchlist.includes(symbol) ? watchlist.filter(item => item !== symbol) : [...watchlist, symbol];
    setWatchlist(next);
    try {
      const payload = await apiJson<{ symbols?: unknown }>("/api/user/watchlist", { method: "PUT", body: JSON.stringify({ symbols: next }) });
      if (Array.isArray(payload.symbols)) setWatchlist(payload.symbols.map(String));
      notifyUserDataChanged("watchlist");
    } catch (error) {
      setWatchlist(previous);
      setWatchlistError(error instanceof Error ? error.message : "Watchlist could not be updated");
    } finally { setSavingSymbol(null); }
  };

  const openStock = (symbol: string) => router.push(`/symbol/${symbol}`);
  const openTrade = (symbol: string, side: "buy" | "sell") => router.push(`/symbol/${symbol}?side=${side}`);

  return <div className={`table-module ${compact ? "table-compact" : ""}`}>
    <div className="market-toolbar">{watchlistOnly ? <div className="watchlist-toolbar-copy"><strong>{watchlist.length} {watchlist.length === 1 ? "symbol" : "symbols"}</strong><span>Saved for comparison</span></div> : <div className="filter-tabs" role="tablist" aria-label="Market filters">{([['all', 'All'], ['popular', 'Popular'], ['watchlist', 'Watchlist'], ['gainers', 'Gainers'], ['losers', 'Losers'], ['active', 'Most active'], ['etfs', 'ETFs']] as [Filter, string][]).map(([value, label]) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)} role="tab" aria-selected={filter === value}>{label}{value === "watchlist" && <span>{watchlist.length}</span>}</button>)}</div>}<div className="table-actions"><label className="table-search"><Icon name="search" size={15} /><span className="sr-only">Search markets</span><input value={query} maxLength={48} onChange={event => setQuery(event.target.value)} placeholder="Search symbol or company" /></label><button className="icon-button small-icon" aria-label="Market table filters" onClick={() => setMenuOpen(value => !value)}><Icon name="filter" size={16} /></button>{menuOpen && <div className="table-menu"><strong>Asset class</strong><span>{stocks.length} curated symbols</span><button onClick={() => { setFilter("all"); setMenuOpen(false); }}>Reset filters</button></div>}</div></div>
    {watchlistError && <div className="inline-error" role="alert"><Icon name="close" size={14} /><span>{watchlistError}</span></div>}
    <div className="market-table-scroll"><div className="market-grid table-header"><span>Symbol</span><span>Last</span><span>Change</span><span>1D trend</span><span>Actions</span></div>{visible.map(stock => <div className="market-grid market-row" key={stock.symbol} role="link" tabIndex={0} onClick={() => openStock(stock.symbol)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openStock(stock.symbol); } }}><span className="asset-cell"><CompanyLogo stock={stock} /><span className="asset-copy"><strong>{stock.symbol}</strong><small>{stock.name}</small></span></span><strong className="mono">{stock.isQuoted ? formatCurrency(stock.price) : "—"}</strong><span className={stock.isQuoted ? (stock.changePercent >= 0 ? "positive" : "negative") : "muted-value"}>{stock.isQuoted ? formatPct(stock.changePercent) : "Unavailable"}</span><span className="table-spark">{stock.isQuoted ? <Sparkline values={stock.spark} positive={stock.change >= 0} /> : <span className="muted-value">—</span>}</span><span className="row-action"><span className="trade-actions"><button type="button" className="row-trade row-trade-buy" onClick={event => { event.stopPropagation(); openTrade(stock.symbol, "buy"); }}>Buy</button>{ownedSymbols.includes(stock.symbol) && <button type="button" className="row-trade row-trade-sell" onClick={event => { event.stopPropagation(); openTrade(stock.symbol, "sell"); }}>Sell</button>}</span><button type="button" disabled={savingSymbol === stock.symbol} aria-busy={savingSymbol === stock.symbol} aria-pressed={watchlist.includes(stock.symbol)} className={`star-button ${watchlist.includes(stock.symbol) ? "starred" : ""}`} aria-label={`${watchlist.includes(stock.symbol) ? "Remove" : "Add"} ${stock.symbol} ${watchlist.includes(stock.symbol) ? "from" : "to"} watchlist`} onClick={event => { event.stopPropagation(); void toggle(stock.symbol); }}><Icon name="bookmark" size={16} /></button><Icon name="chevron-right" size={16} /></span></div>)}{visible.length === 0 && <div className="empty-state"><Icon name="search" size={20} /><strong>No matching symbols</strong><span>Try a different filter or search term.</span></div>}</div>
    <div className="table-footer"><span>{status === "degraded" || status === "offline" ? "Quotes delayed" : "Quotes updated when available"}</span><button className="text-link" onClick={refresh}>Refresh <Icon name="chevron-right" size={13} /></button></div>
  </div>;
}
