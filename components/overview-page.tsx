"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatChange, formatCurrency, formatDateET, formatPct } from "../lib/formatters";
import { getBuyingPower, getDayChange, getDayChangePct } from "../lib/portfolio-math";
import { stocks } from "../lib/market-catalog";
import { apiJson } from "./api-client";
import { HomeMarketSections } from "./home-market-sections";
import { OverviewStockStrip } from "./overview-stock-strip";
import { PortfolioPerformancePanel } from "./portfolio-performance-panel";
import { TradingShell } from "./trading-shell";
import { CompanyLogo, Icon } from "./ui";
import { useMarketData } from "./use-market-data";

type Account = { equity?: string; cash?: string; portfolio_value?: string; last_equity?: string };
type Order = { symbol: string; side: string; qty: string; status: string; submitted_at: string };
type Position = { symbol: string; qty: string; avg_entry_price: string; market_value: string; unrealized_pl?: string; unrealized_intraday_plpc?: string };
type SessionPayload = { authenticated?: boolean; user?: { name?: string } };

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "there";
}

function greetingForHour(hour: number) {
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}

export function OverviewPage() {
  const [account, setAccount] = useState<Account | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [userName, setUserName] = useState("Tradebit user");
  const [greeting, setGreeting] = useState("afternoon");
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { data } = useMarketData();

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [accountPayload, ordersPayload, positionsPayload] = await Promise.all([
        apiJson<{ account?: Account }>("/api/trading/account", { cache: "no-store" }),
        apiJson<{ orders?: Order[] }>("/api/trading/orders", { cache: "no-store" }),
        apiJson<{ positions?: Position[] }>("/api/trading/positions", { cache: "no-store" }),
      ]);
      setAccount(accountPayload.account || null);
      setOrders(Array.isArray(ordersPayload.orders) ? ordersPayload.orders : []);
      setPositions(Array.isArray(positionsPayload.positions) ? positionsPayload.positions : []);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Account data unavailable");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    let cancelled = false;
    const updateGreeting = () => setGreeting(greetingForHour(new Date().getHours()));
    updateGreeting();
    const interval = window.setInterval(updateGreeting, 60_000);
    fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      .then(response => response.json() as Promise<SessionPayload>)
      .then(payload => {
        if (!cancelled && payload.authenticated && payload.user?.name?.trim()) setUserName(payload.user.name.trim());
      })
      .catch(() => { /* TradingShell owns the auth redirect. */ });
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const equity = Number(account?.equity || account?.portfolio_value || 0);
  const previous = Number(account?.last_equity || equity);
  const dayPnl = getDayChange(equity, previous);
  const dayPnlPercent = getDayChangePct(equity, previous);
  const cash = Number(account?.cash || 0);
  const buyingPower = getBuyingPower(cash);
  const invested = positions.reduce((total, position) => total + Number(position.market_value || 0), 0);

  return <TradingShell title={`Good ${greeting}, ${firstName(userName)}`}>
    <section className="overview-commandbar" aria-label="Overview actions"><div><span className="overview-context">Account overview</span></div><div className="heading-actions"><Link className="secondary-button" href="/deposits"><Icon name="wallet" size={15} /> Deposit</Link><Link href="/markets" className="primary-button"><Icon name="trend" size={15} /> Explore markets</Link></div></section>
    {error && <div className="inline-error" role="alert"><Icon name="close" size={15} />{error}<button className="text-link" onClick={() => void load()}>Try again</button></div>}
    <section className="account-metrics overview-summary" aria-label="Account summary">
      <div className="hero-balance summary-primary"><div className="metric-top"><span className="card-label">Portfolio value</span><button className="inline-icon balance-toggle" aria-label={showBalance ? "Hide balances" : "Show balances"} title={showBalance ? "Hide balances" : "Show balances"} onClick={() => setShowBalance(value => !value)}>{showBalance ? "◉" : "○"}</button></div><strong className={loading ? "metric-value-loading" : ""}>{loading ? "Loading account" : showBalance ? formatCurrency(equity) : "••••••••"}</strong><span className="metric-sub portfolio-return">Day change {formatPct(dayPnlPercent)}</span><span className={dayPnl >= 0 ? "positive" : "negative"}>{dayPnl === 0 ? "" : <Icon name={dayPnl >= 0 ? "arrow-up" : "arrow-down"} size={13} />} {formatChange(dayPnl)}</span></div>
      <div className="hero-stat"><div className="summary-stat-head"><span className="summary-stat-icon"><Icon name="wallet" size={14} /></span><span className="card-label">Buying power</span></div><strong>{loading ? "—" : formatCurrency(buyingPower)}</strong><Link className="text-link" href="/portfolio#cash">Cash <Icon name="chevron-right" size={13} /></Link><span className="metric-note">After 5% order reserve</span></div>
      <div className="hero-stat"><div className="summary-stat-head"><span className="summary-stat-icon"><Icon name="wallet" size={14} /></span><span className="card-label">Cash</span></div><strong>{loading ? "—" : formatCurrency(cash)}</strong><Link className="text-link" href="/portfolio#cash">Cash <Icon name="chevron-right" size={13} /></Link><span className="metric-note">Total cash including reserve</span></div>
      <div className="hero-stat"><div className="summary-stat-head"><span className="summary-stat-icon"><Icon name="layers" size={14} /></span><span className="card-label">Invested</span></div><strong>{loading ? "—" : formatCurrency(invested)}</strong><span className="metric-sub">{equity ? formatPct((invested / equity) * 100, 0) + " of portfolio" : "No positions"}</span><span className="metric-note">From your holdings</span></div>
    </section>
    <OverviewStockStrip />
    <div className="overview-layout">
      <div className="overview-main"><PortfolioPerformancePanel /></div>
      <aside className="overview-side">
        <section className="card overview-list-card"><div className="panel-heading"><div><span className="section-kicker">Holdings</span><h2>Top holdings</h2></div><Link className="text-link" href="/portfolio">View portfolio <Icon name="chevron-right" size={13} /></Link></div>{positions.length ? positions.slice(0, 5).map(position => { const stock = stocks.find(item => item.symbol === position.symbol) || stocks[0]; const value = Number(position.market_value || 0); const intraday = Number(position.unrealized_intraday_plpc || 0); return <Link className="overview-list-row" href={"/symbol/" + position.symbol} key={position.symbol}><span className="asset-cell"><CompanyLogo stock={stock} /><span className="asset-copy"><strong>{position.symbol}</strong><small>{position.qty} shares</small></span></span><span className="mono">{formatCurrency(value)}</span><span className={intraday >= 0 ? "positive mono" : "negative mono"}>{formatPct(intraday)}</span></Link>; }) : <div className="overview-list-empty"><span>No holdings yet.</span><Link className="text-link" href="/markets">Explore markets <Icon name="chevron-right" size={13} /></Link></div>}</section>
        <section className="card activity-card"><div className="panel-heading"><div><span className="section-kicker">Orders</span><h2>Recent activity</h2></div><Link className="icon-button" href="/orders" aria-label="Open orders"><Icon name="chevron-right" size={16} /></Link></div>{orders.length ? orders.slice(0, 3).map(order => <div className="activity-row" key={order.symbol + "-" + order.submitted_at}><span className={"activity-mark " + order.side}><Icon name={order.side === "buy" ? "arrow-up" : "arrow-down"} size={13} /></span><span className="asset-copy"><strong>{order.side === "buy" ? "Bought " : "Sold "}{order.symbol}</strong><small>{order.qty} shares · {order.status}</small></span><span className="mono activity-time">{formatDateET(order.submitted_at)}</span></div>) : <div className="activity-empty"><Icon name="layers" size={17} /><span>Orders you submit will appear here.</span></div>}</section>
      </aside>
    </div>
    <HomeMarketSections />
  </TradingShell>;
}
