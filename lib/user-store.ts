import "server-only";

import * as localStore from "./user-store-local";
import * as neonStore from "./neon-user-store";
export type { SessionRecord, UserAccount, UserOrder, UserPosition, UserPriceAlert, UserRecord, TradeSide, OrderType } from "./user-store-types";
export { UserAlreadyExistsError } from "./user-store-local";
import type { UserRecord } from "./user-store-types";

function isNeonConfigured() {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL);
}

export function getUser(userId: string) {
  return isNeonConfigured() ? neonStore.getUser(userId) : localStore.getUser(userId);
}

export function findUserByEmail(email: string) {
  return isNeonConfigured() ? neonStore.findUserByEmail(email) : localStore.findUserByEmail(email);
}

export function createRegisteredUser(identity: { name: string; email: string; passwordHash: string; passwordSalt: string }) {
  return isNeonConfigured() ? neonStore.createRegisteredUser(identity) : localStore.createRegisteredUser(identity);
}

export function createUserSession(userId: string, maxAgeSeconds: number) {
  return isNeonConfigured() ? neonStore.createUserSession(userId, maxAgeSeconds) : localStore.createUserSession(userId, maxAgeSeconds);
}

export function getSessionUserId(token: string) {
  return isNeonConfigured() ? neonStore.getSessionUserId(token) : localStore.getSessionUserId(token);
}

export function deleteUserSession(token: string) {
  return isNeonConfigured() ? neonStore.deleteUserSession(token) : localStore.deleteUserSession(token);
}

export function updateUser<T>(userId: string, operation: (user: UserRecord) => T | Promise<T>) {
  return isNeonConfigured() ? neonStore.updateUser(userId, operation) : localStore.updateUser(userId, operation);
}

export function recalculateAccount(user: UserRecord) {
  return isNeonConfigured() ? neonStore.recalculateAccount(user) : localStore.recalculateAccount(user);
}

export function roundMoney(value: number) {
  return isNeonConfigured() ? neonStore.roundMoney(value) : localStore.roundMoney(value);
}

export function roundQuantity(value: number) {
  return isNeonConfigured() ? neonStore.roundQuantity(value) : localStore.roundQuantity(value);
}

export function timestamp() {
  return isNeonConfigured() ? neonStore.timestamp() : localStore.timestamp();
}
