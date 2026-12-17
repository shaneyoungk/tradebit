"use client";

import { useEffect, useMemo, useState } from "react";
import { formatChange, formatCurrency, formatDateTimeET } from "../lib/formatters";
import { apiJson } from "./api-client";
import { AreaChart, Icon } from "./ui";

type EquityPoint = { t: string; value: number };

export function PortfolioPerformancePanel() {
  const [history, setHistory] = useState<EquityPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiJson<{ account?: { equity_history?: EquityPoint[] } }>("/api/trading/account", { cache: "no-store", signal: controller.signal })
      .then(payload => {
        const next = Array.isArray(payload.account?.equity_history) ? payload.account?.equity_history.filter(point => Number.isFinite(point.value) && Number.isFinite(Date.parse(point.t))) : [];
        setHistory(next || []);
      })
      .catch(problem => { if (!controller.signal.aborted) setError(problem instanceof Error ? problem.message : "Portfolio history unavailable"); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const values = useMemo(() => history.map(point => point.value), [history]);
  const labels = useMemo(() => history.map(point => formatDateTimeET(point.t).replace(/:00 /, " ")), [history]);
  const start = values[0] || 0;
  const end = values.at(-1) || start;
  const change = end - start;

  return <section className="card performance-panel portfolio-performance-panel">
    <div className="panel-heading"><div><span className="section-kicker">Portfolio</span><h2>Equity curve</h2></div><span className="chart-source">Account history</span></div>
    {loading ? <div className="chart-empty" role="status"><span className="loading-spinner" />Loading portfolio history</div> : error ? <div className="chart-empty chart-error" role="alert"><Icon name="close" size={18} /><strong>History unavailable</strong><span>{error}</span></div> : values.length > 1 ? <><div className="performance-meta"><div><span>Current value</span><strong>{formatCurrency(end)}</strong></div><div><span>Since first record</span><strong className={change >= 0 ? "positive" : "negative"}>{change >= 0 ? "+" : "−"}{formatCurrency(Math.abs(change))}</strong></div><div><span>As of</span><strong>{formatDateTimeET(history.at(-1)?.t || new Date())}</strong></div></div><AreaChart values={values} labels={labels} height={248} positive={change >= 0} /></> : <div className="chart-empty" role="status"><span className="empty-icon">—</span><strong>Portfolio history starts here</strong><span>Your equity curve will appear after the account records its first change.</span></div>}
  </section>;
}
