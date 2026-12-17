import { ApiRequestError, assertSameOrigin, jsonError, jsonResponse, logApiError } from "../../../../lib/http";
import { endUserSession } from "../../../../lib/user-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await endUserSession();
    return jsonResponse({ authenticated: false });
  } catch (error) {
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("auth.logout", error);
    return jsonError("We could not sign you out.", 500, "LOGOUT_FAILED");
  }
}
