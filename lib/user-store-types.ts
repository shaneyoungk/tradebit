export type TradeSide = "buy" | "sell";
export type OrderType = "market" | "limit";

export type UserAccount = {
  id: string;
  status: "ACTIVE";
  currency: "USD";
  account_mode: "paper";
  cash: string;
  buying_power: string;
  equity: string;
  portfolio_value: string;
  last_equity: string;
  created_at: string;
  updated_at: string;
  equity_history: Array<{ t: string; value: number }>;
};

export type UserPosition = {
  asset_id: string;
  symbol: string;
  exchange: string;
  asset_class: "us_equity";
  qty: string;
  avg_entry_price: string;
  side: "long";
  market_value: string;
  cost_basis: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  unrealized_intraday_pl: string;
  unrealized_intraday_plpc: string;
  updated_at: string;
};

export type UserOrder = {
  id: string;
  client_order_id: string;
  user_id: string;
  symbol: string;
  asset_class: "us_equity";
  exchange: string;
  qty: string;
  filled_qty: string;
  side: TradeSide;
  type: OrderType;
  time_in_force: "day";
  limit_price: string | null;
  filled_avg_price: string;
  status: "filled";
  submitted_at: string;
  filled_at: string;
};

export type UserPriceAlert = {
  id: string;
  symbol: string;
  target: number;
  direction: "above" | "below";
  createdAt: string;
  triggeredAt?: string;
};

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  password_salt: string;
  account: UserAccount;
  positions: UserPosition[];
  orders: UserOrder[];
  watchlist: string[];
  alerts: UserPriceAlert[];
};

export type SessionRecord = {
  user_id: string;
  expires_at: number;
  created_at: string;
};
