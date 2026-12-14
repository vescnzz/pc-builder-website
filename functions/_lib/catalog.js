/**
 * Cloudflare Pages Functions Catalog & Asset Loader (aPart City v5.0).
 * Loads data/parts-core.json + data/monitors.json via env.ASSETS and caches in isolate memory.
 */

import { mergeCatalogDatabases } from "../../js/data/catalogLoader.js";

let cachedMergedDb = null;

/**
 * Loads the merged 341-item catalog from Cloudflare Pages static ASSETS (or test override).
 * @param {Request} request
 * @param {Record<string, any>} env
 */
export async function loadEdgeCatalog(request, env) {
  if (env && env.__TEST_CATALOG_DB__) {
    return env.__TEST_CATALOG_DB__;
  }
  if (cachedMergedDb) {
    return cachedMergedDb;
  }
  if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== "function") {
    throw new Error("ASSETS binding is unavailable");
  }

  const origin = new URL(request.url).origin;
  const [coreResp, monResp] = await Promise.all([
    env.ASSETS.fetch(new Request(`${origin}/data/parts-core.json`)),
    env.ASSETS.fetch(new Request(`${origin}/data/monitors.json`)),
  ]);

  if (!coreResp.ok || !monResp.ok) {
    throw new Error(`Failed to fetch catalog assets (${coreResp.status}/${monResp.status})`);
  }

  const [coreDb, monDb] = await Promise.all([coreResp.json(), monResp.json()]);
  cachedMergedDb = mergeCatalogDatabases(coreDb, monDb);
  return cachedMergedDb;
}

/**
 * Loads index.html from Cloudflare Pages static ASSETS (or test override).
 * @param {Request} request
 * @param {Record<string, any>} env
 */
export async function loadEdgeIndexHtml(request, env) {
  if (env && typeof env.__TEST_INDEX_HTML__ === "string") {
    return env.__TEST_INDEX_HTML__;
  }
  if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== "function") {
    throw new Error("ASSETS binding is unavailable");
  }

  const origin = new URL(request.url).origin;
  const resp = await env.ASSETS.fetch(new Request(`${origin}/index.html`));
  if (!resp.ok) {
    throw new Error(`Failed to fetch index.html (${resp.status})`);
  }
  return resp.text();
}

export function resetEdgeCatalogCacheForTests() {
  cachedMergedDb = null;
}
