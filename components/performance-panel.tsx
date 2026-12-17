"use client";

import { useEffect, useMemo, useState } from "react";
import { formatCurrency, formatDateTimeET, formatPct } from "../lib/formatters";
import { ranges, withLiveData, stocks, type Range } from "../lib/market-catalog";
import { apiJson } from "./api-client";
import { AreaChart } from "./ui";
import { useMarketData } from "./use-market-data";

type HistoricalBar = { t: string; c: number; o?: number; h?: number; l?: number; v?: number };

function chartLabel(timestamp: string, range: Range) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  if (range === "1D" || range === "1W") return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", hour12: true }).format(date);
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" }).format(date);
}

function sampledLabels(bars: HistoricalBar[], range: Range) {
  if (!bars.length) return [];
  const indexes = Array.from(new Set([0, Math.floor((bars.length - 1) / 3), Math.floor((bars.length - 1) / 2), Math.floor((bars.length - 1) * .75), bars.length - 1]));
  return indexes.map(index => chartLabel(bars[index].t, range));
}

export function PerformancePanel({ symbol = "QQQ", title = "Market benchmark", compact = false }: { symbol?: string; title?: string; compact?: boolean }) {
  const { data } = useMarketData([symbol]);
  const [range, setRange] = useState<Range>("1D");
  const [bars, setBars] = useState<HistoricalBar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const stock = withLiveData(stocks.find(item => item.symbol === symbol) || stocks[0], data[symbol]);
  const hasQuote = Boolean(data[symbol]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setBars([]);
    apiJson<{ bars?: HistoricalBar[] }>(`/api/market/bars?symbol=${encodeURIComponent(symbol)}&range=${range}`, { cache: "no-store", signal: controller.signal })
      .then(payload => {
        const nextBars = Array.isArray(payload.bars) ? payload.bars.filter(bar => Number.isFinite(bar.c) && Number.isFinite(Date.parse(bar.t))) : [];
        if (nextBars.length < 2) setError("Historical bars are not available for this range.");
        setBars(nextBars);
      })
      .catch(problem => { if (!controller.signal.aborted) setError(problem instanceof Error ? problem.message : "Historical market data is unavailable."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [range, symbol]);

  const values = useMemo(() => bars.map(bar => Number(bar.c)).filter(Number.isFinite), [bars]);
  const labels = useMemo(() => sampledLabels(bars, range), [bars, range]);
  const rangeLow = values.length ? Math.min(...values) : 0;
  const rangeHigh = values.length ? Math.max(...values) : 0;
  const currentPrice = hasQuote ? stock.price : undefined;
  const sameSession = currentPrice === undefined || !values.length || currentPrice >= rangeLow && currentPrice <= rangeHigh;

  return <section className={`card performance-panel ${compact ? "performance-compact" : ""}`}>
    <div className="panel-heading"><div><span className="section-kicker">{title}</span><h2>{symbol} price history</h2></div><div className={`sync-pill ${loading ? "syncing" : ""}`}><span /> {loading ? "Loading history" : error ? "Unavailable" : "History available"}</div></div>
    <div className="performance-meta" aria-label={`${symbol} market summary`}><div><span>Last quote</span><strong>{currentPrice === undefined ? "—" : formatCurrency(currentPrice)}</strong></div><div><span>Change</span><strong className={hasQuote ? (stock.changePercent >= 0 ? "positive" : "negative") : "muted-value"}>{hasQuote ? formatPct(stock.changePercent) : "—"}</strong></div><div><span>{sameSession ? "Observed range" : "Previous session"}</span><strong>{values.length ? `${formatCurrency(rangeLow)} – ${formatCurrency(rangeHigh)}` : "—"}</strong></div></div>
    <div className="chart-tabs" role="tablist" aria-label={`${symbol} performance range`}>{ranges.map(item => <button key={item} className={range === item ? "active" : ""} onClick={() => setRange(item)} role="tab" aria-selected={range === item}>{item}</button>)}</div>
    {values.length > 1 ? <AreaChart values={values} labels={labels} height={compact ? 164 : 248} positive={hasQuote ? stock.changePercent >= 0 : true} currentPrice={currentPrice} /> : <div className="chart-empty" role="status"><span className="empty-icon">—</span><strong>{loading ? "Loading market history" : "No historical bars"}</strong><span>{error || "Try another timeframe when history is available."}</span></div>}
    <div className="chart-footnote"><span>{error ? "Historical data unavailable" : `${range} price history`}</span><span>{formatDateTimeET(new Date())}</span></div>
  </section>;
}
