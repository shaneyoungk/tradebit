import "server-only";

import { randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "@neondatabase/serverless";
import { createSessionToken, hashSessionToken } from "./auth-crypto";
import { getBuyingPower } from "./trading-risk";
import { UserAlreadyExistsError } from "./user-store-local";
import type { UserAccount, UserRecord } from "./user-store-types";

const globalForNeon = globalThis as typeof globalThis & { tradebitNeonPool?: Pool; tradebitNeonSchema?: Promise<void> };

function connectionString() {
  const value = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (!value) throw new Error("Tradebit database configuration is missing");
  return value;
}

function pool() {
  globalForNeon.tradebitNeonPool ??= new Pool({ connectionString: connectionString(), max: 3, idleTimeoutMillis: 10_000 });
  return globalForNeon.tradebitNeonPool;
}

function now() {
  return new Date().toISOString();
}

function money(value: number) {
  return value.toFixed(2);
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
    email: identity?.email || `user-${userId}@internal.tradebit`,
    password_hash: identity?.passwordHash || "",
    password_salt: identity?.passwordSalt || "",
    account: createAccount(userId, timestamp),
    positions: [],
    orders: [],
    watchlist: [],
    alerts: [],
  };
}

function decodeUser(value: unknown) {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!parsed || typeof parsed !== "object") throw new Error("Tradebit database returned an invalid user record");
  return parsed as UserRecord;
}

function isUniqueViolation(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}

async function createSchema(client: PoolClient) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS tradebit_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      state JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    )
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS tradebit_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES tradebit_users(id) ON DELETE CASCADE,
      expires_at BIGINT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL
    )
  `);
  await client.query("CREATE INDEX IF NOT EXISTS tradebit_sessions_user_idx ON tradebit_sessions (user_id, created_at DESC)");
  await client.query("CREATE INDEX IF NOT EXISTS tradebit_sessions_expiry_idx ON tradebit_sessions (expires_at)");
}

async function ensureSchema() {
  globalForNeon.tradebitNeonSchema ??= (async () => {
    const client = await pool().connect();
    try {
      await client.query("BEGIN");
      await createSchema(client);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  })();
  return globalForNeon.tradebitNeonSchema;
}

async function insertUser(client: PoolClient, user: UserRecord) {
  await client.query(
    `INSERT INTO tradebit_users (id, email, name, password_hash, password_salt, state, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::timestamptz, $7::timestamptz)
     ON CONFLICT (id) DO NOTHING`,
    [user.id, user.email, user.name, user.password_hash, user.password_salt, JSON.stringify(user), user.account.created_at],
  );
}

async function saveUser(client: PoolClient, user: UserRecord) {
  await client.query(
    `UPDATE tradebit_users
     SET email = $2, name = $3, password_hash = $4, password_salt = $5, state = $6::jsonb, updated_at = $7::timestamptz
     WHERE id = $1`,
    [user.id, user.email, user.name, user.password_hash, user.password_salt, JSON.stringify(user), now()],
  );
}

export async function getUser(userId: string) {
  await ensureSchema();
  const database = pool();
  const result = await database.query<{ state: unknown }>("SELECT state FROM tradebit_users WHERE id = $1", [userId]);
  if (!result.rows[0]) {
    const client = await database.connect();
    try {
      await client.query("BEGIN");
      const user = createUser(userId);
      await insertUser(client, user);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    return getUser(userId);
  }
  return decodeUser(result.rows[0].state);
}

export async function findUserByEmail(email: string) {
  await ensureSchema();
  const result = await pool().query<{ state: unknown }>("SELECT state FROM tradebit_users WHERE email = $1 LIMIT 1", [email]);
  return result.rows[0] ? decodeUser(result.rows[0].state) : undefined;
}

export async function createRegisteredUser(identity: { name: string; email: string; passwordHash: string; passwordSalt: string }) {
  await ensureSchema();
  const user = createUser(randomUUID(), identity);
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    await insertUser(client, user);
    const inserted = await client.query<{ id: string }>("SELECT id FROM tradebit_users WHERE email = $1 LIMIT 1", [identity.email]);
    if (inserted.rows[0]?.id !== user.id) throw new UserAlreadyExistsError();
    await client.query("COMMIT");
    return user;
  } catch (error) {
    await client.query("ROLLBACK");
    if (isUniqueViolation(error)) throw new UserAlreadyExistsError();
    throw error;
  } finally {
    client.release();
  }
}

export async function createUserSession(userId: string, maxAgeSeconds: number) {
  await ensureSchema();
  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = Date.now() + maxAgeSeconds * 1000;
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM tradebit_sessions WHERE expires_at <= $1 OR user_id = $2", [Date.now(), userId]);
    await client.query(
      `INSERT INTO tradebit_sessions (token_hash, user_id, expires_at, created_at)
       VALUES ($1, $2, $3, $4::timestamptz)
       ON CONFLICT (token_hash) DO UPDATE SET user_id = EXCLUDED.user_id, expires_at = EXCLUDED.expires_at, created_at = EXCLUDED.created_at`,
      [tokenHash, userId, expiresAt, now()],
    );
    const sessions = await client.query<{ token_hash: string }>("SELECT token_hash FROM tradebit_sessions WHERE user_id = $1 ORDER BY created_at DESC", [userId]);
    for (const session of sessions.rows.slice(8)) {
      await client.query("DELETE FROM tradebit_sessions WHERE token_hash = $1", [session.token_hash]);
    }
    await client.query("COMMIT");
    return token;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getSessionUserId(token: string) {
  await ensureSchema();
  const tokenHash = hashSessionToken(token);
  const result = await pool().query<{ user_id: string; expires_at: string }>("SELECT user_id, expires_at FROM tradebit_sessions WHERE token_hash = $1 LIMIT 1", [tokenHash]);
  const session = result.rows[0];
  if (!session || Number(session.expires_at) <= Date.now()) {
    if (session) await pool().query("DELETE FROM tradebit_sessions WHERE token_hash = $1", [tokenHash]);
    return undefined;
  }
  return session.user_id;
}

export async function deleteUserSession(token: string) {
  await ensureSchema();
  await pool().query("DELETE FROM tradebit_sessions WHERE token_hash = $1", [hashSessionToken(token)]);
}

export async function updateUser<T>(userId: string, operation: (user: UserRecord) => T | Promise<T>) {
  await ensureSchema();
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const current = await client.query<{ state: unknown }>("SELECT state FROM tradebit_users WHERE id = $1 FOR UPDATE", [userId]);
    const user = current.rows[0] ? decodeUser(current.rows[0].state) : createUser(userId);
    if (!current.rows[0]) await insertUser(client, user);
    const result = await operation(user);
    await saveUser(client, user);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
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
