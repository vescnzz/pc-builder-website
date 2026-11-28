/**
 * Estimasi konsumsi daya kasar sistem dan rekomendasi kapasitas PSU.
 * Modul murni ES module tanpa ketergantungan DOM.
 */

import {
  BASE_SYSTEM_WATTS,
  CATEGORIES,
  PSU_HEADROOM_MULTIPLIER,
  STANDARD_PSU_WATTAGES
} from "./constants.js";

/**
 * Menormalkan input `db` (objek `{ components }` atau array `Component[]`) menjadi array komponen.
 * @param {{ components?: Array<object> } | Array<object> | null | undefined} db
 * @returns {Array<object>}
 */
function getComponentsList(db) {
  if (Array.isArray(db)) {
    return db;
  }
  if (db && Array.isArray(db.components)) {
    return db.components;
  }
  return [];
}

/**
 * Membangun peta pencarian komponen berdasarkan `id`.
 * @param {Array<object>} components
 * @returns {Map<string, object>}
 */
function buildComponentIndex(components) {
  const index = new Map();
  for (const item of components) {
    if (item && typeof item.id === "string" && item.id.length > 0) {
      index.set(item.id, item);
    }
  }
  return index;
}

/**
 * Mencari komponen valid untuk kategori tertentu.
 * @param {Map<string, object>} index
 * @param {unknown} id
 * @param {string} category
 * @returns {object | null}
 */
function resolveCategoryComponent(index, id, category) {
  if (typeof id !== "string" || id.length === 0) {
    return null;
  }
  const comp = index.get(id);
  if (!comp || comp.category !== category) {
    return null;
  }
  return comp;
}

/**
 * Memastikan nilai watt numerik yang valid dan non-negatif.
 * @param {unknown} value
 * @returns {number}
 */
function toSafeWatts(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

/**
 * Menentukan kapasitas PSU standar rekomendasi berdasarkan estimasi daya sistem.
 * @param {number} estimatedWatts
 * @returns {number}
 */
function recommendPsuWattage(estimatedWatts) {
  if (estimatedWatts <= 0) {
    return 0;
  }
  const targetWatts =
    Math.round(estimatedWatts * PSU_HEADROOM_MULTIPLIER * 10000) / 10000;

  for (const standardWatt of STANDARD_PSU_WATTAGES) {
    if (standardWatt >= targetWatts) {
      return standardWatt;
    }
  }

  return Math.ceil(targetWatts / 100) * 100;
}

/**
 * Memperkirakan konsumsi daya kasar sistem dan merekomendasikan kapasitas PSU.
 *
 * - Jika belum ada komponen sama sekali di build:
 *   { estimated_w: 0, recommended_psu_w: 0, breakdown: { cpu_w: 0, gpu_w: 0, base_system_w: 0 } }
 * - Jika minimal 1 komponen terpilih:
 *   cpu_w = cpu ? cpu.specs.tdp_w : 0
 *   gpu_w = gpu ? gpu.specs.tgp_w : 0
 *   base_system_w = BASE_SYSTEM_WATTS (100)
 *   estimated_w = cpu_w + gpu_w + base_system_w
 *   recommended_psu_w = nilai terkecil di STANDARD_PSU_WATTAGES yang >= estimated_w * PSU_HEADROOM_MULTIPLIER
 *                       (jika melebihi nilai terbesar di array, bulatkan ke atas kelipatan 100W)
 *
 * @param {object} build
 * @param {{ components?: Array<object> } | Array<object>} db
 * @returns {{
 *   estimated_w: number,
 *   recommended_psu_w: number,
 *   breakdown: { cpu_w: number, gpu_w: number, base_system_w: number }
 * }}
 */
export function estimatePower(build, db) {
  const safeBuild = build && typeof build === "object" ? build : {};
  const index = buildComponentIndex(getComponentsList(db));

  let hasAnySelectedComponent = false;

  for (const category of CATEGORIES) {
    if (category === "storage") {
      if (Array.isArray(safeBuild.storage)) {
        for (const storageId of safeBuild.storage) {
          if (resolveCategoryComponent(index, storageId, "storage")) {
            hasAnySelectedComponent = true;
            break;
          }
        }
      }
    } else if (resolveCategoryComponent(index, safeBuild[category], category)) {
      hasAnySelectedComponent = true;
    }

    if (hasAnySelectedComponent) {
      break;
    }
  }

  if (!hasAnySelectedComponent) {
    return {
      estimated_w: 0,
      recommended_psu_w: 0,
      breakdown: {
        cpu_w: 0,
        gpu_w: 0,
        base_system_w: 0
      }
    };
  }

  const cpu = resolveCategoryComponent(index, safeBuild.cpu, "cpu");
  const gpu = resolveCategoryComponent(index, safeBuild.gpu, "gpu");

  const cpu_w = cpu ? toSafeWatts(cpu.specs?.tdp_w) : 0;
  const gpu_w = gpu ? toSafeWatts(gpu.specs?.tgp_w) : 0;
  const base_system_w = BASE_SYSTEM_WATTS;
  const estimated_w = cpu_w + gpu_w + base_system_w;
  const recommended_psu_w = recommendPsuWattage(estimated_w);

  return {
    estimated_w,
    recommended_psu_w,
    breakdown: {
      cpu_w,
      gpu_w,
      base_system_w
    }
  };
}
