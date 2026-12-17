import "server-only";

type AlpacaConfig = {
  dataUrl: string;
  key: string;
  secret: string;
  feed: "iex" | "sip";
};

export function getAlpacaConfig(): AlpacaConfig {
  const dataUrl = process.env.ALPACA_DATA_URL || "https://data.alpaca.markets";
  const key = process.env.ALPACA_API_KEY || "";
  const secret = process.env.ALPACA_API_SECRET || "";
  return {
    dataUrl: /^https:\/\//i.test(dataUrl) ? dataUrl.replace(/\/$/, "") : "https://data.alpaca.markets",
    key,
    secret,
    feed: process.env.ALPACA_DATA_FEED === "sip" ? "sip" : "iex",
  };
}

export function assertAlpacaConfig() {
  const config = getAlpacaConfig();
  if (!config.key || !config.secret) throw new Error("Alpaca credentials are not configured");
  return config;
}

export async function alpacaFetch<T>(url: string, init?: RequestInit) {
  const config = assertAlpacaConfig();
  const requestedUrl = new URL(url);
  const configuredUrl = new URL(config.dataUrl);
  if (requestedUrl.origin !== configuredUrl.origin) throw new Error("Invalid Alpaca request origin");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const callerSignal = init?.signal;
  const abortFromCaller = () => controller.abort();
  callerSignal?.addEventListener("abort", abortFromCaller, { once: true });

  try {
  const response = await fetch(url, {
    ...init,
    signal: controller.signal,
    headers: {
      Accept: "application/json",
      ...(init?.headers || {}),
      // Keep provider credentials authoritative even if an internal caller
      // supplies an overlapping header.
      "APCA-API-KEY-ID": config.key,
      "APCA-API-SECRET-KEY": config.secret,
    },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null) as T | { message?: string } | null;
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "message" in payload ? payload.message : undefined;
    throw new Error(message || `Alpaca request failed (${response.status})`);
  }
  return payload as T;
  } finally {
    clearTimeout(timeout);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}

export type AlpacaSnapshot = {
  latestTrade?: { p?: number; t?: string };
  latestQuote?: { ap?: number; bp?: number; t?: string };
  minuteBar?: { c?: number; o?: number; h?: number; l?: number; v?: number; t?: string };
  dailyBar?: { c?: number; o?: number; h?: number; l?: number; v?: number; t?: string };
  prevDailyBar?: { c?: number; t?: string };
};

export type MarketSnapshot = AlpacaSnapshot & { symbol: string; price: number; change: number; changePercent: number; updatedAt: string; volume?: number };

export function normalizeSnapshot(symbol: string, snapshot: AlpacaSnapshot): MarketSnapshot {
  const price = Number(snapshot.latestTrade?.p || snapshot.minuteBar?.c || snapshot.dailyBar?.c || 0);
  const previous = Number(snapshot.prevDailyBar?.c || snapshot.dailyBar?.o || price);
  const change = price - previous;
  return { ...snapshot, symbol, price, change, changePercent: previous ? (change / previous) * 100 : 0, volume: Number(snapshot.minuteBar?.v || snapshot.dailyBar?.v || 0) || undefined, updatedAt: snapshot.latestTrade?.t || snapshot.minuteBar?.t || snapshot.dailyBar?.t || new Date().toISOString() };
}
