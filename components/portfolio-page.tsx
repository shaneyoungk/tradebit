"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { formatChange, formatCurrency, formatDateTimeET, formatPct, formatQty } from "../lib/formatters";
import { getBuyingPower, getDayChange, getDayChangePct, getPositionPnl, getPositionWeight, isOpenOrder } from "../lib/portfolio-math";
import { stocks } from "../lib/market-catalog";
import { apiJson } from "./api-client";
import { CompanyLogo, Icon } from "./ui";
import { TradingShell } from "./trading-shell";
import { useMarketData } from "./use-market-data";

type Account = { equity?: string; cash?: string; portfolio_value?: string; last_equity?: string };
type Position = { symbol: string; qty: string; avg_entry_price: string; market_value: string; cost_basis: string; unrealized_pl: string; unrealized_plpc: string; unrealized_intraday_pl?: string; unrealized_intraday_plpc?: string };
type Order = { id: string; symbol: string; side: string; type: string; qty: string; status: string; submitted_at: string };
type OrderFilter = "all" | "open" | "completed" | "attention";
type PositionSort = "value" | "return" | "asset";

const completedStatuses = new Set(["filled"]);
const attentionStatuses = new Set(["rejected", "canceled", "cancelled", "failed", "expired"]);
function statusLabel(status: string) { return status.replaceAll("_", " ").replace(/\b\w/g, character => character.toUpperCase()); }
function statusTone(status: string) { return isOpenOrder(status) ? "order-status status-open" : completedStatuses.has(status) ? "order-status status-complete" : "order-status status-attention"; }

export function PortfolioPage({ initialTab = "positions" }: { initialTab?: "positions" | "orders" }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"positions" | "orders">(initialTab);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [positionSort, setPositionSort] = useState<PositionSort>("value");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { data } = useMarketData();

  const load = async () => {
    setLoading(true); setError("");
    try {
      const [accountPayload, positionsPayload, ordersPayload] = await Promise.all([apiJson<{ account?: Account }>("/api/trading/account", { cache: "no-store" }), apiJson<{ positions?: Position[] }>("/api/trading/positions", { cache: "no-store" }), apiJson<{ orders?: Order[] }>("/api/trading/orders", { cache: "no-store" })]);
      setAccount(accountPayload.account || null); setPositions(Array.isArray(positionsPayload.positions) ? positionsPayload.positions : []); setOrders(Array.isArray(ordersPayload.orders) ? ordersPayload.orders : []);
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Portfolio data unavailable"); } finally { setLoading(false); }
  };
  useEffect(() => { setTab(initialTab); }, [initialTab]);
  useEffect(() => { void load(); }, []);
  useEffect(() => { if (window.location.hash === "#orders") setTab("orders"); const onHashChange = () => { if (window.location.hash === "#orders") setTab("orders"); }; window.addEventListener("hashchange", onHashChange); return () => window.removeEventListener("hashchange", onHashChange); }, []);

  const equity = Number(account?.equity || account?.portfolio_value || 0);
  const cash = Number(account?.cash || 0);
  const buyingPower = getBuyingPower(cash);
  const previous = Number(account?.last_equity || equity);
  const dayPnl = getDayChange(equity, previous);
  const dayPnlPercent = getDayChangePct(equity, previous);
  const invested = positions.reduce((total, position) => total + Number(position.market_value || 0), 0);
  const totalPnl = positions.reduce((total, position) => total + Number(position.unrealized_pl || 0), 0);
  const allocation = equity ? Math.min(100, (invested / equity) * 100) : 0;
  const openOrderCount = orders.filter(order => isOpenOrder(order.status)).length;
  const topPosition = positions.reduce<Position | null>((top, position) => !top || Number(position.market_value) > Number(top.market_value) ? position : top, null);
  const enrichedPositions = useMemo(() => positions.map(position => {
    const stock = stocks.find(item => item.symbol === position.symbol) || stocks[0];
    const live = data[position.symbol];
    const quantity = Number(position.qty || 0);
    const average = Number(position.avg_entry_price || 0);
    const marketValue = Number(position.market_value || 0);
    const last = live?.price;
    const pnl = last === undefined ? Number(position.unrealized_pl || 0) : getPositionPnl(last, average, quantity);
    const returnPercent = average && quantity ? (pnl / (average * quantity)) * 100 : Number(position.unrealized_plpc || 0);
    const dayPnlValue = Number(position.unrealized_intraday_pl || 0);
    const dayPnlRate = Number(position.unrealized_intraday_plpc || 0);
    return { ...position, stock, quantity, average, marketValue, last, pnl, returnPercent, dayPnlValue, dayPnlRate };
  }), [data, positions]);
  const sortedPositions = useMemo(() => [...enrichedPositions].sort((a, b) => positionSort === "asset" ? a.symbol.localeCompare(b.symbol) : positionSort === "return" ? b.returnPercent - a.returnPercent : b.marketValue - a.marketValue), [enrichedPositions, positionSort]);
  const filteredOrders = useMemo(() => orders.filter(order => orderFilter === "all" || (orderFilter === "open" && isOpenOrder(order.status)) || (orderFilter === "completed" && completedStatuses.has(order.status)) || (orderFilter === "attention" && attentionStatuses.has(order.status))), [orderFilter, orders]);

  return <TradingShell title="Portfolio">
    <div className="portfolio-toolbar"><div><span className="portfolio-context">{positions.length} {positions.length === 1 ? "position" : "positions"} · {openOrderCount} open orders</span></div><div className="heading-actions"><Link className="secondary-button" href="/deposits"><Icon name="wallet" size={15} /> Deposit</Link><Link className="primary-button" href="/markets"><Icon name="trend" size={15} /> Explore markets</Link></div></div>
    <section className="account-metrics portfolio-summary-grid" id="cash" aria-label="Portfolio summary"><div className="metric-card metric-primary"><span className="card-label">Portfolio value</span><strong>{loading ? "—" : formatCurrency(equity)}</strong><span className={dayPnl >= 0 ? "positive metric-change" : "negative metric-change"}>{formatChange(dayPnl)} · {formatPct(dayPnlPercent)}</span></div><div className="metric-card"><span className="card-label">Day P/L</span><strong className={dayPnl >= 0 ? "positive" : "negative"}>{loading ? "—" : formatChange(dayPnl)}</strong><span className="metric-sub">{formatPct(dayPnlPercent)}</span></div><div className="metric-card"><span className="card-label">Total P/L</span><strong className={totalPnl >= 0 ? "positive" : "negative"}>{loading ? "—" : formatChange(totalPnl)}</strong><span className="metric-sub">Across current positions</span></div><div className="metric-card"><span className="card-label">Cash</span><strong>{loading ? "—" : formatCurrency(cash)}</strong><span className="metric-sub">Total cash including reserve</span></div><div className="metric-card"><span className="card-label">Buying power</span><strong>{loading ? "—" : formatCurrency(buyingPower)}</strong><span className="metric-sub">After 5% order reserve</span></div></section>
    {error && <div className="inline-error" role="alert"><Icon name="close" size={15} />{error}<button className="text-link" onClick={() => void load()}>Try again</button></div>}
    <div className="portfolio-layout"><section className="card holdings-card"><div className="panel-heading"><div><span className="section-kicker">Account activity</span><h2>{tab === "positions" ? "Positions" : "Orders"}</h2></div><button className="icon-button" aria-label="Refresh portfolio" onClick={() => void load()}><Icon name="trend" size={17} /></button></div><div className="segmented-control"><button className={tab === "positions" ? "active" : ""} onClick={() => setTab("positions")}>Positions <span>{positions.length}</span></button><button className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>Open orders <span>{openOrderCount}</span></button></div>{loading ? <div className="loading-rows" aria-label="Loading portfolio"><i /><i /><i /></div> : tab === "positions" ? <div className="holdings-table">{sortedPositions.length > 1 && <div className="holdings-table-toolbar"><span className="table-helper">Sort holdings</span><div className="sort-control" role="group" aria-label="Sort holdings"><button className={positionSort === "value" ? "active" : ""} onClick={() => setPositionSort("value")}>Value</button><button className={positionSort === "return" ? "active" : ""} onClick={() => setPositionSort("return")}>Return</button><button className={positionSort === "asset" ? "active" : ""} onClick={() => setPositionSort("asset")}>A–Z</button></div></div>}<div className="holdings-head holdings-head-expanded"><span>Symbol</span><span>Qty</span><span>Avg cost</span><span>Last</span><span>Market value</span><span>Weight</span><span>Day P/L</span><span>Total P/L</span><span>Actions</span></div>{sortedPositions.length ? sortedPositions.map(position => { const weight = getPositionWeight(position.marketValue, equity); return <div className="holding-row holding-row-expanded" key={position.symbol}><Link className="holding-symbol" href={`/symbol/${position.symbol}`}><CompanyLogo stock={position.stock} /><span className="asset-copy"><strong>{position.symbol}</strong><small>{position.stock.name}</small></span></Link><span className="mono">{formatQty(position.quantity)}</span><span className="mono">{formatCurrency(position.average)}</span><span className="mono">{position.last === undefined ? "—" : formatCurrency(position.last)}</span><span className="mono">{formatCurrency(position.marketValue)}</span><span className="mono">{formatPct(weight, 1)}</span><span className={position.dayPnlValue >= 0 ? "positive mono" : "negative mono"}>{formatChange(position.dayPnlValue)}<small>{formatPct(position.dayPnlRate)}</small></span><span className={position.pnl >= 0 ? "positive mono" : "negative mono"}>{formatChange(position.pnl)}<small>{formatPct(position.returnPercent)}</small></span><span className="holding-actions"><Link className="row-trade row-trade-buy" href={`/symbol/${position.symbol}?side=buy`}>Buy</Link><Link className="row-trade row-trade-sell" href={`/symbol/${position.symbol}?side=sell`}>Sell</Link><Link className="row-trade row-trade-close" href={`/symbol/${position.symbol}?side=sell&close=true`}>Close</Link></span></div>; }) : <div className="portfolio-empty"><div className="empty-icon"><Icon name="layers" size={21} /></div><strong>Deposit to get started</strong><span>Build a position after you fund your account.</span><div className="empty-actions"><Link className="secondary-button" href="/deposits">Deposit</Link><Link className="primary-button" href="/markets">Explore markets</Link></div></div>}</div> : <div className="orders-list"><div className="order-filter-row" role="group" aria-label="Filter orders">{([['all', 'All'], ['open', 'Open'], ['completed', 'Completed'], ['attention', 'Needs attention']] as [OrderFilter, string][]).map(([value, label]) => <button className={orderFilter === value ? "active" : ""} key={value} onClick={() => setOrderFilter(value)}>{label}{value === "open" && <span>{openOrderCount}</span>}</button>)}</div>{filteredOrders.length ? filteredOrders.map(order => <div className="order-row" key={order.id}><span className={`order-side ${order.side}`}>{order.side === "buy" ? "Buy" : "Sell"}</span><span className="asset-copy"><strong>{order.symbol} · {formatQty(Number(order.qty))} shares</strong><small>{statusLabel(order.status)} · {order.type}</small></span><span className={statusTone(order.status)}>{statusLabel(order.status)}</span><span className="mono order-time">{formatDateTimeET(order.submitted_at, true)}</span><span className="order-actions">{isOpenOrder(order.status) && <button className="row-trade row-trade-close" type="button" disabled>Cancel</button>}</span></div>) : <div className="portfolio-empty"><div className="empty-icon"><Icon name="calendar" size={21} /></div><strong>{orders.length ? "No orders in this view" : "No open orders"}</strong><span>{orders.length ? "Try another order status filter." : "Orders you submit will appear here."}</span>{!orders.length && <Link className="primary-button" href="/markets">Explore markets</Link>}</div>}</div>}</section>
      <aside className="portfolio-aside"><section className="card allocation-card"><div className="panel-heading"><div><span className="section-kicker">Exposure</span><h2>Allocation</h2></div><Icon name="chart" size={17} /></div><div className="allocation-ring" style={{ "--allocation": allocation + "%" } as CSSProperties}><div><strong>{allocation.toFixed(0)}%</strong><span>invested</span></div></div><div className="allocation-rows"><div><span><i className="allocation-dot equities" />Equities</span><b>{allocation.toFixed(0)}%</b></div><div><span><i className="allocation-dot cash" />Cash</span><b>{(100 - allocation).toFixed(0)}%</b></div></div>{topPosition && getPositionWeight(Number(topPosition.market_value), equity) > 25 && <p className="concentration-insight">{topPosition.symbol} is {getPositionWeight(Number(topPosition.market_value), equity).toFixed(0)}% of your equities.</p>}</section><section className="card action-card"><span className="section-kicker">Next step</span><h2>Keep your decisions measured</h2><p>Compare the last price, position weight, and risk before placing another order.</p><Link className="text-link" href="/watchlist">Review watchlist <Icon name="chevron-right" size={13} /></Link></section></aside>
    </div>
  </TradingShell>;
}
