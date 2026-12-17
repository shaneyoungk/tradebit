import "server-only";

const DEFAULT_BODY_LIMIT = 16 * 1024;

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

function responseInit(init: ResponseInit = {}): ResponseInit {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return { ...init, headers };
}

export function jsonResponse<T>(payload: T, init: ResponseInit = {}) {
  return Response.json(payload, responseInit(init));
}

export function jsonError(message: string, status: number, code: string, headers?: HeadersInit) {
  return jsonResponse({ error: message, code }, { status, headers });
}

export async function readJson<T>(request: Request, maxBytes = DEFAULT_BODY_LIMIT) {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new ApiRequestError("A JSON request body is required", 415, "UNSUPPORTED_MEDIA_TYPE");
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new ApiRequestError("Request body is too large", 413, "PAYLOAD_TOO_LARGE");
  }

  const reader = request.body?.getReader();
  if (!reader) throw new ApiRequestError("Request body is required", 400, "EMPTY_BODY");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new ApiRequestError("Request body is too large", 413, "PAYLOAD_TOO_LARGE");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof ApiRequestError) throw error;
    throw new ApiRequestError("Request body could not be read", 400, "INVALID_BODY");
  } finally {
    reader.releaseLock();
  }

  if (!totalBytes) {
    throw new ApiRequestError("Request body is required", 400, "EMPTY_BODY");
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const body = new TextDecoder().decode(bytes);
  try {
    return JSON.parse(body) as T;
  } catch {
    throw new ApiRequestError("Request body must be valid JSON", 400, "INVALID_JSON");
  }
}

function expectedOrigin(request: Request) {
  const requestUrl = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host");
  const protocol = forwardedProto || requestUrl.protocol.replace(":", "");
  return host ? `${protocol}://${host}` : requestUrl.origin;
}

/**
 * SameSite cookies provide the primary CSRF protection. This second check
 * rejects browser requests that explicitly identify a different origin while
 * still allowing trusted server-to-server calls without an Origin header.
 */
export function assertSameOrigin(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    throw new ApiRequestError("Cross-origin requests are not allowed", 403, "CROSS_ORIGIN_REQUEST");
  }

  const expected = expectedOrigin(request);
  const origin = request.headers.get("origin");
  if (origin && origin !== expected) {
    throw new ApiRequestError("Cross-origin requests are not allowed", 403, "CROSS_ORIGIN_REQUEST");
  }

  const referer = request.headers.get("referer");
  if (!origin && referer) {
    try {
      if (new URL(referer).origin !== expected) {
        throw new ApiRequestError("Cross-origin requests are not allowed", 403, "CROSS_ORIGIN_REQUEST");
      }
    } catch (error) {
      if (error instanceof ApiRequestError) throw error;
      throw new ApiRequestError("Invalid request origin", 403, "CROSS_ORIGIN_REQUEST");
    }
  }
}

type RateLimitBucket = { count: number; resetAt: number };
const rateLimitBuckets = new Map<string, RateLimitBucket>();

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  rateLimitBuckets.forEach((bucket, bucketKey) => {
    if (bucket.resetAt <= now) rateLimitBuckets.delete(bucketKey);
  });

  const current = rateLimitBuckets.get(key);
  if (!current || current.resetAt <= now) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  current.count += 1;
  return {
    allowed: current.count <= limit,
    retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

export function logApiError(scope: string, error: unknown) {
  const detail = error instanceof Error ? error.message : "Unknown error";
  console.error(`[tradebit:${scope}] ${detail}`);
}
