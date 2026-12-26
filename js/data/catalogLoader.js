/**
 * Modular Catalog Loader (aPart City v3.4 Architecture).
 *
 * Splits the catalog into:
 * - data/parts-core.json: 8 core PC build categories (loaded on startup)
 * - data/monitors.json: curated monitors (loaded lazily on demand when opening
 *   Monitor Setup or decoding/loading/importing a build that contains a monitor)
 *
 * Pure merge/index helpers work identically in browser and Node tests.
 */

import {
  applyPriceOverlays,
  loadCustomPrices,
  saveCustomPrice,
  clearCustomPrice,
  setUsdIdrRate,
} from './pricingOverlay.js';

export const CORE_PARTS_URL = './data/parts-core.json';
export const MONITORS_URL = './data/monitors.json';
export const LIVE_PRICES_URL = './data/prices-live.json';

/**
 * Builds an O(1) lookup Map keyed by component id.
 * @param {Array<object>} components
 * @returns {Map<string, object>}
 */
export function buildComponentsIndex(components) {
  const index = new Map();
  if (!Array.isArray(components)) return index;
  for (const comp of components) {
    if (comp && typeof comp.id === 'string' && comp.id.length > 0) {
      index.set(comp.id, comp);
    }
  }
  return index;
}

/**
 * Merges a core parts dataset and an optional monitors dataset into one
 * contract-compatible DB object without mutating either input.
 * @param {object} coreDb
 * @param {object|null} [monitorDb]
 * @returns {{ schema_version: number, currency: string, generated_at?: string, note?: string, components: Array<object> }}
 */
export function mergeCatalogDatabases(coreDb, monitorDb = null) {
  const base = coreDb && typeof coreDb === 'object' ? coreDb : {};
  const coreList = Array.isArray(base.components) ? base.components : [];
  const monitorList =
    monitorDb && typeof monitorDb === 'object' && Array.isArray(monitorDb.components)
      ? monitorDb.components
      : [];

  const seen = new Set();
  const merged = [];
  for (const item of coreList) {
    if (!item || typeof item.id !== 'string' || seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }
  for (const item of monitorList) {
    if (!item || typeof item.id !== 'string' || seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }

  const coreUpdated = typeof base.last_updated === 'string' ? base.last_updated : null;
  const monUpdated =
    monitorDb && typeof monitorDb === 'object' && typeof monitorDb.last_updated === 'string'
      ? monitorDb.last_updated
      : null;
  const lastUpdated =
    coreUpdated && monUpdated
      ? coreUpdated >= monUpdated
        ? coreUpdated
        : monUpdated
      : coreUpdated || monUpdated;

  return {
    schema_version: typeof base.schema_version === 'number' ? base.schema_version : 1,
    currency: typeof base.currency === 'string' ? base.currency : 'IDR',
    ...(lastUpdated ? { last_updated: lastUpdated } : {}),
    ...(typeof base.generated_at === 'string' ? { generated_at: base.generated_at } : {}),
    ...(typeof base.note === 'string' ? { note: base.note } : {}),
    components: merged,
  };
}

async function fetchCatalogJson(url, fetchImpl) {
  const fn = typeof fetchImpl === 'function' ? fetchImpl : globalThis.fetch;
  if (typeof fn !== 'function') {
    throw new Error('Fetch API is unavailable');
  }
  const response = await fn(url, { cache: 'no-cache' });
  if (!response || !response.ok) {
    throw new Error(`HTTP ${response ? response.status : 'ERR'}`);
  }
  const parsed = await response.json();
  if (!parsed || !Array.isArray(parsed.components) || parsed.components.length === 0) {
    throw new Error(`Invalid catalog JSON at ${url}`);
  }
  return parsed;
}

/**
 * Fetches data/parts-core.json (8 core PC categories).
 */
export async function loadCoreCatalog(fetchImpl = globalThis.fetch, url = CORE_PARTS_URL) {
  return fetchCatalogJson(url, fetchImpl);
}

/**
 * Fetches data/monitors.json (curated Monitor Setup catalog).
 */
export async function loadMonitorCatalog(fetchImpl = globalThis.fetch, url = MONITORS_URL) {
  return fetchCatalogJson(url, fetchImpl);
}

/**
 * Fetches optional static price overlay (data/prices-live.json). Returns null silently if unavailable.
 */
export async function loadLivePriceOverlay(fetchImpl = globalThis.fetch, url = LIVE_PRICES_URL) {
  if (!url) return null;
  const fn = typeof fetchImpl === 'function' ? fetchImpl : globalThis.fetch;
  if (typeof fn !== 'function') return null;
  try {
    const response = await fn(url, { cache: 'no-cache' });
    if (!response || !response.ok) return null;
    const parsed = await response.json();
    if (!parsed || typeof parsed !== 'object' || !parsed.prices || typeof parsed.prices !== 'object') {
      return null;
    }
    if (typeof parsed.usd_idr_rate === 'number') {
      setUsdIdrRate(parsed.usd_idr_rate, 'overlay');
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Convenience loader for full merged catalog (used by integration tests).
 */
export async function loadFullCatalog(
  fetchImpl = globalThis.fetch,
  urls = { core: CORE_PARTS_URL, monitors: MONITORS_URL },
) {
  const [coreDb, monitorDb] = await Promise.all([
    loadCoreCatalog(fetchImpl, urls.core || CORE_PARTS_URL),
    loadMonitorCatalog(fetchImpl, urls.monitors || MONITORS_URL),
  ]);
  return mergeCatalogDatabases(coreDb, monitorDb);
}

/**
 * Creates a stateful on-demand catalog manager:
 * - initCore() loads data/parts-core.json (with stub fallback on network failure).
 * - ensureMonitorsLoaded() lazily loads data/monitors.json once and merges it in.
 */
export function createCatalogManager({
  fetchImpl = globalThis.fetch,
  coreUrl = CORE_PARTS_URL,
  monitorsUrl = MONITORS_URL,
  pricesUrl = null,
  storageOverride,
  stubDb = { schema_version: 1, currency: 'IDR', components: [] },
} = {}) {
  let coreDb = { schema_version: 1, currency: 'IDR', components: [] };
  let monitorDb = null;
  let livePriceOverlay = null;
  let customPrices = loadCustomPrices(storageOverride);
  let mergedDb = coreDb;
  let componentsById = new Map();
  let usingStubData = false;
  let loadError = null;
  let monitorsLoaded = false;
  let monitorsError = null;
  let monitorsInFlight = null;

  function rebuildMerged() {
    const baseMerged = mergeCatalogDatabases(coreDb, monitorDb);
    const overlaidComponents = applyPriceOverlays(baseMerged.components, livePriceOverlay, customPrices);
    const overlayDate =
      livePriceOverlay && typeof livePriceOverlay.updated_at === 'string'
        ? livePriceOverlay.updated_at
        : null;
    const lastUpdated =
      overlayDate && baseMerged.last_updated
        ? overlayDate >= baseMerged.last_updated
          ? overlayDate
          : baseMerged.last_updated
        : overlayDate || baseMerged.last_updated;

    mergedDb = {
      ...baseMerged,
      ...(lastUpdated ? { last_updated: lastUpdated } : {}),
      components: overlaidComponents,
    };
    componentsById = buildComponentsIndex(mergedDb.components);
  }

  async function initCore() {
    try {
      const [loadedCore, loadedPrices] = await Promise.all([
        loadCoreCatalog(fetchImpl, coreUrl),
        pricesUrl ? loadLivePriceOverlay(fetchImpl, pricesUrl) : Promise.resolve(null),
      ]);
      coreDb = loadedCore;
      livePriceOverlay = loadedPrices;
      usingStubData = false;
      loadError = null;
    } catch (err) {
      coreDb = stubDb;
      usingStubData = true;
      loadError = err instanceof Error ? err.message : String(err);
      if (Array.isArray(stubDb?.components) && stubDb.components.some((c) => c?.category === 'monitor')) {
        monitorsLoaded = true;
      }
    }
    customPrices = loadCustomPrices(storageOverride);
    rebuildMerged();
    return {
      db: mergedDb,
      componentsById,
      usingStubData,
      loadError,
      monitorsLoaded,
    };
  }

  function setCustomPrice(componentId, priceIdr) {
    customPrices = saveCustomPrice(componentId, priceIdr, storageOverride);
    rebuildMerged();
    return { db: mergedDb, componentsById, customPrices };
  }

  function resetCustomPrice(componentId) {
    customPrices = clearCustomPrice(componentId, storageOverride);
    rebuildMerged();
    return { db: mergedDb, componentsById, customPrices };
  }

  async function ensureMonitorsLoaded() {
    if (monitorsLoaded) {
      return {
        ok: true,
        loaded: true,
        db: mergedDb,
        componentsById,
        error: null,
      };
    }
    if (monitorsInFlight) {
      return monitorsInFlight;
    }

    monitorsInFlight = (async () => {
      try {
        monitorDb = await loadMonitorCatalog(fetchImpl, monitorsUrl);
        monitorsLoaded = true;
        monitorsError = null;
        rebuildMerged();
        return {
          ok: true,
          loaded: true,
          db: mergedDb,
          componentsById,
          error: null,
        };
      } catch (err) {
        monitorsError = err instanceof Error ? err.message : String(err);
        return {
          ok: false,
          loaded: false,
          db: mergedDb,
          componentsById,
          error: monitorsError,
        };
      } finally {
        monitorsInFlight = null;
      }
    })();

    return monitorsInFlight;
  }

  return {
    initCore,
    ensureMonitorsLoaded,
    setCustomPrice,
    resetCustomPrice,
    getDb: () => mergedDb,
    getComponentsById: () => componentsById,
    isUsingStubData: () => usingStubData,
    getLoadError: () => loadError,
    hasMonitorsLoaded: () => monitorsLoaded,
    getMonitorsError: () => monitorsError,
  };
}
