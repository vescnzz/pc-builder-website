/**
 * Cloudflare Pages Function: POST /api/share & GET /api/share?id=<shortId>
 *
 * Validates build payloads using pure js/share/buildCodec.js + live catalog,
 * enforces same-origin & streaming body byte bounds, deduplicates KV writes
 * in `APART_BUILDS`, and returns a short share link (`https://<origin>/b/<shortId>`).
 */

import {
  isValidShortId,
  normalizeBuildName,
  deriveShortIdFromEncoded,
  computeSharedBuildSummary,
} from "../../js/share/edgePreview.js";
import { loadEdgeCatalog } from "../_lib/catalog.js";
import { API_JSON_SECURITY_HEADERS } from "../_lib/securityHeaders.js";

const MAX_BODY_BYTES = 4096;
const SHARE_TTL_SECONDS = 60 * 60 * 24 * 365; // 365 days
const ALLOWED_FETCH_SITES = new Set(["same-origin", "same-site", "none"]);

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...API_JSON_SECURITY_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

/**
 * Rejects cross-origin browser requests and HTML-form CSRF MIME types.
 */
function checkSameOriginPost(request, requestUrl) {
  const originHeader = (request.headers.get("Origin") || "").trim();
  if (originHeader && originHeader.toLowerCase() !== requestUrl.origin.toLowerCase()) {
    return { ok: false, status: 403, error: "cross-origin-forbidden" };
  }

  const fetchSite = (request.headers.get("Sec-Fetch-Site") || "").trim().toLowerCase();
  if (fetchSite && !ALLOWED_FETCH_SITES.has(fetchSite)) {
    return { ok: false, status: 403, error: "cross-origin-forbidden" };
  }

  const contentType = (request.headers.get("Content-Type") || "").trim().toLowerCase();
  if (
    contentType.startsWith("application/x-www-form-urlencoded") ||
    contentType.startsWith("multipart/form-data")
  ) {
    return { ok: false, status: 415, error: "unsupported-media-type" };
  }

  return { ok: true };
}

/**
 * Streams a Request body while enforcing a hard byte ceiling so oversized
 * payloads cannot exhaust Worker isolate memory before validation.
 */
async function readBodyWithByteLimit(request, maxBytes) {
  const declaredLen = request.headers.get("Content-Length");
  if (declaredLen !== null) {
    const parsedLen = Number.parseInt(declaredLen, 10);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      return { ok: false, status: 413, error: "payload-too-large" };
    }
  }

  if (request.body && typeof request.body.getReader === "function") {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let totalBytes = 0;
    let text = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
        totalBytes += chunk.byteLength;
        if (totalBytes > maxBytes) {
          try {
            await reader.cancel();
          } catch {
            // Ignore stream cancellation error
          }
          return { ok: false, status: 413, error: "payload-too-large" };
        }
        text += decoder.decode(chunk, { stream: true });
      }
      text += decoder.decode();
      return { ok: true, text };
    } catch {
      return { ok: false, status: 400, error: "invalid-body" };
    }
  }

  try {
    const text = await request.text();
    const byteLength =
      typeof TextEncoder === "function" ? new TextEncoder().encode(text).byteLength : text.length;
    if (byteLength > maxBytes) {
      return { ok: false, status: 413, error: "payload-too-large" };
    }
    return { ok: true, text };
  } catch {
    return { ok: false, status: 400, error: "invalid-body" };
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!env || !env.APART_BUILDS || typeof env.APART_BUILDS.put !== "function") {
    return jsonResponse({ ok: false, error: "kv-not-configured" }, 503);
  }

  const requestUrl = new URL(request.url);
  const originCheck = checkSameOriginPost(request, requestUrl);
  if (!originCheck.ok) {
    return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status);
  }

  // Optional Cloudflare Rate Limiting binding (`SHARE_RATE_LIMITER`) when configured
  if (env.SHARE_RATE_LIMITER && typeof env.SHARE_RATE_LIMITER.limit === "function") {
    const clientIp = (request.headers.get("CF-Connecting-IP") || "anonymous").slice(0, 64);
    try {
      const rateRes = await env.SHARE_RATE_LIMITER.limit({ key: `share:${clientIp}` });
      if (rateRes && rateRes.success === false) {
        return jsonResponse({ ok: false, error: "rate-limited" }, 429, { "Retry-After": "60" });
      }
    } catch {
      // Fail open only on telemetry binding outage; deterministic KV dedupe still applies
    }
  }

  const bodyRead = await readBodyWithByteLimit(request, MAX_BODY_BYTES);
  if (!bodyRead.ok) {
    return jsonResponse({ ok: false, error: bodyRead.error }, bodyRead.status);
  }

  const rawText = bodyRead.text;
  if (!rawText) {
    return jsonResponse({ ok: false, error: "invalid-body" }, 400);
  }

  let body = null;
  try {
    body = JSON.parse(rawText);
  } catch {
    return jsonResponse({ ok: false, error: "invalid-json" }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: "invalid-json" }, 400);
  }

  const rawBuildInput =
    typeof body.encoded === "string" && body.encoded.trim().length > 0
      ? body.encoded.trim()
      : body.build && typeof body.build === "object" && !Array.isArray(body.build)
        ? body.build
        : null;

  if (!rawBuildInput) {
    return jsonResponse({ ok: false, error: "empty-build" }, 400);
  }

  let db;
  try {
    db = await loadEdgeCatalog(request, env);
  } catch {
    return jsonResponse({ ok: false, error: "catalog-unavailable" }, 500);
  }

  const cleanName = normalizeBuildName(body.name);
  const summary = computeSharedBuildSummary(rawBuildInput, db, { name: cleanName });

  if (!summary.valid) {
    return jsonResponse({ ok: false, error: "no-valid-components" }, 400);
  }

  const id = await deriveShortIdFromEncoded(summary.encoded, cleanName);
  const kvKey = `build:${id}`;
  const record = {
    id,
    encoded: summary.encoded,
    name: cleanName || null,
    createdAt: new Date().toISOString(),
  };

  try {
    // Deduplicate identical builds via KV read before write to protect daily write quota
    let alreadyStored = false;
    if (typeof env.APART_BUILDS.get === "function") {
      const existing = await env.APART_BUILDS.get(kvKey, "json");
      if (
        existing &&
        existing.encoded === record.encoded &&
        normalizeBuildName(existing.name) === cleanName
      ) {
        alreadyStored = true;
      }
    }

    if (!alreadyStored) {
      await env.APART_BUILDS.put(kvKey, JSON.stringify(record), {
        expirationTtl: SHARE_TTL_SECONDS,
      });
    }
  } catch {
    return jsonResponse({ ok: false, error: "storage-unavailable" }, 503);
  }

  const origin = requestUrl.origin;
  return jsonResponse({
    ok: true,
    id,
    url: `${origin}/b/${id}`,
    ogImage: `${origin}/api/og/${id}`,
    encoded: summary.encoded,
    name: record.name,
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim().toLowerCase();

  if (!isValidShortId(id)) {
    return jsonResponse({ ok: false, error: "invalid-id" }, 400);
  }

  if (!env || !env.APART_BUILDS || typeof env.APART_BUILDS.get !== "function") {
    return jsonResponse({ ok: false, error: "kv-not-configured" }, 503);
  }

  let record = null;
  try {
    record = await env.APART_BUILDS.get(`build:${id}`, "json");
  } catch {
    return jsonResponse({ ok: false, error: "storage-unavailable" }, 503);
  }

  if (!record || typeof record.encoded !== "string") {
    return jsonResponse({ ok: false, error: "not-found" }, 404);
  }

  return jsonResponse(
    {
      ok: true,
      id,
      encoded: record.encoded,
      name: normalizeBuildName(record.name) || null,
    },
    200,
    { "Cache-Control": "public, max-age=300, s-maxage=3600" }
  );
}
