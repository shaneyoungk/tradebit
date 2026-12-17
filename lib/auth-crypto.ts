import "server-only";

import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16_384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 } as const;
const DUMMY_SALT = "tradebit-login-salt";
const DUMMY_HASH = Buffer.alloc(KEY_LENGTH).toString("base64url");

function deriveKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, KEY_LENGTH, SCRYPT_OPTIONS, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey as Buffer);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const derivedKey = await deriveKey(password, salt);
  return { salt, hash: derivedKey.toString("base64url") };
}

export async function verifyPassword(password: string, storedHash: string, storedSalt: string) {
  const salt = storedSalt || DUMMY_SALT;
  const expected = Buffer.from(storedHash || DUMMY_HASH, "base64url");
  const derivedKey = await deriveKey(password, salt);
  return expected.length === derivedKey.length && timingSafeEqual(expected, derivedKey);
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
