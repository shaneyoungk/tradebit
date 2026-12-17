const MINOR_EPSILON = 0.005;

export function formatMoney(value: number, digits = 2) {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: true });
}

export function formatCurrency(value: number, digits = 2) {
  return Number.isFinite(value) ? "$" + formatMoney(value, digits) : "—";
}

export function formatPct(value: number, digits = 2) {
  if (!Number.isFinite(value) || Math.abs(value) < MINOR_EPSILON) return (0).toFixed(digits) + "%";
  return (value > 0 ? "+" : "−") + Math.abs(value).toFixed(digits) + "%";
}

export function formatPercent(value: number, digits = 2) {
  return formatPct(value, digits);
}

export function formatChange(value: number, digits = 2) {
  if (!Number.isFinite(value) || Math.abs(value) < MINOR_EPSILON) return formatCurrency(0, digits);
  return (value > 0 ? "+$" : "−$") + formatMoney(Math.abs(value), digits);
}

export function formatQty(value: number, digits = 6) {
  if (!Number.isFinite(value)) return "—";
  if (Math.abs(value) < MINOR_EPSILON) return "0";
  return value.toLocaleString("en-US", { maximumFractionDigits: digits, useGrouping: true });
}

export function formatCompact(value: number) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatDateTimeET(value: string | number | Date, includeDate = false) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const time = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }).format(date);
  if (!includeDate) return time + " ET";
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" }).format(date);
  return day + ", " + time + " ET";
}

export function formatDateET(value: string | number | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" }).format(date);
}
