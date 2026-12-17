import { AuthRequiredError, getCurrentUserId } from "../../../../lib/user-session";
import { getUser } from "../../../../lib/user-store";
import { ApiRequestError, jsonError, jsonResponse, logApiError } from "../../../../lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const user = await getUser(userId);
    return jsonResponse({ account: user.account, source: "tradebit-backend" });
  }
  catch (error) {
    if (error instanceof AuthRequiredError) return jsonError(error.message, error.status, error.code);
    if (error instanceof ApiRequestError) return jsonError(error.message, error.status, error.code);
    logApiError("trading.account", error);
    return jsonError("Account unavailable", 502, "ACCOUNT_UNAVAILABLE");
  }
}
