/**
 * Pure Side-by-Side Build Comparison Engine (aPart City v4.2).
 *
 * Computes structured deltas between Build A and Build B across:
 * - Total price (PC-only + Monitor setup)
 * - Estimated wattage, recommended PSU, and PSU load %
 * - Compatibility error/warning counts
 * - Case volume & airflow rating (estimateAirflow)
 * - 16-game FPS average & per-game deltas (estimateFps)
 * - Per-slot component diff across all 9 SETUP_CATEGORIES
 *
 * Pure ES module with zero DOM or browser global access.
 */

import { CATEGORIES, SETUP_CATEGORIES, createEmptyBuild } from "./constants.js";
import { checkCompatibility } from "./compatibility.js";
import { estimatePower } from "./power.js";
import { FPS_RESOLUTIONS, FPS_QUALITIES, estimateFps } from "./fps.js";
import { estimateAirflow } from "./airflow.js";

function getComponentsList(db) {
  if (Array.isArray(db)) return db;
  if (db && Array.isArray(db.components)) return db.components;
  return [];
}

function buildIndex(components) {
  const map = new Map();
  for (const c of components) {
    if (c && typeof c.id === "string") map.set(c.id, c);
  }
  return map;
}

function normalize(raw) {
  const base = createEmptyBuild();
  if (!raw || typeof raw !== "object") return base;
  const out = {
    ...base,
    cpu: typeof raw.cpu === "string" ? raw.cpu : null,
    motherboard: typeof raw.motherboard === "string" ? raw.motherboard : null,
    ram: typeof raw.ram === "string" ? raw.ram : null,
    gpu: typeof raw.gpu === "string" ? raw.gpu : null,
    storage: Array.isArray(raw.storage) ? raw.storage.filter((s) => typeof s === "string") : [],
    psu: typeof raw.psu === "string" ? raw.psu : null,
    case: typeof raw.case === "string" ? raw.case : null,
    cooler: typeof raw.cooler === "string" ? raw.cooler : null,
  };
  if (typeof raw.monitor === "string" && raw.monitor.length > 0) {
    out.monitor = raw.monitor;
  }
  return out;
}

function calcTotalIdr(build, byId, includeMonitor = true) {
  let sum = 0;
  const cats = includeMonitor ? SETUP_CATEGORIES : CATEGORIES;
  for (const cat of cats) {
    if (cat === "storage") {
      for (const id of build.storage || []) {
        sum += byId.get(id)?.price_idr || 0;
      }
    } else if (build[cat]) {
      sum += byId.get(build[cat])?.price_idr || 0;
    }
  }
  return sum;
}

function calcPsuLoadPct(build, power, byId) {
  const psu = build.psu ? byId.get(build.psu) : null;
  const watts = typeof psu?.specs?.wattage === "number" ? psu.specs.wattage : 0;
  const denom = watts > 0 ? watts : power.recommended_psu_w;
  if (power.estimated_w <= 0 || denom <= 0) return 0;
  return Math.min(100, Math.round((power.estimated_w / denom) * 100));
}

function resolveWinner(valA, valB, { lowerIsBetter = false } = {}) {
  if (valA === null || valB === null || valA === undefined || valB === undefined) return null;
  if (valA === valB) return "tie";
  if (lowerIsBetter) return valA < valB ? "a" : "b";
  return valA > valB ? "a" : "b";
}

/**
 * Compares two PC setups side by side.
 * @param {object} buildA
 * @param {object} buildB
 * @param {{ components?: Array<object> } | Array<object>} db
 * @param {{ resolution?: "1080p"|"1440p"|"4k", quality?: "low"|"medium"|"high"|"ultra" }} [options]
 */
export function compareBuilds(buildA, buildB, db, options = {}) {
  const a = normalize(buildA);
  const b = normalize(buildB);
  const components = getComponentsList(db);
  const byId = buildIndex(components);

  const resolution = FPS_RESOLUTIONS.includes(options?.resolution) ? options.resolution : "1080p";
  const quality = FPS_QUALITIES.includes(options?.quality) ? options.quality : "high";

  const aTotalIdr = calcTotalIdr(a, byId, true);
  const bTotalIdr = calcTotalIdr(b, byId, true);
  const aPcIdr = calcTotalIdr(a, byId, false);
  const bPcIdr = calcTotalIdr(b, byId, false);

  const powerA = estimatePower(a, components);
  const powerB = estimatePower(b, components);

  const lang = options?.lang === "en" ? "en" : "id";
  const compatA = checkCompatibility(a, components, { lang });
  const compatB = checkCompatibility(b, components, { lang });

  const airflowA = estimateAirflow(a, components);
  const airflowB = estimateAirflow(b, components);

  const fpsA = estimateFps(a, components, { resolution, quality });
  const fpsB = estimateFps(b, components, { resolution, quality });

  const games = [];
  if (fpsA.ready && fpsB.ready) {
    const bGames = new Map(fpsB.games.map((g) => [g.id, g]));
    for (const gA of fpsA.games) {
      const gB = bGames.get(gA.id);
      if (!gB) continue;
      games.push({
        id: gA.id,
        title: gA.title,
        genre: gA.genre,
        fpsA: gA.avgFps,
        fpsB: gB.avgFps,
        delta: gB.avgFps - gA.avgFps,
      });
    }
  }

  const slots = [];
  let changedSlotCount = 0;

  for (const cat of SETUP_CATEGORIES) {
    if (cat === "storage") {
      const listA = a.storage.map((id) => byId.get(id)).filter(Boolean);
      const listB = b.storage.map((id) => byId.get(id)).filter(Boolean);
      const idsA = listA.map((c) => c.id).join(",");
      const idsB = listB.map((c) => c.id).join(",");
      const changed = idsA !== idsB;
      if (changed) changedSlotCount += 1;
      const priceA = listA.reduce((s, c) => s + (c.price_idr || 0), 0);
      const priceB = listB.reduce((s, c) => s + (c.price_idr || 0), 0);
      slots.push({
        category: cat,
        partsA: listA,
        partsB: listB,
        partA: listA[0] || null,
        partB: listB[0] || null,
        changed,
        priceAIdr: priceA,
        priceBIdr: priceB,
        priceDeltaIdr: priceB - priceA,
      });
    } else {
      const partA = a[cat] ? byId.get(a[cat]) || null : null;
      const partB = b[cat] ? byId.get(b[cat]) || null : null;
      const changed = (partA?.id || null) !== (partB?.id || null);
      if (changed) changedSlotCount += 1;
      const priceA = partA?.price_idr || 0;
      const priceB = partB?.price_idr || 0;
      slots.push({
        category: cat,
        partsA: partA ? [partA] : [],
        partsB: partB ? [partB] : [],
        partA,
        partB,
        changed,
        priceAIdr: priceA,
        priceBIdr: priceB,
        priceDeltaIdr: priceB - priceA,
      });
    }
  }

  const fpsPerMilA = fpsA.ready && aPcIdr > 0 ? fpsA.averageFps / (aPcIdr / 1_000_000) : null;
  const fpsPerMilB = fpsB.ready && bPcIdr > 0 ? fpsB.averageFps / (bPcIdr / 1_000_000) : null;

  return {
    price: {
      aIdr: aTotalIdr,
      bIdr: bTotalIdr,
      deltaIdr: bTotalIdr - aTotalIdr,
      aPcIdr,
      bPcIdr,
      deltaPcIdr: bPcIdr - aPcIdr,
      winner: aTotalIdr > 0 && bTotalIdr > 0 ? resolveWinner(aTotalIdr, bTotalIdr, { lowerIsBetter: true }) : null,
    },
    power: {
      aWatts: powerA.estimated_w,
      bWatts: powerB.estimated_w,
      deltaWatts: powerB.estimated_w - powerA.estimated_w,
      aRecPsu: powerA.recommended_psu_w,
      bRecPsu: powerB.recommended_psu_w,
      aLoadPct: calcPsuLoadPct(a, powerA, byId),
      bLoadPct: calcPsuLoadPct(b, powerB, byId),
      winner:
        powerA.estimated_w > 0 && powerB.estimated_w > 0
          ? resolveWinner(powerA.estimated_w, powerB.estimated_w, { lowerIsBetter: true })
          : null,
    },
    compatibility: {
      aErrors: compatA.issues.filter((i) => i.severity === "error").length,
      bErrors: compatB.issues.filter((i) => i.severity === "error").length,
      aWarnings: compatA.issues.filter((i) => i.severity === "warning").length,
      bWarnings: compatB.issues.filter((i) => i.severity === "warning").length,
    },
    airflow: {
      aScore: airflowA.score,
      bScore: airflowB.score,
      deltaScore:
        airflowA.hasCase && airflowB.hasCase ? airflowB.score - airflowA.score : null,
      aRating: airflowA.rating,
      bRating: airflowB.rating,
      aVolumeLiters: airflowA.volumeLiters,
      bVolumeLiters: airflowB.volumeLiters,
      winner:
        airflowA.hasCase && airflowB.hasCase
          ? resolveWinner(airflowA.score, airflowB.score)
          : null,
    },
    fps: {
      resolution,
      quality,
      readyA: fpsA.ready,
      readyB: fpsB.ready,
      avgA: fpsA.ready ? fpsA.averageFps : null,
      avgB: fpsB.ready ? fpsB.averageFps : null,
      deltaAvg: fpsA.ready && fpsB.ready ? fpsB.averageFps - fpsA.averageFps : null,
      deltaPct:
        fpsA.ready && fpsB.ready && fpsA.averageFps > 0
          ? Math.round(((fpsB.averageFps - fpsA.averageFps) / fpsA.averageFps) * 100)
          : null,
      bottleneckA: fpsA.ready ? fpsA.bottleneck : null,
      bottleneckB: fpsB.ready ? fpsB.bottleneck : null,
      winner:
        fpsA.ready && fpsB.ready
          ? resolveWinner(fpsA.averageFps, fpsB.averageFps)
          : null,
      games,
    },
    slots,
    summary: {
      changedSlotCount,
      betterValue:
        fpsPerMilA !== null && fpsPerMilB !== null
          ? resolveWinner(Math.round(fpsPerMilA * 100), Math.round(fpsPerMilB * 100))
          : null,
    },
  };
}
