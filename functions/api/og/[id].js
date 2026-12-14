/**
 * Cloudflare Pages Function: GET /api/og/:id
 *
 * Generates a crisp 1200x630 OpenGraph preview card SVG (build name, total IDR,
 * CPU + GPU + RAM + Monitor, 1440p average FPS, wattage, compatibility status)
 * directly at the edge with zero external image rendering services.
 */

import {
  isValidShortId,
  computeSharedBuildSummary,
  renderOgCardSvg,
} from "../../../js/share/edgePreview.js";
import { loadEdgeCatalog } from "../../_lib/catalog.js";

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const rawId = typeof params?.id === "string" ? params.id.trim().toLowerCase() : "";
  const hostLabel = new URL(request.url).host || "apartcity.com";

  let summary = null;
  let validId = "";

  if (isValidShortId(rawId) && env?.APART_BUILDS && typeof env.APART_BUILDS.get === "function") {
    try {
      const record = await env.APART_BUILDS.get(`build:${rawId}`, "json");
      if (record && typeof record.encoded === "string") {
        const db = await loadEdgeCatalog(request, env);
        summary = computeSharedBuildSummary(record.encoded, db, {
          name: record.name || "",
          lang: "id",
        });
        validId = rawId;
      }
    } catch {
      summary = null;
    }
  }

  const svg = renderOgCardSvg(summary, {
    shortId: validId,
    hostLabel,
  });

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": validId
        ? "public, max-age=86400, s-maxage=604800, immutable"
        : "public, max-age=300",
    },
  });
}
