/**
 * Static Price Overlay, Live USD/IDR FX Cache, and User Custom Price Overrides (aPart City v5.2).
 *
 * - Keeps hardware specs immutable in data/parts-core.json and data/monitors.json.
 * - Overlays fluctuating retail prices from data/prices-live.json (synced from Google Sheets).
 * - Persists user custom store prices in localStorage (pcbuilder_id_custom_prices_v1).
 * - Opportunistically refreshes USD/IDR FX once per 24h with silent offline fallback.
 */

export const CUSTOM_PRICES_KEY = 'pcbuilder_id_custom_prices_v1';
export const FX_CACHE_KEY = 'pcbuilder_id_fx_cache_v1';
export const DEFAULT_USD_IDR_RATE = 18380;

const FX_TTL_MS = 24 * 60 * 60 * 1000;
const FX_API_URL = 'https://open.er-api.com/v6/latest/USD';
const MIN_VALID_FX = 10000;
const MAX_VALID_FX = 30000;
const SAFE_COMPONENT_ID_RE = /^[a-z0-9-]+$/;
const MAX_CUSTOM_PRICE_ENTRIES = 500;

let activeUsdIdrRate = DEFAULT_USD_IDR_RATE;
let activeUsdIdrSource = 'overlay';

function resolveStorage(storageOverride) {
  if (storageOverride !== undefined) return storageOverride;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function getLiveUsdIdrRate() {
  return activeUsdIdrRate;
}

export function getLiveUsdIdrSource() {
  return activeUsdIdrSource;
}

export function setUsdIdrRate(rate, source = 'overlay') {
  if (
    typeof rate === 'number' &&
    Number.isFinite(rate) &&
    rate >= MIN_VALID_FX &&
    rate <= MAX_VALID_FX
  ) {
    activeUsdIdrRate = Math.round(rate);
    activeUsdIdrSource = source;
  }
  return activeUsdIdrRate;
}

export function loadCachedFxRate(storageOverride, nowMs = Date.now()) {
  const storage = resolveStorage(storageOverride);
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.rate === 'number' &&
      parsed.rate >= MIN_VALID_FX &&
      parsed.rate <= MAX_VALID_FX &&
      typeof parsed.ts === 'number' &&
      nowMs - parsed.ts < FX_TTL_MS
    ) {
      return parsed;
    }
  } catch {
    // Ignore corrupt cache
  }
  return null;
}

export async function refreshLiveUsdIdrRate({
  fetchImpl = globalThis.fetch,
  storageOverride,
  onUpdate,
  nowMs = Date.now(),
} = {}) {
  const cached = loadCachedFxRate(storageOverride, nowMs);
  if (cached) {
    setUsdIdrRate(cached.rate, 'live-cache');
    if (typeof onUpdate === 'function') onUpdate(activeUsdIdrRate);
    return { ok: true, rate: activeUsdIdrRate, cached: true };
  }

  if (typeof fetchImpl !== 'function') {
    return { ok: false, rate: activeUsdIdrRate, cached: false };
  }

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer =
    controller && typeof setTimeout === 'function'
      ? setTimeout(() => controller.abort(), 3500)
      : null;

  try {
    const resp = await fetchImpl(FX_API_URL, {
      cache: 'no-cache',
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!resp || !resp.ok) {
      return { ok: false, rate: activeUsdIdrRate, cached: false };
    }
    const payload = await resp.json();
    const idr = payload?.rates?.IDR;
    if (typeof idr === 'number' && Number.isFinite(idr) && idr >= MIN_VALID_FX && idr <= MAX_VALID_FX) {
      const rounded = setUsdIdrRate(idr, 'live-fx');
      const storage = resolveStorage(storageOverride);
      if (storage && typeof storage.setItem === 'function') {
        try {
          storage.setItem(FX_CACHE_KEY, JSON.stringify({ rate: rounded, ts: nowMs }));
        } catch {
          // Ignore storage quota errors
        }
      }
      if (typeof onUpdate === 'function') onUpdate(rounded);
      return { ok: true, rate: rounded, cached: false };
    }
  } catch {
    // Silent offline fallback to prices-live.json / default rate
  } finally {
    if (timer !== null && typeof clearTimeout === 'function') {
      clearTimeout(timer);
    }
  }

  return { ok: false, rate: activeUsdIdrRate, cached: false };
}

export function loadCustomPrices(storageOverride) {
  const storage = resolveStorage(storageOverride);
  if (!storage || typeof storage.getItem !== 'function') return Object.create(null);
  try {
    const raw = storage.getItem(CUSTOM_PRICES_KEY);
    if (!raw || raw.length > 65536) return Object.create(null);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return Object.create(null);
    const clean = Object.create(null);
    let count = 0;
    for (const [id, val] of Object.entries(parsed)) {
      if (count >= MAX_CUSTOM_PRICE_ENTRIES) break;
      if (
        SAFE_COMPONENT_ID_RE.test(id) &&
        typeof val === 'number' &&
        Number.isFinite(val) &&
        val >= 1000 &&
        val <= 500_000_000
      ) {
        clean[id] = Math.round(val);
        count += 1;
      }
    }
    return clean;
  } catch {
    return Object.create(null);
  }
}

function persistCustomPrices(map, storageOverride) {
  const storage = resolveStorage(storageOverride);
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    if (Object.keys(map).length === 0) {
      storage.removeItem(CUSTOM_PRICES_KEY);
    } else {
      storage.setItem(CUSTOM_PRICES_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage block/quota errors
  }
}

export function saveCustomPrice(componentId, priceIdr, storageOverride) {
  if (typeof componentId !== 'string' || !SAFE_COMPONENT_ID_RE.test(componentId)) {
    return loadCustomPrices(storageOverride);
  }
  const current = loadCustomPrices(storageOverride);
  const num = Number(priceIdr);
  if (Number.isFinite(num) && num >= 1000 && num <= 500_000_000) {
    current[componentId] = Math.round(num);
  } else {
    delete current[componentId];
  }
  persistCustomPrices(current, storageOverride);
  return current;
}

export function clearCustomPrice(componentId, storageOverride) {
  if (typeof componentId !== 'string' || !SAFE_COMPONENT_ID_RE.test(componentId)) {
    return loadCustomPrices(storageOverride);
  }
  const current = loadCustomPrices(storageOverride);
  delete current[componentId];
  persistCustomPrices(current, storageOverride);
  return current;
}

/**
 * Pure non-mutating price overlay merger:
 * 1. Preserves base catalog spec object.
 * 2. Applies liveOverlay.prices[id] if valid.
 * 3. Stores catalog_price_idr (pre-custom price) so users can reset cleanly.
 * 4. Applies customPrices[id] on top and sets price_is_custom: true.
 */
export function applyPriceOverlays(components, liveOverlay = null, customPrices = null) {
  if (!Array.isArray(components)) return [];
  const overlayMap =
    liveOverlay && typeof liveOverlay === 'object' && liveOverlay.prices && typeof liveOverlay.prices === 'object'
      ? liveOverlay.prices
      : {};
  const customMap = customPrices && typeof customPrices === 'object' ? customPrices : {};

  return components.map((comp) => {
    if (!comp || typeof comp.id !== 'string') return comp;
    const liveEntry = Object.hasOwn(overlayMap, comp.id) ? overlayMap[comp.id] : null;
    const hasLivePrice =
      liveEntry &&
      typeof liveEntry.price_idr === 'number' &&
      Number.isFinite(liveEntry.price_idr) &&
      liveEntry.price_idr > 0;
    const catalogPrice = hasLivePrice ? Math.round(liveEntry.price_idr) : comp.price_idr;
    const customVal = Object.hasOwn(customMap, comp.id) ? customMap[comp.id] : undefined;
    const hasCustom = typeof customVal === 'number' && Number.isFinite(customVal) && customVal >= 1000;

    if (!hasLivePrice && !hasCustom) return comp;

    return {
      ...comp,
      price_idr: hasCustom ? Math.round(customVal) : catalogPrice,
      catalog_price_idr: catalogPrice,
      price_is_custom: hasCustom,
      ...(liveEntry && typeof liveEntry.trend === 'string' ? { price_trend: liveEntry.trend } : {}),
    };
  });
}
