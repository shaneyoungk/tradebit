import { TRADING_GUARDS } from "./trading-risk";

export function getBuyingPower(cash: number, reserve: number = TRADING_GUARDS.buyingPowerReserve) {
  if (!Number.isFinite(cash) || cash <= 0) return 0;
  return Math.max(0, cash * (1 - Math.min(.5, Math.max(0, reserve))));
}

export function getDayChange(equity: number, previousEquity: number) {
  if (!Number.isFinite(equity) || !Number.isFinite(previousEquity)) return 0;
  return equity - previousEquity;
}

export function getDayChangePct(equity: number, previousEquity: number) {
  if (!Number.isFinite(equity) || !Number.isFinite(previousEquity) || previousEquity === 0) return 0;
  return (getDayChange(equity, previousEquity) / previousEquity) * 100;
}

export function getPositionWeight(marketValue: number, portfolioValue: number) {
  if (!Number.isFinite(marketValue) || !Number.isFinite(portfolioValue) || portfolioValue <= 0) return 0;
  return (marketValue / portfolioValue) * 100;
}

export function getPositionPnl(last: number, average: number, quantity: number) {
  if (![last, average, quantity].every(Number.isFinite)) return 0;
  return (last - average) * quantity;
}

export function isOpenOrder(status: string) {
  return new Set(["new", "accepted", "pending_new", "partially_filled"]).has(status);
}
