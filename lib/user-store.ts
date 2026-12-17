import "server-only";

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createSessionToken, hashSessionToken } from "./auth-crypto";
import path from "node:path";
import { getBuyingPower } from "./trading-risk";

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

type UserStoreFile = {
  users: Record<string, UserRecord>;
  sessions: Record<string, SessionRecord>;
};

export class UserAlreadyExistsError extends Error {
  constructor() {
    super("An account already exists for this email");
    this.name = "UserAlreadyExistsError";
  }
}

const dataDirectory = path.join(process.cwd(), ".data");
const storeFile = path.join(dataDirectory, "tradebit-users.json");
let storeQueue: Promise<void> = Promise.resolve();

function money(value: number) {
  return value.toFixed(2);
}

function now() {
  return new Date().toISOString();
}

function createAccount(userId: string, timestamp: string): UserAccount {
  return {
    id: `tradebit-${userId.slice(0, 8)}`,
    status: "ACTIVE",
    currency: "USD",
    account_mode: "paper",
    cash: "100000.00",
    buying_power: "95000.00",
    equity: "100000.00",
    portfolio_value: "100000.00",
    last_equity: "100000.00",
    created_at: timestamp,
    updated_at: timestamp,
    equity_history: [{ t: timestamp, value: 100000 }],
  };
}

function createUser(userId: string, identity?: { name: string; email: string; passwordHash: string; passwordSalt: string }): UserRecord {
  const timestamp = now();
  return {
    id: userId,
    name: identity?.name || "Tradebit user",
    email: identity?.email || "",
    password_hash: identity?.passwordHash || "",
    password_salt: identity?.passwordSalt || "",
    account: createAccount(userId, timestamp),
    positions: [],
    orders: [],
    watchlist: [],
    alerts: [],
  };
}

function ensureUser(store: UserStoreFile, userId: string) {
  store.users[userId] ??= createUser(userId);
  return store.users[userId];
}

async function readStore(): Promise<UserStoreFile> {
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });

  try {
    const contents = await readFile(storeFile, "utf8");
    const parsed = JSON.parse(contents) as Partial<UserStoreFile>;
    if (parsed && parsed.users && typeof parsed.users === "object") {
      return {
        users: parsed.users as Record<string, UserRecord>,
        sessions: parsed.sessions && typeof parsed.sessions === "object" ? parsed.sessions as Record<string, SessionRecord> : {},
      };
    }
    throw new Error("Tradebit user store has an invalid shape");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return { users: {}, sessions: {} };
    throw new Error("Tradebit user store could not be read");
  }
}

async function writeStore(store: UserStoreFile) {
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  const temporaryFile = `${storeFile}.${process.pid}.tmp`;
  await writeFile(temporaryFile, JSON.stringify(store, null, 2), { encoding: "utf8", mode: 0o600 });
  await rename(temporaryFile, storeFile);
}

async function withStore<T>(operation: (store: UserStoreFile) => Promise<T> | T) {
  const task = storeQueue.then(async () => {
    const store = await readStore();
    const result = await operation(store);
    await writeStore(store);
    return result;
  });

  storeQueue = task.then(() => undefined, () => undefined);
  return task;
}

export async function getUser(userId: string) {
  return withStore(store => ensureUser(store, userId));
}

export async function findUserByEmail(email: string) {
  return withStore(store => Object.values(store.users).find(user => user.email === email));
}

export async function createRegisteredUser(identity: { name: string; email: string; passwordHash: string; passwordSalt: string }) {
  return withStore(store => {
    if (Object.values(store.users).some(user => user.email === identity.email)) throw new UserAlreadyExistsError();
    const userId = randomUUID();
    const user = createUser(userId, identity);
    store.users[userId] = user;
    return user;
  });
}

export async function createUserSession(userId: string, maxAgeSeconds: number) {
  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = Date.now() + maxAgeSeconds * 1000;
  await withStore(store => {
    const sessions = store.sessions || (store.sessions = {});
    for (const [hash, session] of Object.entries(sessions)) {
      if (session.expires_at <= Date.now() || session.user_id === userId) delete sessions[hash];
    }
    sessions[tokenHash] = { user_id: userId, expires_at: expiresAt, created_at: now() };
    const userSessions = Object.entries(sessions).filter(([, session]) => session.user_id === userId).sort((a, b) => b[1].created_at.localeCompare(a[1].created_at));
    for (const [hash] of userSessions.slice(8)) delete sessions[hash];
  });
  return token;
}

export async function getSessionUserId(token: string) {
  return withStore(store => {
    const tokenHash = hashSessionToken(token);
    const session = store.sessions?.[tokenHash];
    if (!session || session.expires_at <= Date.now() || !store.users[session.user_id]) {
      if (session) delete store.sessions[tokenHash];
      return undefined;
    }
    return session.user_id;
  });
}

export async function deleteUserSession(token: string) {
  await withStore(store => { delete store.sessions?.[hashSessionToken(token)]; });
}

export async function updateUser<T>(userId: string, operation: (user: UserRecord) => T | Promise<T>) {
  return withStore(async store => operation(ensureUser(store, userId)));
}

export function recalculateAccount(user: UserRecord) {
  const cash = Number(user.account.cash);
  const positionsValue = user.positions.reduce((total, position) => total + Number(position.market_value || position.cost_basis || 0), 0);
  const equity = cash + positionsValue;
  const timestamp = now();

  user.account.equity = money(equity);
  user.account.portfolio_value = money(equity);
  user.account.buying_power = money(getBuyingPower(cash));
  user.account.updated_at = timestamp;
  const history = Array.isArray(user.account.equity_history) ? user.account.equity_history : [];
  history.push({ t: timestamp, value: equity });
  user.account.equity_history = history.slice(-120);
}

export function roundMoney(value: number) {
  return money(value);
}

export function roundQuantity(value: number) {
  return value.toFixed(6).replace(/0+$/, "").replace(/\.$/, "") || "0";
}

export function timestamp() {
  return now();
}
