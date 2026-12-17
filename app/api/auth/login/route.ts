import { verifyPassword } from "../../../../lib/auth-crypto";
import { normalizeEmail, validateEmail } from "../../../../lib/auth-validation";
import { ApiRequestError, assertSameOrigin, checkRateLimit, jsonError, jsonResponse, logApiError, readJson } from "../../../../lib/http";
import { startUserSession } from "../../../../lib/user-session";
import { findUserByEmail } from "../../../../lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function requestKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJson<unknown>(request, 8 * 1024);
    if (!body || typeof body !== "object") return jsonError("Enter your email and password.", 400, "INVALID_LOGIN");
    const values = body as Record<string, unknown>;
    const email = normalizeEmail(values.email);
    const password = typeof values.password === "string" ? values.password : "";
    if (!validateEmail(email) || !password) return jsonError("Enter a valid email and password.", 400, "INVALID_LOGIN");

    const limit = checkRateLimit(`auth:login:${requestKey(request)}:${email}`, 8, 15 * 60_000);
    if (!limit.allowed) return jsonError("Too many sign-in attempts. Try again later.", 429, "RATE_LIMITED", { "Retry-After": String(limit.retryAfter) });

    const user = await findUserByEmail(email);
    const passwordMatches = await verifyPassword(password, user?.password_hash || "", user?.password_salt || "");
    if (!user || !passwordMatches) return jsonError("Email or password is incorrect.", 401, "INVALID_CREDENTIALS");

    await startUserSession(user.id);
    return jsonResponse({ authenticated: true, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("auth.login", error);
    return jsonError("We could not sign you in. Try again.", 500, "LOGIN_FAILED");
  }
}
