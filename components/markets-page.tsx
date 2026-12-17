"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatCurrency, formatPct } from "../lib/formatters";
import { marketGroups, stocks, withLiveData, type MarketGroupKey } from "../lib/market-catalog";
import { MarketTable } from "./market-table";
import { PerformancePanel } from "./performance-panel";
import { TradingShell } from "./trading-shell";
import { CompanyLogo, Icon } from "./ui";
import { useMarketData } from "./use-market-data";

export function MarketsPage({ watchlistOnly = false, category }: { watchlistOnly?: boolean; category?: string }) {
  const { data } = useMarketData();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const quotedStocks = useMemo(() => stocks.map(stock => withLiveData(stock, data[stock.symbol])), [data]);
  const supportedCategory = category && marketGroups.some(group => group.key === category) ? category as MarketGroupKey : undefined;
  const categoryLabel = marketGroups.find(group => group.key === supportedCategory)?.label;
  const initialFilter = watchlistOnly ? "watchlist" : supportedCategory || "all";
  const featured = quotedStocks.find(stock => stock.isQuoted) || quotedStocks[0] || stocks[0];

  return <TradingShell title={watchlistOnly ? "Watchlist" : categoryLabel || "Markets"}>
    <div className="markets-layout">
      <section className="card markets-card">
        <div className="panel-heading"><div><h2>{watchlistOnly ? "Saved symbols" : categoryLabel || "Market list"}</h2><p className="panel-subtitle">{watchlistOnly ? "Symbols you saved for a faster decision." : "Compare prices, movement, and trade access in one list."}</p></div><div className="panel-actions"><span className="data-count">{watchlistOnly ? "Watchlist" : `${quotedStocks.length} symbols`}</span><div className="market-settings-wrap"><button className="icon-button" aria-label="Market settings" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(value => !value)}><Icon name="more" /></button>{settingsOpen && <div className="market-settings-menu"><strong>Quick links</strong><Link href="/watchlist" onClick={() => setSettingsOpen(false)}>Open watchlist</Link><Link href="/portfolio" onClick={() => setSettingsOpen(false)}>Open portfolio</Link></div>}</div></div></div>
        <MarketTable initialFilter={initialFilter} compact={false} watchlistOnly={watchlistOnly} />
      </section>
      <aside className="markets-side">
        <section className="card quick-symbol"><div className="quick-symbol-head"><div className="asset-cell"><CompanyLogo stock={featured} large /><span className="asset-copy"><span className="section-kicker">Selected symbol</span><strong>{featured.symbol}</strong><small>{featured.name}</small></span></div><Link href={`/symbol/${featured.symbol}`} className="icon-button" aria-label={`Trade ${featured.symbol}`}><Icon name="chevron-right" /></Link></div><div className="quick-price"><strong>{featured.isQuoted ? formatCurrency(featured.price) : "—"}</strong><span className={featured.isQuoted ? (featured.change >= 0 ? "positive" : "negative") : "muted-value"}>{featured.isQuoted ? formatPct(featured.changePercent) : "Unavailable"}</span></div><div className="quick-facts"><span><small>Sector</small><b>{featured.sector}</b></span><span><small>Exchange</small><b>{featured.sector === "ETF" ? "NYSE Arca" : "NASDAQ"}</b></span></div><Link href={`/symbol/${featured.symbol}?side=buy`} className="primary-button full-button">Trade {featured.symbol} <Icon name="chevron-right" size={14} /></Link></section>
        <PerformancePanel symbol={featured.symbol} title="Price history" compact />
        <section className="card market-guidance"><div className="note-icon"><Icon name="trend" size={16} /></div><h3>Choose a symbol, then trade with context.</h3><p>Open a symbol workspace for the chart, company facts, position data, and order ticket.</p><Link className="text-link" href="/markets">Explore markets <Icon name="chevron-right" size={13} /></Link></section>
      </aside>
    </div>
  </TradingShell>;
}
