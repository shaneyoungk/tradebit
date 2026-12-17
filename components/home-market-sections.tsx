"use client";

import Link from "next/link";
import { useMemo } from "react";
import { formatCompact, formatCurrency, formatPct } from "../lib/formatters";
import { marketGroups, stocks, stocksForMarketGroup, withLiveData, type MarketGroupKey, type Stock } from "../lib/market-catalog";
import { CompanyLogo, Icon } from "./ui";
import { useMarketData } from "./use-market-data";

function MarketPulseRow({ stock, metric }: { stock: Stock; metric: "change" | "volume" }) {
  return <Link className="market-pulse-row" href={`/symbol/${stock.symbol}`} aria-label={`Open ${stock.symbol} workspace`}>
    <span className="market-pulse-asset"><CompanyLogo stock={stock} /><span><strong>{stock.symbol}</strong><small>{stock.name}</small></span></span>
    <span className="market-pulse-price">{stock.isQuoted ? formatCurrency(stock.price) : "—"}</span>
    <span className={stock.isQuoted ? (stock.changePercent >= 0 ? "positive" : "negative") : "muted-value"}>{stock.isQuoted ? (metric === "volume" ? formatCompact(stock.volume || 0) : formatPct(stock.changePercent)) : "Unavailable"}</span>
    <Icon name="chevron-right" size={15} />
  </Link>;
}

function MarketPulseCard({ group, stocks: groupStocks }: { group: typeof marketGroups[number]; stocks: Stock[] }) {
  return <section className={`market-pulse-card market-pulse-card-${group.key}`}>
    <div className="market-pulse-heading">
      <div className="market-pulse-title"><span className="market-pulse-icon"><Icon name={group.icon} size={15} /></span><div><h3>{group.label}</h3><p>{group.description}</p></div></div>
      <Link className="market-pulse-more" href={`/markets?category=${group.key}`}>See more</Link>
    </div>
    <div className="market-pulse-list">{groupStocks.length ? groupStocks.map(stock => <MarketPulseRow key={stock.symbol} stock={stock} metric={group.key === "active" ? "volume" : "change"} />) : <div className="market-pulse-empty">No qualifying symbols</div>}</div>
  </section>;
}

export function HomeMarketSections() {
  const { data } = useMarketData();
  const quotedStocks = useMemo(() => stocks.map(stock => withLiveData(stock, data[stock.symbol])), [data]);
  const groupedStocks = useMemo(() => {
    const used = new Set<string>();
    return marketGroups.reduce<Record<MarketGroupKey, Stock[]>>((result, group) => {
      result[group.key] = stocksForMarketGroup(group.key as MarketGroupKey, quotedStocks).filter(stock => {
        if (used.has(stock.symbol)) return false;
        used.add(stock.symbol);
        return true;
      });
      return result;
    }, {} as Record<MarketGroupKey, Stock[]>);
  }, [quotedStocks]);

  return <section className="home-market-pulse" aria-labelledby="market-pulse-title">
    <div className="home-market-pulse-heading"><div><span className="section-kicker">Market pulse</span><h2 id="market-pulse-title">What is moving</h2></div><div className="market-pulse-heading-actions"><div className="market-pulse-summary"><strong>{stocks.length}</strong><span>symbols<br />to explore</span></div><Link className="secondary-button" href="/markets">Explore markets <Icon name="chevron-right" size={14} /></Link></div></div>
    <div className="home-market-grid">{marketGroups.slice(0, 4).map(group => <MarketPulseCard key={group.key} group={group} stocks={groupedStocks[group.key as MarketGroupKey] || []} />)}</div>
  </section>;
}
