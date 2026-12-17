"use client";

type ErrorPayload = { error?: unknown; code?: unknown };

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

function requestPath(input: RequestInfo | URL) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.pathname;
  return input.url;
}

export function notifyUserDataChanged(resource: "watchlist" | "account" | "orders" | "alerts") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("tradebit:user-data-changed", { detail: { resource } }));
}

export async function apiJson<T>(input: RequestInfo | URL, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(input, { ...init, headers, credentials: "same-origin" });
  const payload = await response.json().catch(() => null) as (T & ErrorPayload) | null;
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined" && !requestPath(input).includes("/api/auth/")) {
      window.dispatchEvent(new CustomEvent("tradebit:auth-expired"));
    }
    const message = payload && typeof payload.error === "string" ? payload.error : `Request failed (${response.status})`;
    const code = payload && typeof payload.code === "string" ? payload.code : undefined;
    throw new ApiClientError(message, response.status, code);
  }
  return payload as T;
}
