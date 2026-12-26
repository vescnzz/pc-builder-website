/**
 * Cloudflare Pages SPA Route Passthrough (aPart City v5.0).
 *
 * Serves index.html with Cloudflare Edge meta markers (`apart-routing=history`
 * and `apart-edge-share=enabled`) for `/` and clean SPA routes (`/builder`,
 * `/monitors`, `/fps`, `/compare`), while passing static assets straight through.
 */

import { injectEdgeHeadAndPayload } from "../js/share/edgePreview.js";
import { loadEdgeIndexHtml } from "./_lib/catalog.js";
import { HTML_SECURITY_HEADERS } from "./_lib/securityHeaders.js";

const SPA_ROUTES = new Set(["/", "/builder", "/monitors", "/monitor", "/fps", "/compare"]);

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const normalized = url.pathname.replace(/\/+$/, "") || "/";

  if (!SPA_ROUTES.has(normalized.toLowerCase())) {
    return context.next();
  }

  try {
    const indexHtml = await loadEdgeIndexHtml(request, env);
    const hasKv = Boolean(env && env.APART_BUILDS && typeof env.APART_BUILDS.put === "function");
    const enhanced = injectEdgeHeadAndPayload(indexHtml, {
      summary: null,
      canonicalUrl: `${url.origin}${normalized}`,
      enableHistoryRouting: true,
      enableEdgeShare: hasKv,
    });
    return new Response(enhanced, {
      status: 200,
      headers: {
        ...HTML_SECURITY_HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch {
    return context.next();
  }
}
