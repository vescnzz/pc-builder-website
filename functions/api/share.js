/**
 * Cloudflare Pages Function: POST /api/share & GET /api/share?id=<shortId>
 *
 * Validates build payloads using pure js/share/buildCodec.js + live catalog,
 * stores canonical build records in Cloudflare KV (`APART_BUILDS`), and returns
 * a short share link (`https://<origin>/b/<shortId>`).
 */

import {
  isValidShortId,
  normalizeBuildName,
  deriveShortIdFromEncoded,
  computeSharedBuildSummary,
} from "../../js/share/edgePreview.js";
import { loadEdgeCatalog } from "../_lib/catalog.js";

const MAX_BODY_BYTES = 4096;
const SHARE_TTL_SECONDS = 60 * 60 * 24 * 365; // 365 days

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!env || !env.APART_BUILDS || typeof env.APART_BUILDS.put !== "function") {
    return jsonResponse(
      { ok: false, error: "kv-not-configured" },
      503
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: "invalid-body" }, 400);
  }

  if (!rawText || rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: "payload-too-large" }, 413);
  }

  let body = null;
  try {
    body = JSON.parse(rawText);
  } catch {
    return jsonResponse({ ok: false, error: "invalid-json" }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonResponse({ ok: false, error: "invalid-json" }, 400);
  }

  const rawBuildInput =
    typeof body.encoded === "string" && body.encoded.trim().length > 0
      ? body.encoded.trim()
      : body.build && typeof body.build === "object"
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

  await env.APART_BUILDS.put(kvKey, JSON.stringify(record), {
    expirationTtl: SHARE_TTL_SECONDS,
  });

  const origin = new URL(request.url).origin;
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

  const record = await env.APART_BUILDS.get(`build:${id}`, "json");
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
