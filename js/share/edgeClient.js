/**
 * Client-Side Edge Short-Link Helper with Zero-Error Static Fallback (aPart City v5.0).
 *
 * - Activates POST /api/share ONLY when the host explicitly advertises Cloudflare Edge
 *   support via `<meta name="apart-edge-share" content="enabled">` (injected automatically
 *   by Cloudflare Pages Functions).
 * - On GitHub Pages, local static servers, or offline environments, skips network calls
 *   completely (zero 404 console errors) and falls back directly to `#build=...`.
 */

import { encodeBuild } from "./buildCodec.js";
import { isValidShortId, normalizeBuildName } from "./edgePreview.js";

export const EDGE_SHARE_ENDPOINT = "/api/share";

/**
 * Extracts a validated short build ID from a `/b/<id>` pathname, or null otherwise.
 * @param {string} pathname
 * @returns {string | null}
 */
export function parseShortBuildIdFromPathname(pathname) {
  if (typeof pathname !== "string" || pathname.length === 0) return null;
  const normalized = pathname.replace(/\/+$/, "");
  const match = normalized.match(/^\/b\/([a-z0-9]{6,12})$/i);
  if (!match) return null;
  const id = match[1].toLowerCase();
  return isValidShortId(id) ? id : null;
}

/**
 * Detects whether the current host supports Cloudflare Edge short-link endpoints.
 * Requires the server-injected `<meta name="apart-edge-share" content="enabled">` tag
 * and an active online HTTP/HTTPS origin so static hosts never incur 404 fetches.
 *
 * @param {Document | null} [doc]
 * @param {Location | null} [loc]
 * @param {Navigator | null} [nav]
 * @returns {boolean}
 */
export function isEdgeShareEnabled(
  doc = typeof document !== "undefined" ? document : null,
  loc = typeof window !== "undefined" ? window.location : null,
  nav = typeof navigator !== "undefined" ? navigator : null
) {
  if (!doc || typeof doc.querySelector !== "function") return false;
  const meta = doc.querySelector('meta[name="apart-edge-share"]');
  if (!meta || meta.getAttribute("content") !== "enabled") return false;
  if (loc && typeof loc.protocol === "string" && !/^https?:$/i.test(loc.protocol)) {
    return false;
  }
  if (nav && nav.onLine === false) return false;
  return true;
}

/**
 * Reads the server-injected `<script id="apart-shared-build" type="application/json">`
 * payload written by `functions/b/[id].js` for 0ms instant boot hydration.
 *
 * @param {Document | null} [doc]
 * @returns {{ id: string | null, encoded: string, name: string | null } | null}
 */
export function readInjectedSharedBuild(
  doc = typeof document !== "undefined" ? document : null
) {
  if (!doc || typeof doc.getElementById !== "function") return null;
  const el = doc.getElementById("apart-shared-build");
  if (!el || typeof el.textContent !== "string") return null;
  try {
    const parsed = JSON.parse(el.textContent);
    if (!parsed || typeof parsed !== "object" || typeof parsed.encoded !== "string") {
      return null;
    }
    const encoded = parsed.encoded.trim();
    if (!encoded) return null;
    const id = isValidShortId(parsed.id) ? parsed.id : null;
    const name = normalizeBuildName(parsed.name) || null;
    return { id, encoded, name };
  } catch {
    return null;
  }
}

/**
 * Requests a short `/b/:id` URL from `POST /api/share` with a bounded timeout.
 * Never throws; returns `{ ok: false }` on any network, timeout, or non-200 error
 * so callers fall back seamlessly to `#build=...`.
 *
 * @param {{
 *   build: object,
 *   name?: string | null,
 *   endpoint?: string,
 *   fetchImpl?: typeof fetch,
 *   timeoutMs?: number
 * }} params
 * @returns {Promise<{ ok: boolean, id?: string, url?: string, reason?: string }>}
 */
export async function requestShortShareUrl({
  build,
  name = null,
  endpoint = EDGE_SHARE_ENDPOINT,
  fetchImpl = typeof fetch === "function" ? fetch : null,
  timeoutMs = 2500,
} = {}) {
  const encoded = encodeBuild(build);
  if (!encoded || typeof fetchImpl !== "function") {
    return { ok: false, reason: "unavailable" };
  }

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        encoded,
        name: normalizeBuildName(name) || undefined,
      }),
      signal: controller ? controller.signal : undefined,
    });
    if (!response || !response.ok) {
      return { ok: false, reason: `http-${response ? response.status : 0}` };
    }
    const data = await response.json();
    if (data && data.ok === true && typeof data.url === "string" && isValidShortId(data.id)) {
      return { ok: true, id: data.id, url: data.url };
    }
    return { ok: false, reason: "invalid-response" };
  } catch {
    return { ok: false, reason: "network-error" };
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

/**
 * Fetches a shared build record from `GET /api/share?id=<shortId>` as a secondary
 * fallback when navigating to `/b/:id` without an injected hydration payload.
 *
 * @param {string} shortId
 * @param {{ endpoint?: string, fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<{ ok: boolean, id?: string, encoded?: string, name?: string | null }>}
 */
export async function fetchSharedBuildById(
  shortId,
  { endpoint = EDGE_SHARE_ENDPOINT, fetchImpl = typeof fetch === "function" ? fetch : null } = {}
) {
  if (!isValidShortId(shortId) || typeof fetchImpl !== "function") {
    return { ok: false };
  }
  try {
    const response = await fetchImpl(`${endpoint}?id=${encodeURIComponent(shortId)}`, {
      cache: "no-cache",
    });
    if (!response || !response.ok) return { ok: false };
    const data = await response.json();
    if (data && data.ok === true && typeof data.encoded === "string" && data.encoded.trim()) {
      return {
        ok: true,
        id: shortId,
        encoded: data.encoded.trim(),
        name: normalizeBuildName(data.name) || null,
      };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}
