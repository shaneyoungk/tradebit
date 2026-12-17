import { getAuthenticatedUserId } from "../../../../lib/user-session";
import { getUser } from "../../../../lib/user-store";
import { jsonResponse, logApiError } from "../../../../lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return jsonResponse({ authenticated: false, user: null });
    const user = await getUser(userId);
    return jsonResponse({ authenticated: true, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    logApiError("auth.session", error);
    return jsonResponse({ authenticated: false, user: null });
  }
}
