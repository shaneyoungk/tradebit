"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatCurrency, formatDateTimeET, formatMoney, formatPct, formatQty } from "../lib/formatters";
import { getBuyingPower } from "../lib/portfolio-math";
import { apiJson, notifyUserDataChanged } from "./api-client";
import { useMarketData } from "./use-market-data";
import { CandleChart, CompanyLogo, Icon, type ChartBar } from "./ui";
import { findCompanyProfile, findStock, rangeLabels, ranges, type Range } from "../lib/market-catalog";

type Account = { equity?: string; cash?: string; status?: string };
type Position = { symbol: string; qty: string; avg_entry_price: string; market_value: string; unrealized_pl?: string; unrealized_intraday_pl?: string; unrealized_intraday_plpc?: string };
type Order = { id: string; symbol: string; side: string; type: string; qty: string; filled_avg_price?: string | null; status: string; submitted_at: string; limit_price?: string | null };
type Alert = { id: string; symbol: string; target: number; direction: "above" | "below"; createdAt: string };
type TradeSide = "buy" | "sell";
type OrderType = "market" | "limit";

function chartLabel(timestamp: string | undefined, range: Range) {
  if (!timestamp) return rangeLabels[range][0] || "Quote";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "Quote";
  return range === "1D" ? new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", hour12: true }).format(date) : new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" }).format(date);
}

function orderStatusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, character => character.toUpperCase());
}

function LineWorkspaceChart({ bars, labels, currentPrice, orderPrice, orderLabel }: { bars: ChartBar[]; labels: string[]; currentPrice?: number; orderPrice?: number; orderLabel: string }) {
  const values = bars.map(bar => bar.c);
  const min = Math.min(...values, currentPrice ?? Infinity, orderPrice ?? Infinity);
  const max = Math.max(...values, currentPrice ?? -Infinity, orderPrice ?? -Infinity);
  const span = Math.max(max - min, 0.01);
  const y = (value: number) => 92 - ((value - min) / span) * 82;
  const points = values.map((value, index) => `${(index / Math.max(1, values.length - 1)) * 100},${y(value)}`).join(" ");
  return <div className="line-chart-wrap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Price line chart"><line x1="0" x2="100" y1={y(max)} y2={y(max)} className="chart-grid-line" /><line x1="0" x2="100" y1={y(min)} y2={y(min)} className="chart-grid-line" /><polyline points={points} fill="none" className="workspace-price-line" />{currentPrice !== undefined && <line x1="0" x2="100" y1={y(currentPrice)} y2={y(currentPrice)} className="workspace-current-line" />}{orderPrice !== undefined && <line x1="0" x2="100" y1={y(orderPrice)} y2={y(orderPrice)} className="workspace-order-line" />}</svg><div className="chart-labels"><span>{labels[0]}</span><span>{labels[Math.floor(labels.length / 2)]}</span><span>{labels.at(-1)}</span></div><div className="line-chart-legend"><span>Current {currentPrice === undefined ? "—" : formatCurrency(currentPrice)}</span>{orderPrice !== undefined && <span>{orderLabel} {formatCurrency(orderPrice)}</span>}</div></div>;
}

export function SymbolWorkspace({ symbol }: { symbol: string }) {
  const stock = findStock(symbol);
  const profile = findCompanyProfile(stock.symbol);
  const { data, status } = useMarketData([stock.symbol]);
  const quote = data[stock.symbol];
  const quotePrice = quote?.price;
  const [range, setRange] = useState<Range>("1D");
  const [chartMode, setChartMode] = useState<"candles" | "line">("candles");
  const [showVolume, setShowVolume] = useState(true);
  const [showSma, setShowSma] = useState(false);
  const [showEma, setShowEma] = useState(false);
  const [bars, setBars] = useState<ChartBar[]>([]);
  const [chartLoading, setChartLoading] = useState(true);
  const [chartError, setChartError] = useState("");
  const [chartReload, setChartReload] = useState(0);
  const [account, setAccount] = useState<Account | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [alert, setAlert] = useState<Alert | null>(null);
  const [side, setSide] = useState<TradeSide>("buy");
  const [sizeMode, setSizeMode] = useState<"shares" | "dollars">("shares");
  const [orderType, setOrderType] = useState<OrderType>("market");
  const [quantity, setQuantity] = useState(1);
  const [limitPrice, setLimitPrice] = useState("");
  const [alertTarget, setAlertTarget] = useState("");
  const [alertDirection, setAlertDirection] = useState<"above" | "below">("above");
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingWatchlist, setSavingWatchlist] = useState(false);
  const [savingAlert, setSavingAlert] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [ticketTab, setTicketTab] = useState<"trade" | "alert">("trade");

  useEffect(() => {
    const controller = new AbortController();
    setChartLoading(true);
    setChartError("");
    setBars([]);
    apiJson<{ bars?: ChartBar[] }>(`/api/market/bars?symbol=${encodeURIComponent(stock.symbol)}&range=${range}`, { cache: "no-store", signal: controller.signal })
      .then(payload => setBars(Array.isArray(payload.bars) ? payload.bars.filter(bar => Number.isFinite(bar.c)) : []))
      .catch(error => { if (!(error instanceof DOMException && error.name === "AbortError")) setChartError(error instanceof Error ? error.message : "Historical prices unavailable"); })
      .finally(() => { if (!controller.signal.aborted) setChartLoading(false); });
    return () => controller.abort();
  }, [chartReload, range, stock.symbol]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      apiJson<{ account?: Account }>("/api/trading/account", { cache: "no-store", signal: controller.signal }),
      apiJson<{ positions?: Position[] }>("/api/trading/positions", { cache: "no-store", signal: controller.signal }),
      apiJson<{ orders?: Order[] }>(`/api/trading/orders?symbol=${stock.symbol}`, { cache: "no-store", signal: controller.signal }),
      apiJson<{ symbols?: string[] }>("/api/user/watchlist", { cache: "no-store", signal: controller.signal }),
      apiJson<{ alerts?: Alert[] }>("/api/user/alerts", { cache: "no-store", signal: controller.signal }),
    ]).then(([accountPayload, positionsPayload, ordersPayload, watchlistPayload, alertsPayload]) => {
      if (controller.signal.aborted) return;
      setAccount(accountPayload.account || null);
      setPosition((positionsPayload.positions || []).find(item => item.symbol === stock.symbol) || null);
      setOrders(ordersPayload.orders || []);
      setWatchlist(watchlistPayload.symbols || []);
      setAlert((alertsPayload.alerts || []).find(item => item.symbol === stock.symbol) || null);
    }).catch(error => { if (!(error instanceof DOMException && error.name === "AbortError")) setMessage({ tone: "error", text: error instanceof Error ? error.message : "Workspace data unavailable" }); });
    return () => controller.abort();
  }, [stock.symbol]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      if (event.key.toLowerCase() === "b") setSide("buy");
      if (event.key.toLowerCase() === "s") setSide("sell");
      if (event.key === "Escape") setConfirmationOpen(false);
      if (event.key === "Enter" && !confirmationOpen) setConfirmationOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmationOpen]);

  const labels = useMemo(() => bars.map(bar => chartLabel(bar.t, range)), [bars, range]);
  const currentPrice = Number.isFinite(quotePrice) ? quotePrice : undefined;
  const enteredLimitPrice = Number(limitPrice);
  const executionPrice = orderType === "limit" && Number.isFinite(enteredLimitPrice) && enteredLimitPrice > 0 ? enteredLimitPrice : currentPrice || 0;
  const buyingPower = getBuyingPower(Number(account?.cash || 0));
  const heldQuantity = Math.max(0, Number(position?.qty || 0));
  const maxBuyQuantity = executionPrice > 0 ? Math.max(0, Math.floor(buyingPower / executionPrice)) : 0;
  const maxSellQuantity = Math.floor(heldQuantity);
  const maxQuantity = side === "buy" ? maxBuyQuantity : maxSellQuantity;
  const notional = executionPrice * quantity;
  const canSubmit = Boolean(currentPrice && quantity > 0 && quantity <= maxQuantity && (orderType === "market" || (Number.isFinite(enteredLimitPrice) && enteredLimitPrice > 0)));
  const isWatchlisted = watchlist.includes(stock.symbol);
  const positionPnl = Number(position?.unrealized_pl || 0);
  const intradayPnl = Number(position?.unrealized_intraday_pl || 0);

  useEffect(() => { setQuantity(current => Math.min(Math.max(1, current), Math.max(maxQuantity, 1))); }, [maxQuantity]);

  const setPreset = (percent: number) => setQuantity(Math.max(1, Math.floor(maxQuantity * percent)));
  const changeQuantity = (delta: number) => setQuantity(current => Math.min(maxQuantity || 1, Math.max(1, current + delta)));
  const onSizeChange = (value: string) => {
    const amount = Math.max(0, Number(value) || 0);
    setQuantity(sizeMode === "dollars" && executionPrice > 0 ? Math.floor(amount / executionPrice) : Math.floor(amount));
  };

  const toggleWatchlist = async () => {
    if (savingWatchlist) return;
    const previous = watchlist;
    const next = isWatchlisted ? watchlist.filter(item => item !== stock.symbol) : [...watchlist, stock.symbol];
    setSavingWatchlist(true); setWatchlist(next); setMessage(null);
    try {
      const payload = await apiJson<{ symbols?: string[] }>("/api/user/watchlist", { method: "PUT", body: JSON.stringify({ symbols: next }) });
      if (Array.isArray(payload.symbols)) setWatchlist(payload.symbols);
      notifyUserDataChanged("watchlist");
      setMessage({ tone: "success", text: isWatchlisted ? `${stock.symbol} removed from your watchlist.` : `${stock.symbol} added to your watchlist.` });
    } catch (error) { setWatchlist(previous); setMessage({ tone: "error", text: error instanceof Error ? error.message : "Watchlist could not be updated" }); } finally { setSavingWatchlist(false); }
  };

  const submitOrder = async () => {
    if (!canSubmit) return;
    setSubmitting(true); setMessage(null);
    try {
      const payload = await apiJson<{ order?: Order; account?: Account; positions?: Position[] }>("/api/trading/orders", { method: "POST", headers: { "Idempotency-Key": `order-${crypto.randomUUID()}` }, body: JSON.stringify({ symbol: stock.symbol, side, qty: quantity, type: orderType, limit_price: orderType === "limit" ? enteredLimitPrice : undefined }) });
      setConfirmationOpen(false);
      setOrders(current => payload.order ? [payload.order, ...current] : current);
      setAccount(payload.account || null); setPosition((payload.positions || []).find(item => item.symbol === stock.symbol) || null);
      notifyUserDataChanged("account");
      notifyUserDataChanged("orders");
      setMessage({ tone: "success", text: `${side === "buy" ? "Buy" : "Sell"} ${formatQty(quantity)} ${stock.symbol} submitted.` });
    } catch (error) { setMessage({ tone: "error", text: error instanceof Error ? error.message : "Order could not be submitted" }); } finally { setSubmitting(false); }
  };

  const saveAlert = async () => {
    const target = Number(alertTarget);
    if (!Number.isFinite(target) || target <= 0 || savingAlert) return;
    setSavingAlert(true); setMessage(null);
    try { const payload = await apiJson<{ alert?: Alert }>("/api/user/alerts", { method: "POST", body: JSON.stringify({ symbol: stock.symbol, target, direction: alertDirection }) }); if (payload.alert) setAlert(payload.alert); notifyUserDataChanged("alerts"); setMessage({ tone: "success", text: `Price alert saved for ${stock.symbol}.` }); } catch (error) { setMessage({ tone: "error", text: error instanceof Error ? error.message : "Alert could not be saved" }); } finally { setSavingAlert(false); }
  };

  const removeAlert = async () => { try { await apiJson(`/api/user/alerts?symbol=${stock.symbol}`, { method: "DELETE" }); setAlert(null); notifyUserDataChanged("alerts"); setMessage({ tone: "success", text: `Price alert removed for ${stock.symbol}.` }); } catch (error) { setMessage({ tone: "error", text: error instanceof Error ? error.message : "Alert could not be removed" }); } };
  const disabledReason = !quote ? "Waiting for a quote" : maxQuantity < 1 ? side === "buy" ? "Buying power is not available" : "No shares available to sell" : quantity > maxQuantity ? side === "buy" ? "Quantity exceeds buying power" : "Quantity exceeds your position" : "";

  return <div className="symbol-workspace">
    <div className="symbol-toolbar"><Link className="back-link" href="/markets"><Icon name="chevron-right" size={15} /> Markets</Link><div className="symbol-actions"><button aria-pressed={isWatchlisted} className={`secondary-button ${isWatchlisted ? "is-selected" : ""}`} onClick={() => void toggleWatchlist()} disabled={savingWatchlist}><Icon name="bookmark" size={15} /> {isWatchlisted ? "Saved" : "Save symbol"}</button><button className="icon-button" aria-label="More symbol actions"><Icon name="more" /></button></div></div>
    <section className="symbol-header card"><div className="symbol-identity"><CompanyLogo stock={stock} large /><div><div className="symbol-title-line"><span className="ticker-chip">{stock.symbol} · {stock.sector === "ETF" ? "NYSE Arca" : "NASDAQ"}</span><span className="status-pill">{quote ? "Quote available" : status === "loading" ? "Waiting for quote" : "Quote unavailable"}</span></div><h1>{stock.name}</h1><p>{stock.sector}</p></div></div><div className="symbol-price-block"><strong>{quote ? formatCurrency(quote.price) : "—"}</strong><span className={quote && quote.change >= 0 ? "positive" : quote ? "negative" : "muted-value"}>{quote ? `${formatPct(quote.changePercent)} at close` : "Price unavailable"}</span><small>{quote ? `Updated ${formatDateTimeET(quote.updatedAt)}` : "Quote unavailable"}</small></div></section>
    {message && <div className={`toast-message ${message.tone}`} role={message.tone === "error" ? "alert" : "status"}><Icon name={message.tone === "error" ? "close" : "check"} size={15} />{message.text}<button className="toast-close" aria-label="Dismiss message" onClick={() => setMessage(null)}><Icon name="x" size={14} /></button></div>}
    <div className="symbol-layout"><div className="symbol-main">
      <section className="card chart-card"><div className="chart-card-head"><div><span className="section-kicker">Price action</span><h2>{stock.symbol} · {chartMode === "candles" ? "Candles" : "Line"}</h2></div><div className="chart-controls"><div className="chart-mode-control" role="tablist" aria-label="Chart type"><button className={chartMode === "candles" ? "active" : ""} onClick={() => setChartMode("candles")}>Candles</button><button className={chartMode === "line" ? "active" : ""} onClick={() => setChartMode("line")}>Line</button></div><div className="chart-indicator-control"><button className={showVolume ? "active" : ""} onClick={() => setShowVolume(value => !value)}>Volume</button><button className={showSma ? "active" : ""} onClick={() => setShowSma(value => !value)}>SMA 20</button><button className={showEma ? "active" : ""} onClick={() => setShowEma(value => !value)}>EMA 9</button></div></div></div><div className="chart-range-tabs" role="tablist" aria-label="Chart range">{ranges.map(value => <button key={value} className={range === value ? "active" : ""} onClick={() => setRange(value)}>{value}</button>)}</div>{chartLoading ? <div className="chart-empty" role="status"><span className="loading-spinner" />Loading historical prices</div> : chartError ? <div className="chart-empty chart-error" role="alert"><Icon name="close" size={18} /><strong>Chart unavailable</strong><span>{chartError}</span><button className="secondary-button" onClick={() => setChartReload(value => value + 1)}>Try again</button></div> : bars.length < 2 ? <div className="chart-empty"><Icon name="chart" size={20} /><strong>No historical bars returned</strong><span>There is no history for this range yet.</span></div> : <CandleChart bars={bars} labels={labels} height={420} showVolume={showVolume} showSma={showSma} showEma={showEma} currentPrice={currentPrice} orderPrice={orderType === "limit" && enteredLimitPrice > 0 ? enteredLimitPrice : undefined} orderLabel={side === "buy" ? "Buy" : "Sell"} />}<div className="chart-legend"><span><i className="legend-line current" />Current {currentPrice ? formatCurrency(currentPrice) : "unavailable"}</span><span><i className="legend-line order" />{side === "buy" ? "Buy" : "Sell"} price {orderType === "limit" && enteredLimitPrice > 0 ? formatCurrency(enteredLimitPrice) : "set a limit to preview"}</span><span className="chart-source">{range} history · ET</span></div></section>
      <section className="card company-card"><div className="panel-heading"><div><span className="section-kicker">Company profile</span><h2>Understand the business</h2></div><a className="text-link" href={profile.website} target="_blank" rel="noreferrer">Company site <Icon name="chevron-right" size={13} /></a></div><p>{profile.description}</p><div className="company-facts"><span><small>Industry</small><strong>{profile.industry}</strong></span><span><small>Headquarters</small><strong>{profile.headquarters}</strong></span><span><small>Founded</small><strong>{profile.founded}</strong></span></div></section>
    </div><aside className="symbol-side">
      <section className="card order-ticket"><div className="ticket-tabs" role="tablist" aria-label="Trading tools"><button className={ticketTab === "trade" ? "active" : ""} onClick={() => setTicketTab("trade")}>Trade</button><button className={ticketTab === "alert" ? "active" : ""} onClick={() => setTicketTab("alert")}>Price alert</button></div>{ticketTab === "trade" ? <><div className="trade-side-tabs"><button className={side === "buy" ? "active buy" : ""} onClick={() => setSide("buy")}>Buy</button><button className={side === "sell" ? "active sell" : ""} onClick={() => setSide("sell")}>Sell</button></div><div className="ticket-context"><span>{side === "buy" ? "Buying power" : "Your position"}</span><strong>{side === "buy" ? formatCurrency(buyingPower) : `${formatQty(heldQuantity)} sh · avg ${formatCurrency(Number(position?.avg_entry_price || 0))}`}</strong></div><div className="size-toggle" role="tablist" aria-label="Order size unit"><button className={sizeMode === "shares" ? "active" : ""} onClick={() => setSizeMode("shares")}>Shares</button><button className={sizeMode === "dollars" ? "active" : ""} onClick={() => setSizeMode("dollars")}>Dollars</button></div><label className="field-label">{sizeMode === "shares" ? "Shares" : "Order value"}<div className="stepper-input"><button type="button" aria-label="Decrease order size" onClick={() => changeQuantity(-1)}>−</button><input className="number-input" type="number" min="1" max={sizeMode === "shares" ? maxQuantity || undefined : buyingPower || undefined} step="1" value={sizeMode === "shares" ? quantity : Math.round(quantity * executionPrice)} onChange={event => onSizeChange(event.target.value)} disabled={!quote} /><button type="button" aria-label="Increase order size" onClick={() => changeQuantity(1)}>+</button></div></label><div className="size-presets">{[[.25, "25%"], [.5, "50%"], [.75, "75%"], [1, "Max"]].map(([percent, label]) => <button key={label} type="button" onClick={() => setPreset(Number(percent))} disabled={!maxQuantity}>{label}</button>)}</div><div className="ticket-available"><span>Available</span><strong>{formatQty(maxQuantity)} shares</strong></div><div className="order-type-tabs" role="tablist" aria-label="Order type"><button className={orderType === "market" ? "active" : ""} onClick={() => setOrderType("market")}>Market</button><button className={orderType === "limit" ? "active" : ""} onClick={() => setOrderType("limit")}>Limit</button></div>{orderType === "limit" && <label className="field-label">Limit price<input className="number-input" type="number" min="0.01" step="0.01" value={limitPrice} placeholder={currentPrice ? formatMoney(currentPrice) : "Enter a price"} onChange={event => setLimitPrice(event.target.value)} /></label>}<div className="ticket-summary"><span><em>Est. price</em><strong>{executionPrice ? `${formatCurrency(executionPrice)} ${orderType === "market" ? "last" : "limit"}` : "—"}</strong></span><span><em>Shares</em><strong>{formatQty(quantity)}</strong></span><span><em>{side === "buy" ? "Estimated cost" : "Estimated proceeds"}</em><strong>{executionPrice ? formatCurrency(notional) : "—"}</strong></span><span><em>Fees</em><strong>$0.00</strong></span></div><div className="ticket-note"><Icon name="info" size={14} /><span>{side === "buy" ? "Orders cannot exceed buying power after the 5% reserve." : `You can sell up to ${formatQty(maxSellQuantity)} shares.`}</span></div>{disabledReason && <div className="ticket-disabled-reason" role="status">{disabledReason}</div>}<button className={`primary-button trade-submit ${side === "sell" ? "sell-button" : ""}`} disabled={!canSubmit || submitting} onClick={() => setConfirmationOpen(true)}>{submitting ? "Submitting…" : quote ? `Review ${side} · ${formatQty(quantity)} ${stock.symbol}` : "Waiting for price"}<Icon name="chevron-right" size={14} /></button></> : <div className="alert-form"><p>Get a reminder when {stock.symbol} crosses a price you choose.</p><label className="field-label">Notify me when price is<select className="select-input" value={alertDirection} onChange={event => setAlertDirection(event.target.value as "above" | "below")}><option value="above">Above</option><option value="below">Below</option></select></label><label className="field-label">Target price<input className="number-input" type="number" min="0.01" step="0.01" value={alertTarget} onChange={event => setAlertTarget(event.target.value)} placeholder={currentPrice ? formatMoney(currentPrice) : "Enter a target"} /></label><button className="primary-button full-button" disabled={!Number(alertTarget) || savingAlert} onClick={() => void saveAlert()}>{savingAlert ? "Saving…" : alert ? "Update alert" : "Create alert"}</button>{alert && <div className="saved-alert"><span>{alert.direction === "above" ? "Above" : "Below"} {formatCurrency(alert.target)}</span><button className="text-link" onClick={() => void removeAlert()}>Remove</button></div>}</div>}</section>
      <section className="card position-card"><div className="panel-heading"><div><span className="section-kicker">Your position</span><h2>{position ? `${formatQty(heldQuantity)} shares` : "No position"}</h2></div><Link className="icon-button" href="/portfolio" aria-label="Open portfolio"><Icon name="chevron-right" size={16} /></Link></div>{position ? <div className="position-facts"><span><small>Average entry</small><strong>{formatCurrency(Number(position.avg_entry_price))}</strong></span><span><small>Market value</small><strong>{formatCurrency(Number(position.market_value))}</strong></span><span><small>Day P/L</small><strong className={intradayPnl >= 0 ? "positive" : "negative"}>{intradayPnl === 0 ? "0.00" : formatMoney(intradayPnl, 2)}</strong></span><span><small>Total P/L</small><strong className={positionPnl >= 0 ? "positive" : "negative"}>{positionPnl === 0 ? "0.00" : formatMoney(positionPnl, 2)}</strong></span></div> : <p className="muted-copy">Your position will appear here after an accepted order.</p>}</section>
      <section className="card orders-card"><div className="panel-heading"><div><span className="section-kicker">Orders</span><h2>Recent orders</h2></div><span className="data-count">{orders.length}</span></div>{orders.length ? <div className="symbol-orders">{orders.slice(0, 4).map(order => <div className="symbol-order-row" key={order.id}><span className={`order-side ${order.side}`}>{order.side === "buy" ? "Buy" : "Sell"}</span><span className="asset-copy"><strong>{formatQty(Number(order.qty))} {stock.symbol}</strong><small>{orderStatusLabel(order.status)} · {order.type}</small></span><span className="mono">{order.filled_avg_price ? formatCurrency(Number(order.filled_avg_price)) : "—"}</span></div>)}</div> : <p className="muted-copy">No orders for this symbol yet.</p>}</section>
    </aside></div>
    {confirmationOpen && <div className="modal-backdrop" role="presentation"><section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><button className="icon-button modal-close" aria-label="Close order review" onClick={() => setConfirmationOpen(false)}><Icon name="close" /></button><span className="section-kicker">Review order</span><h2 id="confirm-title">{side === "buy" ? "Buy" : "Sell"} {formatQty(quantity)} {stock.symbol}?</h2><p>{orderType === "market" ? "The order will use the current quote when it is submitted." : `The order will use a limit price of ${formatCurrency(enteredLimitPrice)}.`}</p><div className="confirm-summary"><span>Estimated {side === "buy" ? "cost" : "proceeds"}<strong>{formatCurrency(notional)}</strong></span><span>Buying power after<strong>{formatCurrency(Math.max(0, buyingPower - (side === "buy" ? notional : 0)))}</strong></span></div><div className="modal-actions"><button className="secondary-button" onClick={() => setConfirmationOpen(false)}>Keep editing</button><button className={`primary-button ${side === "sell" ? "sell-button" : ""}`} disabled={submitting} onClick={() => void submitOrder()}>{submitting ? "Submitting…" : `Place ${side} order`}</button></div></section></div>}
  </div>;
}
