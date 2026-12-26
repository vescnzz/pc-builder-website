/**
 * Pure Performance-per-Rupiah Value Scoring Engine (aPart City v4.0).
 *
 * Reuses relative benchmark scores directly from js/logic/fps.js (ZERO duplicated
 * FPS or performance tables) divided by price_idr to rank CPU & GPU value cleanly.
 * Pure ES module with zero DOM or browser global access.
 */

import { getGpuScore, getCpuScore } from "./fps.js";

export const VALUE_CATEGORIES = Object.freeze(["cpu", "gpu"]);

const BEST_VALUE_TIER_RATIO = 0.93;
const MAX_BEST_VALUE_PER_TIER = 2;

function getComponentsList(db) {
  if (Array.isArray(db)) return db;
  if (db && Array.isArray(db.components)) return db.components;
  return [];
}

/**
 * Maps a CPU or GPU performance score into a transparent comparison tier so
 * budget, mid-range, and flagship shoppers each see standout value picks.
 * @param {"cpu"|"gpu"} category
 * @param {number} perfScore
 * @returns {"1080p"|"1440p"|"4k"|"entry"|"mid"|"high"|null}
 */
export function getPerformanceTier(category, perfScore) {
  if (typeof perfScore !== "number" || !Number.isFinite(perfScore) || perfScore <= 0) {
    return null;
  }
  if (category === "gpu") {
    if (perfScore < 120) return "1080p";
    if (perfScore < 200) return "1440p";
    return "4k";
  }
  if (category === "cpu") {
    if (perfScore < 115) return "entry";
    if (perfScore < 150) return "mid";
    return "high";
  }
  return null;
}

/**
 * Returns the relative benchmark score from js/logic/fps.js for CPU or GPU parts.
 * @param {object} component
 * @returns {number | null}
 */
export function getComponentPerformanceScore(component) {
  if (!component || typeof component !== "object") return null;
  if (component.category === "gpu") return getGpuScore(component);
  if (component.category === "cpu") return getCpuScore(component);
  return null;
}

/**
 * Computes raw Performance-per-Rp-1-Juta index (higher = better value).
 * @param {object} component
 * @returns {number | null}
 */
export function computeRawValueIndex(component) {
  if (!component || !VALUE_CATEGORIES.includes(component.category)) return null;
  const priceIdr = component.price_idr;
  if (typeof priceIdr !== "number" || !Number.isFinite(priceIdr) || priceIdr <= 0) {
    return null;
  }
  const perfScore = getComponentPerformanceScore(component);
  if (typeof perfScore !== "number" || !Number.isFinite(perfScore) || perfScore <= 0) {
    return null;
  }
  const priceMillions = priceIdr / 1_000_000;
  return Math.round((perfScore / priceMillions) * 100) / 100;
}

/**
 * Evaluates normalized Performance-per-Rupiah value scores (0..100) and per-tier
 * `isBestValue` flags for all priced components in a category (`cpu` or `gpu`).
 *
 * @param {"cpu"|"gpu"} category
 * @param {{ components?: Array<object> } | Array<object>} db
 * @returns {Map<string, {
 *   id: string,
 *   category: "cpu"|"gpu",
 *   tier: string,
 *   perfScore: number,
 *   priceIdr: number,
 *   rawValue: number,
 *   valueScore: number,
 *   isBestValue: boolean
 * }>}
 */
export function evaluateCategoryValue(category, db) {
  const result = new Map();
  if (!VALUE_CATEGORIES.includes(category)) return result;

  const candidates = getComponentsList(db).filter(
    (item) =>
      item &&
      item.category === category &&
      typeof item.id === "string" &&
      item.id.length > 0 &&
      typeof item.price_idr === "number" &&
      Number.isFinite(item.price_idr) &&
      item.price_idr > 0
  );

  if (candidates.length === 0) return result;

  const scored = [];
  let maxRawValue = 0;

  for (const comp of candidates) {
    const perfScore = getComponentPerformanceScore(comp);
    const rawValue = computeRawValueIndex(comp);
    const tier = getPerformanceTier(category, perfScore);
    if (perfScore === null || rawValue === null || !tier) continue;
    if (rawValue > maxRawValue) maxRawValue = rawValue;
    scored.push({
      comp,
      id: comp.id,
      category,
      tier,
      perfScore,
      priceIdr: comp.price_idr,
      rawValue,
      eligibleForBadge: !(category === "gpu" && (comp.specs?.workstation === true || comp.market_tier === "legacy")),
    });
  }

  if (scored.length === 0 || maxRawValue <= 0) return result;

  // Group eligible items by tier to pick restrained top-value winners per tier
  const byTier = new Map();
  for (const entry of scored) {
    if (!entry.eligibleForBadge) continue;
    if (!byTier.has(entry.tier)) byTier.set(entry.tier, []);
    byTier.get(entry.tier).push(entry);
  }

  const bestIds = new Set();
  const minTierCountForBadge = scored.length >= 2 ? 1 : 2;

  for (const tierList of byTier.values()) {
    if (tierList.length < minTierCountForBadge) continue;
    tierList.sort((a, b) => {
      if (b.rawValue !== a.rawValue) return b.rawValue - a.rawValue;
      if (b.perfScore !== a.perfScore) return b.perfScore - a.perfScore;
      if (a.priceIdr !== b.priceIdr) return a.priceIdr - b.priceIdr;
      return a.id.localeCompare(b.id);
    });
    const peak = tierList[0].rawValue;
    const cap = tierList.length <= 2 ? 1 : MAX_BEST_VALUE_PER_TIER;
    let picked = 0;
    for (const item of tierList) {
      if (picked >= cap) break;
      if (item.rawValue >= peak * BEST_VALUE_TIER_RATIO) {
        bestIds.add(item.id);
        picked += 1;
      }
    }
  }

  for (const entry of scored) {
    const valueScore = Math.max(
      1,
      Math.min(100, Math.round((entry.rawValue / maxRawValue) * 100))
    );
    result.set(entry.id, {
      id: entry.id,
      category: entry.category,
      tier: entry.tier,
      perfScore: entry.perfScore,
      priceIdr: entry.priceIdr,
      rawValue: entry.rawValue,
      valueScore,
      isBestValue: bestIds.has(entry.id),
    });
  }

  return result;
}

/**
 * Convenience single-component lookup returning value metrics or null.
 * @param {object} component
 * @param {{ components?: Array<object> } | Array<object>} db
 */
export function getComponentValueInfo(component, db) {
  if (!component || !VALUE_CATEGORIES.includes(component.category)) return null;
  return evaluateCategoryValue(component.category, db).get(component.id) || null;
}
