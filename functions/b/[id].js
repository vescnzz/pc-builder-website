/**
 * Cloudflare Pages Function: GET /b/:id
 *
 * Looks up a shared build in Cloudflare KV (`APART_BUILDS`), computes live summary
 * telemetry via pure js/logic/* modules, injects OpenGraph / Twitter Card `<meta>` tags
 * pointing to `/api/og/:id`, and embeds the canonical payload for 0ms client hydration.
 */

import {
  isValidShortId,
  computeSharedBuildSummary,
  injectEdgeHeadAndPayload,
} from "../../js/share/edgePreview.js";
import { loadEdgeCatalog, loadEdgeIndexHtml } from "../_lib/catalog.js";
import { HTML_SECURITY_HEADERS } from "../_lib/securityHeaders.js";

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const rawId = typeof params?.id === "string" ? params.id.trim().toLowerCase() : "";
  const origin = new URL(request.url).origin;

  let indexHtml;
  try {
    indexHtml = await loadEdgeIndexHtml(request, env);
  } catch {
    return new Response("aPart City shell unavailable", {
      status: 500,
      headers: {
        ...HTML_SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!isValidShortId(rawId) || !env?.APART_BUILDS || typeof env.APART_BUILDS.get !== "function") {
    const fallbackHtml = injectEdgeHeadAndPayload(indexHtml, {
      summary: null,
      canonicalUrl: `${origin}/`,
      enableEdgeMeta: true,
    });
    return new Response(fallbackHtml, {
      status: isValidShortId(rawId) ? 200 : 404,
      headers: {
        ...HTML_SECURITY_HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  let record = null;
  try {
    record = await env.APART_BUILDS.get(`build:${rawId}`, "json");
  } catch {
    return new Response("Shared build storage unavailable", {
      status: 503,
      headers: {
        ...HTML_SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!record || typeof record.encoded !== "string") {
    const notFoundHtml = injectEdgeHeadAndPayload(indexHtml, {
      summary: null,
      canonicalUrl: `${origin}/`,
      enableEdgeMeta: true,
    });
    return new Response(notFoundHtml, {
      status: 404,
      headers: {
        ...HTML_SECURITY_HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  let db;
  try {
    db = await loadEdgeCatalog(request, env);
  } catch {
    return new Response("Catalog unavailable", {
      status: 500,
      headers: {
        ...HTML_SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const summary = computeSharedBuildSummary(record.encoded, db, {
    name: record.name || "",
    lang: "id",
  });

  const canonicalUrl = `${origin}/b/${rawId}`;
  const ogImageUrl = `${origin}/api/og/${rawId}`;

  const hydratedHtml = injectEdgeHeadAndPayload(indexHtml, {
    summary,
    canonicalUrl,
    ogImageUrl,
    shortId: rawId,
    enableEdgeMeta: true,
  });

  return new Response(hydratedHtml, {
    status: 200,
    headers: {
      ...HTML_SECURITY_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=3600",
    },
  });
}
