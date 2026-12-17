import "server-only";

import { cookies } from "next/headers";
import { createUserSession as persistSession, deleteUserSession, getSessionUserId } from "./user-store";

export const USER_SESSION_COOKIE = "tradebit_user_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export class AuthRequiredError extends Error {
  readonly status = 401;
  readonly code = "AUTHENTICATION_REQUIRED";

  constructor() {
    super("Authentication is required");
    this.name = "AuthRequiredError";
  }
}

function cookieOptions(maxAge = SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    maxAge,
    path: "/",
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function getAuthenticatedUserId() {
  const token = (await cookies()).get(USER_SESSION_COOKIE)?.value;
  if (!token) return undefined;
  return getSessionUserId(token);
}

export async function getRequiredUserId() {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new AuthRequiredError();
  return userId;
}

export async function getCurrentUserId() {
  return getRequiredUserId();
}

export async function startUserSession(userId: string) {
  const token = await persistSession(userId, SESSION_MAX_AGE);
  (await cookies()).set(USER_SESSION_COOKIE, token, cookieOptions());
}

export async function endUserSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_SESSION_COOKIE)?.value;
  if (token) await deleteUserSession(token);
  cookieStore.set(USER_SESSION_COOKIE, "", cookieOptions(0));
}
