"use client";

import { useEffect, useMemo, useState } from "react";
import { stocks, type LiveSnapshot } from "../lib/market-catalog";

export type MarketConnection = "loading" | "live" | "degraded" | "offline";

export function useMarketData(symbolList: string[] = stocks.map(stock => stock.symbol)) {
  const [data, setData] = useState<Record<string, LiveSnapshot>>({});
  const [status, setStatus] = useState<MarketConnection>("loading");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const symbols = useMemo(() => symbolList.map(symbol => symbol.toUpperCase()).join(","), [symbolList]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(`/api/market/snapshots?symbols=${symbols}`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Market snapshot request failed");
        const payload = await response.json() as { snapshots?: Record<string, LiveSnapshot> };
        if (!cancelled && payload.snapshots) { setData(current => ({ ...current, ...payload.snapshots })); setStatus("live"); setLastUpdated(new Date()); }
      } catch (error) {
        if (!cancelled && !(error instanceof DOMException && error.name === "AbortError")) setStatus(current => current === "loading" ? "offline" : "degraded");
      }
    };
    void load();
    const poll = window.setInterval(load, 30000);
    let stream: EventSource | null = null;
    try { stream = new EventSource(`/api/market/stream?symbols=${symbols}`); } catch { if (!cancelled) setStatus("offline"); }
    stream?.addEventListener("status", event => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as { connected?: boolean };
        if (!cancelled) setStatus(payload.connected ? "live" : current => current === "live" ? "degraded" : current);
      } catch { if (!cancelled) setStatus("degraded"); }
    });
    stream?.addEventListener("market", event => {
      try {
        const update = JSON.parse((event as MessageEvent).data) as { symbol: string; price: number; updatedAt: string };
        if (cancelled || !update.symbol || !Number.isFinite(update.price) || !Number.isFinite(Date.parse(update.updatedAt))) return;
        setData(current => {
          const previous = current[update.symbol];
          if (!previous) return current;
          const priorClose = previous.prevDailyBar?.c || previous.price - previous.change;
          const change = update.price - priorClose;
          return { ...current, [update.symbol]: { ...previous, price: update.price, change, changePercent: priorClose ? (change / priorClose) * 100 : previous.changePercent, updatedAt: update.updatedAt } };
        });
        setStatus("live"); setLastUpdated(new Date());
      } catch { if (!cancelled) setStatus("degraded"); }
    });
    if (stream) stream.onerror = () => { if (!cancelled) setStatus(current => current === "live" ? "degraded" : "offline"); };
    return () => { cancelled = true; controller.abort(); window.clearInterval(poll); stream?.close(); };
  }, [symbols, refreshKey]);

  return { data, status, lastUpdated, refresh: () => setRefreshKey(value => value + 1) };
}
