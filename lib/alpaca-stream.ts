import "server-only";

import { EventEmitter } from "node:events";
import WebSocket from "ws";
import { getAlpacaConfig } from "./alpaca";

type StreamMessage = { T?: string; S?: string; msg?: string; p?: number; ap?: number; bp?: number; t?: string; c?: number; o?: number; h?: number; l?: number; v?: number };

const emitter = new EventEmitter();
let socket: WebSocket | null = null;
let connecting = false;
const subscribers = new Map<string, number>();
let lastError = "";
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

function subscribedSymbols() {
  return Array.from(subscribers.keys());
}

function scheduleReconnect() {
  if (!subscribedSymbols().length || reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, 3000);
}

function closeWhenIdle() {
  if (subscribedSymbols().length) return;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket) {
    socket.removeAllListeners();
    socket.close();
    socket = null;
  }
  connecting = false;
}

function connect() {
  if (socket || connecting || !subscribedSymbols().length) return;
  const config = getAlpacaConfig();
  if (!config.key || !config.secret) { lastError = "Alpaca credentials are not configured"; return; }
  connecting = true;
  socket = new WebSocket(`wss://stream.data.alpaca.markets/v2/${config.feed}`);
  socket.on("open", () => {
    connecting = false;
    lastError = "";
    socket?.send(JSON.stringify({ action: "auth", key: config.key, secret: config.secret }));
  });
  socket.on("message", raw => {
    try {
      const messages = JSON.parse(raw.toString()) as StreamMessage[];
      for (const message of messages) {
        if (message.T === "success" && message.msg === "authenticated") {
          const symbols = subscribedSymbols();
          if (symbols.length) socket?.send(JSON.stringify({ action: "subscribe", trades: symbols, quotes: symbols }));
        }
        if ((message.T === "t" || message.T === "q") && message.S) {
          const price = Number(message.p || message.ap || message.bp || 0);
          if (Number.isFinite(price) && price > 0) emitter.emit("market", { symbol: message.S, price, updatedAt: message.t || new Date().toISOString() });
        }
      }
    } catch (error) {
      lastError = "Market feed returned an invalid message";
      console.error("[tradebit:alpaca-stream] invalid provider message", error);
    }
  });
  socket.on("error", error => { lastError = "Market feed connection failed"; console.error("[tradebit:alpaca-stream] provider connection", error.message); });
  socket.on("close", () => {
    socket = null;
    connecting = false;
    scheduleReconnect();
  });
}

export function subscribeToMarket(symbols: string[]) {
  const requested = Array.from(new Set(symbols.filter(Boolean)));
  const added = requested.filter(symbol => !subscribers.has(symbol));
  for (const symbol of requested) subscribers.set(symbol, (subscribers.get(symbol) || 0) + 1);
  connect();
  if (added.length && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ action: "subscribe", trades: added, quotes: added }));

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const removed: string[] = [];
    for (const symbol of requested) {
      const count = (subscribers.get(symbol) || 0) - 1;
      if (count > 0) subscribers.set(symbol, count);
      else {
        subscribers.delete(symbol);
        removed.push(symbol);
      }
    }
    if (removed.length && socket?.readyState === WebSocket.OPEN) {
      const remaining = subscribedSymbols();
      socket.send(JSON.stringify({ action: "unsubscribe", trades: removed, quotes: removed }));
      if (!remaining.length) closeWhenIdle();
    } else {
      closeWhenIdle();
    }
  };
}

export function getStreamStatus() { return { connected: socket?.readyState === WebSocket.OPEN, error: lastError ? "Market feed unavailable" : undefined }; }
export function onMarketUpdate(listener: (value: { symbol: string; price: number; updatedAt: string }) => void) { emitter.on("market", listener); return () => emitter.off("market", listener); }
