"use client";

/* Catalog brand assets are dynamic and have an on-error local fallback. */
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import type { Stock } from "../lib/market-catalog";

export type IconName = "arrow-down" | "arrow-up" | "bell" | "bookmark" | "book" | "calendar" | "chart" | "chevron-down" | "chevron-right" | "check" | "close" | "eye" | "eye-off" | "filter" | "grid" | "help" | "info" | "layers" | "menu" | "more" | "plus" | "search" | "settings" | "sparkle" | "trend" | "wallet" | "x";

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  const paths: Record<IconName, ReactNode> = {
    "arrow-down": <path d="m6 9 6 6 6-6" />, "arrow-up": <path d="m6 15 6-6 6 6" />, "bell": <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z" /><path d="M4 6h14M8 3v17" /></>,
    calendar: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>, chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 3-4 3 2 5-7" /></>,
    "chevron-down": <path d="m6 9 6 6 6-6" />, "chevron-right": <path d="m9 18 6-6-6-6" />, check: <path d="m5 12 4 4L19 6" />, close: <><path d="M5 5l14 14M19 5 5 19" /></>,
    filter: <path d="M4 6h16M7 12h10M10 18h4" />, grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>, eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>, "eye-off": <><path d="m3 3 18 18M10.6 6.2A10.2 10.2 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.1 3.6M6.2 6.9C3.9 8.4 2.5 12 2.5 12s3.5 6 9.5 6c1 0 1.9-.2 2.7-.5" /></>, info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>, help: <><circle cx="12" cy="12" r="9" /><path d="M9.7 9a2.4 2.4 0 1 1 4.1 1.7c-.9.8-1.8 1.2-1.8 2.6M12 17h.01" /></>, menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>, more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>, search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>, settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.42 1.42-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V20h-2v-.09a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.42-1.42.06-.06A1.7 1.7 0 0 0 9.4 15a1.7 1.7 0 0 0-1.56-1.03H7v-2h.84A1.7 1.7 0 0 0 9.4 11a1.7 1.7 0 0 0-.34-1.88L9 9.06l1.42-1.42.06.06a1.7 1.7 0 0 0 1.03.34 1.7 1.7 0 0 0 1.03-1.56V6h2v.48a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06L19.78 9l-.06.06a1.7 1.7 0 0 0-.34 1.88 1.7 1.7 0 0 0 1.56 1.03H21v2h-.06A1.7 1.7 0 0 0 19.4 15Z" /></>,
    sparkle: <><path d="M4 17 10 11l4 4 6-8" /><path d="M15 7h5v5" /></>,
    bookmark: <path d="M6 4.5A2.5 2.5 0 0 1 8.5 2h7A2.5 2.5 0 0 1 18 4.5V21l-6-3.7L6 21V4.5Z" />, trend: <><path d="M4 17 10 11l4 4 6-8" /><path d="M15 7h5v5" /></>, wallet: <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 17.5v-11Z" /><path d="M4 7h14a2 2 0 0 1 2 2v2H16a2 2 0 0 0 0 4h4" /><circle cx="16" cy="13" r=".6" fill="currentColor" /></>, x: <><path d="M5 5l14 14M19 5 5 19" /></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

export function TradebitMark({ size = 30 }: { size?: number }) {
  return <img className="tradebit-mark" src="/tradebit-mark.svg" width={size} height={size} alt="" aria-hidden="true" />;
}

export function CompanyLogo({ stock, large = false }: { stock: Stock; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const customBrand = ["MSFT", "AMZN", "VOO", "SPY", "QQQ", "JPM"].includes(stock.symbol);
  return <span className={`company-logo ${large ? "company-logo-large" : ""} ${failed ? "logo-fallback" : ""} ${customBrand ? "custom-logo" : ""}`} style={{ "--logo-color": stock.color } as CSSProperties} aria-hidden="true">
    {customBrand && <b className={`brand-glyph brand-glyph-${stock.symbol.toLowerCase()}`} aria-hidden="true">{stock.symbol === "MSFT" ? <><i /><i /><i /><i /></> : stock.symbol === "AMZN" ? "a" : stock.symbol === "JPM" ? "JPM" : stock.symbol.slice(0, 1)}</b>}
    <span className="logo-initial">{stock.symbol.slice(0, 1)}</span>
    {!failed && !customBrand && <img src={`https://cdn.simpleicons.org/${stock.logo}/${stock.color.replace("#", "")}`} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />}
  </span>;
}

export function Sparkline({ values, positive, color }: { values: number[]; positive: boolean; color?: string }) {
  const points = values.map((value, index) => `${(index / Math.max(values.length - 1, 1)) * 100},${100 - value}`).join(" ");
  return <svg className="sparkline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke={color || (positive ? "#13966a" : "#c94d55")} strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>;
}

export function AreaChart({ values, labels, height = 210, positive = true, interactive = true, showAverage = false, currentPrice, orderPrice, orderLabel = "Order" }: { values: number[]; labels: string[]; height?: number; positive?: boolean; interactive?: boolean; showAverage?: boolean; currentPrice?: number; orderPrice?: number; orderLabel?: string }) {
  const safeValues = useMemo(() => values.length ? values : [0], [values]);
  const [zoom, setZoom] = useState(1);
  const [start, setStart] = useState(0);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const visibleCount = Math.max(8, Math.min(safeValues.length, Math.round(safeValues.length / zoom)));
  const maxStart = Math.max(0, safeValues.length - visibleCount);
  useEffect(() => { setStart(current => Math.min(current, maxStart)); }, [maxStart]);
  const visible = useMemo(() => safeValues.slice(start, start + visibleCount), [safeValues, start, visibleCount]);
  const referencePrices = [currentPrice, orderPrice].filter((price): price is number => Number.isFinite(price));
  const min = Math.min(...visible, ...referencePrices); const max = Math.max(...visible, ...referencePrices); const span = max - min || 1;
  const point = (value: number, index: number) => `${(index / Math.max(visible.length - 1, 1)) * 100},${90 - ((value - min) / span) * 76}`;
  const line = visible.map(point).join(" ");
  const average = visible.map((_, index) => { const source = safeValues.slice(Math.max(0, start + index - 19), start + index + 1); return point(source.reduce((total, item) => total + item, 0) / source.length, index); }).join(" ");
  const hoverX = hoverIndex === null ? 0 : (hoverIndex / Math.max(visible.length - 1, 1)) * 100;
  const hoverY = hoverIndex === null ? 0 : 90 - ((visible[hoverIndex] - min) / span) * 76;
  const lineY = (price: number) => Math.max(6, Math.min(90, 90 - ((price - min) / span) * 76));
  const currentLineY = Number.isFinite(currentPrice) ? lineY(currentPrice as number) : null;
  const orderLineY = Number.isFinite(orderPrice) ? lineY(orderPrice as number) : null;
  const clampStart = (next: number) => Math.min(maxStart, Math.max(0, next));
  const updateHover = (event: PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    if (drag.current) {
      const delta = Math.round((drag.current.x - event.clientX) / Math.max(event.currentTarget.clientWidth, 1) * visible.length);
      setStart(clampStart(drag.current.start + delta));
      setHoverIndex(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    setHoverIndex(Math.round(ratio * Math.max(visible.length - 1, 1)));
  };
  return <div className={`area-chart ${interactive ? "area-chart-interactive" : ""}`} style={{ height }}><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={interactive ? "Interactive performance chart. Scroll to zoom, drag to pan, and hover for values." : "Performance chart"} onWheel={event => { if (!interactive) return; event.preventDefault(); setZoom(current => Math.min(5, Math.max(1, current + (event.deltaY < 0 ? .5 : -.5)))); }} onPointerDown={event => { if (!interactive) return; drag.current = { x: event.clientX, start }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={updateHover} onPointerUp={event => { if (!interactive) return; drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => { if (!drag.current) setHoverIndex(null); }}><path d={`M 0,100 ${line} 100,100 Z`} fill={positive ? "#edf8f3" : "#f3f5f6"} /><polyline points={line} fill="none" stroke={positive ? "#0c9b6c" : "#657184"} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />{currentLineY !== null && <line x1="0" x2="100" y1={currentLineY} y2={currentLineY} stroke="#138b67" strokeWidth="1.15" strokeDasharray="4 2" vectorEffect="non-scaling-stroke" />}{orderLineY !== null && <line x1="0" x2="100" y1={orderLineY} y2={orderLineY} stroke="#657184" strokeWidth="1.15" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />}{showAverage && <polyline points={average} fill="none" stroke="#657184" strokeWidth="1.2" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />}{hoverIndex !== null && <><line x1={hoverX} x2={hoverX} y1="5" y2="92" stroke="#8b9aa5" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" /><circle cx={hoverX} cy={hoverY} r="2.3" fill={positive ? "#0c9b6c" : "#657184"} stroke="#fff" strokeWidth="1" vectorEffect="non-scaling-stroke" /></>}</svg>{currentLineY !== null && <span className="chart-price-label chart-price-current" style={{ top: `${currentLineY}%` }}>Current ${currentPrice?.toFixed(2)}</span>}{orderLineY !== null && <span className="chart-price-label chart-price-order" style={{ top: `${orderLineY}%` }}>{orderLabel} ${orderPrice?.toFixed(2)}</span>}<div className="chart-grid"><i /><i /><i /><i /></div>{interactive && <div className="chart-interaction-hint">Scroll to zoom · drag to pan · hover for detail</div>}{hoverIndex !== null && <div className="chart-tooltip" style={{ left: `${Math.min(86, Math.max(8, hoverX))}%` }}><strong>${visible[hoverIndex].toFixed(2)}</strong><span>{labels[hoverIndex % Math.max(labels.length, 1)] || "Quote"}</span></div>}<div className="chart-labels">{labels.map(label => <span key={label}>{label}</span>)}</div></div>;
}

export type ChartBar = { t?: string; o?: number; h?: number; l?: number; c: number; v?: number };

function movingAverage(values: number[], period: number, exponential = false) {
  return values.map((value, index) => {
    if (exponential) {
      const source = values.slice(0, index + 1);
      const alpha = 2 / (period + 1);
      return source.reduce((current, item, itemIndex) => itemIndex === 0 ? item : (item * alpha) + (current * (1 - alpha)), source[0]);
    }
    const source = values.slice(Math.max(0, index - period + 1), index + 1);
    return source.reduce((total, item) => total + item, 0) / source.length;
  });
}

export function CandleChart({ bars, labels, height = 330, showVolume = true, showSma = false, showEma = false, currentPrice, orderPrice, orderLabel = "Order" }: { bars: ChartBar[]; labels: string[]; height?: number; showVolume?: boolean; showSma?: boolean; showEma?: boolean; currentPrice?: number; orderPrice?: number; orderLabel?: string }) {
  const safeBars = useMemo(() => bars.length > 1 ? bars : [{ c: 0, o: 0, h: 0, l: 0, v: 0 }], [bars]);
  const [zoom, setZoom] = useState(2);
  const [start, setStart] = useState(0);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const visibleCount = Math.min(safeBars.length, Math.max(8, Math.round(safeBars.length / zoom)));
  const maxStart = Math.max(0, safeBars.length - visibleCount);
  useEffect(() => { setStart(maxStart); }, [maxStart]);
  const visible = useMemo(() => safeBars.slice(start, start + visibleCount).map(bar => {
    const close = Number(bar.c) || 0;
    const open = Number(bar.o ?? close) || close;
    const high = Math.max(Number(bar.h ?? close) || close, open, close);
    const low = Math.min(Number(bar.l ?? close) || close, open, close);
    return { ...bar, o: open, h: high, l: low, c: close, v: Number(bar.v || 0) };
  }), [safeBars, start, visibleCount]);
  const highs = visible.map(bar => bar.h);
  const lows = visible.map(bar => bar.l);
  const rawMax = Math.max(...highs, Number.isFinite(currentPrice) ? currentPrice as number : 1, Number.isFinite(orderPrice) ? orderPrice as number : 1, 1);
  const rawMin = Math.min(...lows, Number.isFinite(currentPrice) ? currentPrice as number : Infinity, Number.isFinite(orderPrice) ? orderPrice as number : Infinity);
  const padding = Math.max((rawMax - rawMin) * .08, Math.abs(rawMax) * .002, .01);
  const max = rawMax + padding;
  const min = rawMin - padding;
  const span = max - min || 1;
  const maxVolume = Math.max(...visible.map(bar => bar.v), 1);
  const priceY = (value: number) => 7 + ((max - value) / span) * 63;
  const xAt = (index: number) => ((index + .5) / Math.max(visible.length, 1)) * 100;
  const candleWidth = Math.max(1.15, Math.min(2.4, 88 / Math.max(visible.length, 1)));
  const values = visible.map(bar => bar.c);
  const sma = movingAverage(values, 20);
  const ema = movingAverage(values, 9, true);
  const line = (source: number[]) => source.map((value, index) => `${xAt(index)},${priceY(value)}`).join(" ");
  const hoverX = hoverIndex === null ? 0 : xAt(hoverIndex);
  const hoverBar = hoverIndex === null ? null : visible[hoverIndex];
  const priceLineY = (price: number) => Math.max(7, Math.min(70, priceY(price)));
  const currentLineY = Number.isFinite(currentPrice) ? priceLineY(currentPrice as number) : null;
  const orderLineY = Number.isFinite(orderPrice) ? priceLineY(orderPrice as number) : null;
  const clampStart = (next: number) => Math.min(maxStart, Math.max(0, next));
  const updateHover = (event: PointerEvent<SVGSVGElement>) => {
    if (drag.current) {
      const delta = Math.round((drag.current.x - event.clientX) / Math.max(event.currentTarget.clientWidth, 1) * visible.length);
      setStart(clampStart(drag.current.start + delta));
      setHoverIndex(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    setHoverIndex(Math.min(visible.length - 1, Math.round(ratio * Math.max(visible.length - 1, 1))));
  };
  const labelFor = (index: number) => labels[(start + index) % Math.max(labels.length, 1)] || "Quote";
  const axis = [max, max - span / 3, max - (span * 2) / 3, min];
  return <div className="candle-chart" style={{ height }}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Interactive candlestick chart. Scroll to zoom, drag to pan, and hover for OHLC details." onWheel={event => { event.preventDefault(); setZoom(current => Math.min(5, Math.max(1, current + (event.deltaY < 0 ? .5 : -.5)))); }} onPointerDown={event => { drag.current = { x: event.clientX, start }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={updateHover} onPointerUp={event => { drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => { if (!drag.current) setHoverIndex(null); }}>
      {axis.map((value, index) => <line key={`grid-${index}`} x1="0" x2="100" y1={priceY(value)} y2={priceY(value)} stroke="#e9ecef" strokeDasharray="1.4 1.6" vectorEffect="non-scaling-stroke" />)}
      {showVolume && visible.map((bar, index) => { const barHeight = Math.max(2, (bar.v / maxVolume) * 17); return <rect key={`volume-${index}`} x={xAt(index) - candleWidth / 2} y={94 - barHeight} width={candleWidth} height={barHeight} fill={bar.c >= bar.o ? "#14956d" : "#cb4d58"} opacity=".5" />; })}
      {showSma && <polyline points={line(sma)} fill="none" stroke="#657184" strokeWidth="1.05" vectorEffect="non-scaling-stroke" />}
      {showEma && <polyline points={line(ema)} fill="none" stroke="#6f63c6" strokeWidth="1.05" vectorEffect="non-scaling-stroke" />}
      {visible.map((bar, index) => { const up = bar.c >= bar.o; const x = xAt(index); const openY = priceY(bar.o); const closeY = priceY(bar.c); const bodyY = Math.min(openY, closeY); const bodyHeight = Math.max(1.7, Math.abs(openY - closeY)); return <g key={`${bar.t || index}-${bar.c}`}><line x1={x} x2={x} y1={priceY(bar.h)} y2={priceY(bar.l)} stroke={up ? "#0f815f" : "#b8444e"} strokeWidth="1.05" vectorEffect="non-scaling-stroke" /><rect x={x - candleWidth / 2} y={bodyY} width={candleWidth} height={bodyHeight} fill={up ? "#14956d" : "#cb4d58"} stroke={up ? "#0b7658" : "#a83d48"} strokeWidth=".2" /></g>; })}
      {currentLineY !== null && <line x1="0" x2="100" y1={currentLineY} y2={currentLineY} stroke="#138b67" strokeWidth="1.15" strokeDasharray="4 2" vectorEffect="non-scaling-stroke" />}
      {orderLineY !== null && <line x1="0" x2="100" y1={orderLineY} y2={orderLineY} stroke="#657184" strokeWidth="1.15" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />}
      {hoverIndex !== null && <line x1={hoverX} x2={hoverX} y1="4" y2="96" stroke="#7d8793" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />}
    </svg>{currentLineY !== null && <span className="chart-price-label chart-price-current" style={{ top: `${currentLineY}%` }}>Current ${currentPrice?.toFixed(2)}</span>}{orderLineY !== null && <span className="chart-price-label chart-price-order" style={{ top: `${orderLineY}%` }}>{orderLabel} ${orderPrice?.toFixed(2)}</span>}
    <div className="candle-axis" aria-hidden="true">{axis.map(value => <span key={value}>${value.toFixed(2)}</span>)}</div>
    <div className="candle-chart-hint">Scroll to zoom · drag to pan · hover for OHLC</div>
    {hoverBar && <div className="candle-tooltip" style={{ left: `${Math.min(87, Math.max(13, hoverX))}%` }}><strong>{labelFor(hoverIndex || 0)}</strong><span>O {hoverBar.o.toFixed(2)} · H {hoverBar.h.toFixed(2)}</span><span>L {hoverBar.l.toFixed(2)} · C {hoverBar.c.toFixed(2)}</span><span>Vol {hoverBar.v ? `${(hoverBar.v / 1000000).toFixed(2)}M` : "—"}</span></div>}
    <div className="chart-labels">{[0, Math.floor((visible.length - 1) / 2), visible.length - 1].map(index => <span key={`${index}-${labelFor(index)}`}>{labelFor(index)}</span>)}</div>
    <div className="candle-chart-zoom">{zoom > 1 ? `${zoom.toFixed(1)}×` : "100%"}</div>
  </div>;
}

export function VolumeChart({ values, labels, height = 210 }: { values: number[]; labels: string[]; height?: number }) {
  const max = Math.max(...values, 1);
  return <div className="volume-chart" style={{ height }} role="img" aria-label="Volume chart"><div className="volume-bars">{values.map((value, index) => <i key={`${index}-${value}`} style={{ height: `${Math.max(8, (value / max) * 100)}%` }} />)}</div><div className="chart-labels">{labels.map(label => <span key={label}>{label}</span>)}</div></div>;
}

export function LiveDot({ status = "live" }: { status?: "live" | "muted" }) { return <span className={`live-dot ${status === "muted" ? "status-muted" : ""}`} />; }
