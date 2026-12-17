export const TRADING_GUARDS = {
  maxOrderQuantity: 1000,
  maxOrderNotional: 25000,
  buyingPowerReserve: 0.05,
  maxLimitDeviation: 0.1,
} as const;

export function formatRiskLimit(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export function getBuyingPower(cash: number, reserve: number = TRADING_GUARDS.buyingPowerReserve) {
  if (!Number.isFinite(cash) || cash <= 0) return 0;
  return Math.max(0, cash * (1 - Math.min(.5, Math.max(0, reserve))));
}
