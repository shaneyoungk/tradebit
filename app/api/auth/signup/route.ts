import { hashPassword } from "../../../../lib/auth-crypto";
import { normalizeEmail, normalizeName, validateEmail, validateName, validatePassword } from "../../../../lib/auth-validation";
import { assertSameOrigin, checkRateLimit, jsonError, jsonResponse, logApiError, readJson, ApiRequestError } from "../../../../lib/http";
import { startUserSession } from "../../../../lib/user-session";
import { createRegisteredUser, UserAlreadyExistsError } from "../../../../lib/user-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function requestKey(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const limit = checkRateLimit(`auth:signup:${requestKey(request)}`, 5, 15 * 60_000);
    if (!limit.allowed) return jsonError("Too many sign-up attempts. Try again later.", 429, "RATE_LIMITED", { "Retry-After": String(limit.retryAfter) });

    const body = await readJson<unknown>(request, 8 * 1024);
    if (!body || typeof body !== "object") return jsonError("Enter your account details.", 400, "INVALID_SIGNUP");
    const values = body as Record<string, unknown>;
    const name = normalizeName(values.name);
    const email = normalizeEmail(values.email);
    const password = values.password;
    if (!validateName(name)) return jsonError("Use a name between 2 and 80 characters.", 400, "INVALID_NAME");
    if (!validateEmail(email)) return jsonError("Enter a valid email address.", 400, "INVALID_EMAIL");
    if (!validatePassword(password)) return jsonError("Use a password between 12 and 128 characters.", 400, "INVALID_PASSWORD");

    const credentials = await hashPassword(password as string);
    const user = await createRegisteredUser({ name, email, passwordHash: credentials.hash, passwordSalt: credentials.salt });
    await startUserSession(user.id);
    return jsonResponse({ authenticated: true, user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    if (error instanceof UserAlreadyExistsError) return jsonError("We could not create an account with those details.", 409, "ACCOUNT_UNAVAILABLE");
    logApiError("auth.signup", error);
    return jsonError("We could not create your account. Try again.", 500, "SIGNUP_FAILED");
  }
}
