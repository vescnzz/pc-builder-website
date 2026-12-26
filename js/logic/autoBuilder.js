/**
 * Pure Budget-First PC Auto-Builder Optimizer (aPart City v4.1).
 *
 * Deterministic, 0ms offline engine that assembles a 100%-compatible 8-slot PC
 * (and optional matched monitor) within a target IDR budget using:
 * - js/logic/compatibility.js (all 13 rules, zero errors)
 * - js/logic/power.js (safe PSU wattage headroom, zero low-headroom warnings)
 * - js/logic/fps.js & js/logic/value.js (performance & value scoring)
 * - js/logic/airflow.js (case thermal preference)
 *
 * Pure ES module with zero DOM or browser global access.
 */

import { CATEGORIES, createEmptyBuild } from "./constants.js";
import { checkCompatibility } from "./compatibility.js";
import { estimatePower } from "./power.js";
import { estimateFps, getGpuScore, getCpuScore } from "./fps.js";
import { estimateAirflow } from "./airflow.js";
import { computeRawValueIndex } from "./value.js";

export const AUTO_BUILD_PURPOSES = Object.freeze(["gaming", "editing", "work"]);
export const QUICK_BUDGET_PRESETS_IDR = Object.freeze([
  8_000_000,
  12_000_000,
  18_000_000,
  25_000_000,
  40_000_000,
]);

const MODERN_SOCKETS = new Set(["AM4", "AM5", "LGA1700", "LGA1851"]);
const NEXT_GEN_SOCKETS = new Set(["AM5", "LGA1700", "LGA1851"]);

function getComponentsList(db) {
  if (Array.isArray(db)) return db;
  if (db && Array.isArray(db.components)) return db.components;
  return [];
}

function indexById(components) {
  const map = new Map();
  for (const c of components) {
    if (c && typeof c.id === "string") map.set(c.id, c);
  }
  return map;
}

function getPricedByCategory(components, category) {
  return components
    .filter(
      (c) =>
        c &&
        c.category === category &&
        typeof c.price_idr === "number" &&
        Number.isFinite(c.price_idr) &&
        c.price_idr > 0
    )
    .sort((a, b) => a.price_idr - b.price_idr || a.id.localeCompare(b.id));
}

function calcBuildCost(build, byId) {
  let pcTotalIdr = 0;
  for (const cat of CATEGORIES) {
    if (cat === "storage") {
      for (const id of build.storage || []) {
        pcTotalIdr += byId.get(id)?.price_idr || 0;
      }
    } else if (build[cat]) {
      pcTotalIdr += byId.get(build[cat])?.price_idr || 0;
    }
  }
  const monitorTotalIdr = build.monitor ? byId.get(build.monitor)?.price_idr || 0 : 0;
  return {
    pcTotalIdr,
    monitorTotalIdr,
    totalIdr: pcTotalIdr + monitorTotalIdr,
  };
}

function hasFatalOrPsuIssue(build, components) {
  const { issues } = checkCompatibility(build, components);
  return issues.some(
    (i) => i.severity === "error" || i.id === "psu-wattage-low-headroom"
  );
}

function isCompactCase(c) {
  const style = c?.specs?.style;
  const ffs = Array.isArray(c?.specs?.form_factors_supported)
    ? c.specs.form_factors_supported
    : [];
  return style === "mini" || style === "cube" || !ffs.includes("ATX");
}

function scoreCpuForPurpose(cpu, purpose, preferModern) {
  const gameScore = getCpuScore(cpu);
  const cores = cpu.specs?.cores || 6;
  const threads = cpu.specs?.threads || cores * 2;
  const rawVal = computeRawValueIndex(cpu) || 0;
  const socketBonus = preferModern && MODERN_SOCKETS.has(cpu.specs?.socket) ? 1.15 : 1.0;

  if (purpose === "editing") {
    return (gameScore * 0.5 + cores * 8 + threads * 2.5 + rawVal * 0.6) * socketBonus;
  }
  if (purpose === "work") {
    const igpuBonus = cpu.specs?.has_igpu ? 18 : 0;
    return (gameScore * 0.55 + cores * 7 + igpuBonus + rawVal * 0.8) * socketBonus;
  }
  return (gameScore * 1.15 + rawVal * 0.75) * socketBonus;
}

function isModernGpu(gpu) {
  const chip = String(gpu?.specs?.chipset || gpu?.name || "").toLowerCase();
  if (/rtx\s*(30|40|50)\d{2}/.test(chip)) return true;
  if (/rx\s*(6[6-9]\d{2}|7\d{3}|9\d{3})/.test(chip)) return true;
  if (/arc\s*(a7|b5)/.test(chip)) return true;
  if (/ada|w7800/.test(chip)) return true;
  return false;
}

function scoreGpuForPurpose(gpu, purpose, preferModern = true) {
  const gameScore = getGpuScore(gpu);
  const vram = gpu.specs?.vram_gb || 4;
  const rawVal = computeRawValueIndex(gpu) || 0;
  const isWorkstation = gpu.specs?.workstation === true;
  const modernMult = preferModern && !isModernGpu(gpu) ? 0.65 : 1.0;

  if (purpose === "editing") {
    const vramBonus = vram >= 16 ? 45 : vram >= 12 ? 28 : vram >= 8 ? 10 : -15;
    const wsBonus = isWorkstation ? 15 : 0;
    return (gameScore * 0.9 + vramBonus + wsBonus + rawVal * 0.6) * modernMult;
  }
  if (purpose === "work") {
    if (isWorkstation) return (gameScore * 0.85 + vram * 2) * modernMult;
    return (gameScore * 0.8 + rawVal * 1.1) * modernMult;
  }
  if (isWorkstation) return gameScore * 0.45;
  return (gameScore * 1.2 + rawVal * 0.8 + (vram >= 12 ? 12 : vram >= 8 ? 5 : -8)) * modernMult;
}

function pickCompatiblePsu(build, psus, components, preferBudget = false) {
  const power = estimatePower(build, components);
  const minWatts = Math.max(450, power.recommended_psu_w || 450);
  const valid = psus.filter((psu) => {
    if ((psu.specs?.wattage || 0) < minWatts) return false;
    const next = { ...build, psu: psu.id };
    return !hasFatalOrPsuIssue(next, components);
  });
  if (valid.length === 0) return null;
  if (preferBudget) return valid[0];
  // Prefer gold efficiency at higher wattages while staying affordable
  const sorted = [...valid].sort((a, b) => {
    const goldA = /gold|platinum/i.test(String(a.specs?.efficiency || "")) ? 1 : 0;
    const goldB = /gold|platinum/i.test(String(b.specs?.efficiency || "")) ? 1 : 0;
    if (minWatts >= 750 && goldA !== goldB) return goldB - goldA;
    return a.price_idr - b.price_idr;
  });
  return sorted[0];
}

function pickCompatibleCooler(build, cpu, coolers, components, maxPrice) {
  const tdp = cpu?.specs?.tdp_w || 65;
  const valid = coolers.filter((cool) => {
    const next = { ...build, cooler: cool.id };
    const { issues } = checkCompatibility(next, components);
    return !issues.some((i) => i.severity === "error");
  });
  if (valid.length === 0) return null;

  const affordable = valid.filter((c) => c.price_idr <= maxPrice);
  const pool = affordable.length > 0 ? affordable : [valid[0]];

  // High-TDP CPUs (>= 120W) strongly prefer dual-tower air or 240mm+ AIO
  const scored = pool.map((c) => {
    const isAio = c.specs?.type === "aio";
    const rad = c.specs?.radiator_mm || 0;
    const height = c.specs?.height_mm || 0;
    let coolingScore = isAio ? 75 + (rad >= 360 ? 25 : rad >= 280 ? 18 : 10) : 40 + Math.min(45, height * 0.28);
    if (tdp >= 120 && !isAio && height < 150) coolingScore -= 30;
    if (tdp <= 65 && isAio) coolingScore -= 15; // Avoid overspending on AIO for 65W CPUs
    return { comp: c, score: coolingScore };
  });

  scored.sort((a, b) => b.score - a.score || a.comp.price_idr - b.comp.price_idr);
  return scored[0].comp;
}

function pickCompatibleCase(build, cases, components, maxPrice, preferCompact) {
  const poolBase = preferCompact ? cases.filter(isCompactCase) : cases;
  const valid = (poolBase.length > 0 ? poolBase : cases).filter((cs) => {
    const next = { ...build, case: cs.id };
    const { issues } = checkCompatibility(next, components);
    return !issues.some((i) => i.severity === "error");
  });
  if (valid.length === 0) return null;

  const affordable = valid.filter((c) => c.price_idr <= maxPrice);
  const pool = affordable.length > 0 ? affordable : [valid[0]];

  const scored = pool.map((cs) => {
    const af = estimateAirflow({ ...build, case: cs.id }, components);
    const score = (af.score || 50) + (cs.specs?.front_panel === "mesh" ? 8 : 0);
    return { comp: cs, score };
  });
  scored.sort((a, b) => b.score - a.score || a.comp.price_idr - b.comp.price_idr);
  return scored[0].comp;
}

function pickStorage(build, storages, components, maxPrice, purpose) {
  const valid = storages.filter((sto) => {
    const next = { ...build, storage: [sto.id] };
    const { issues } = checkCompatibility(next, components);
    return !issues.some((i) => i.severity === "error");
  });
  if (valid.length === 0) return null;

  const affordable = valid.filter((s) => s.price_idr <= maxPrice);
  const pool = affordable.length > 0 ? affordable : [valid[0]];

  const scored = pool.map((s) => {
    const isNvme = s.specs?.interface === "M.2";
    const cap = s.specs?.capacity_gb || 256;
    const capWeight = purpose === "editing" ? 0.045 : 0.03;
    const score = (isNvme ? 35 : 0) + cap * capWeight;
    return { comp: s, score };
  });
  scored.sort((a, b) => b.score - a.score || a.comp.price_idr - b.comp.price_idr);
  return scored[0].comp;
}

function pickMonitorForBuild(build, monitors, byId, maxPrice, purpose) {
  if (!Array.isArray(monitors) || monitors.length === 0) return null;
  const affordable = monitors.filter((m) => m.price_idr <= maxPrice);
  const pool = affordable.length > 0 ? affordable : [monitors[0]];

  const gpu = build.gpu ? byId.get(build.gpu) : null;
  const gpuScore = gpu ? getGpuScore(gpu) : 22;
  const wantRes =
    purpose === "editing" || purpose === "work"
      ? maxPrice >= 5_500_000
        ? "4k"
        : maxPrice >= 3_000_000
          ? "1440p"
          : "1080p"
      : gpuScore >= 210 && maxPrice >= 7_000_000
        ? "4k"
        : gpuScore >= 135 && maxPrice >= 2_900_000
          ? "1440p"
          : "1080p";

  const scored = pool.map((m) => {
    const sp = m.specs || {};
    let score = 0;
    if (sp.resolution === wantRes) score += 45;
    else if (wantRes === "1440p" && sp.resolution === "1080p") score += 20;
    else if (wantRes === "4k" && sp.resolution === "1440p") score += 25;

    const hz = sp.refresh_hz || 60;
    if (purpose === "gaming") {
      score += Math.min(35, hz / 6);
    } else {
      score += sp.panel === "IPS" || /oled/i.test(String(sp.panel || "")) ? 22 : 8;
      if ((sp.color_gamut_dci_p3 || 0) >= 95) score += 14;
    }
    score += m.price_idr / 5_000_000;
    return { comp: m, score };
  });

  scored.sort((a, b) => b.score - a.score || a.comp.price_idr - b.comp.price_idr);
  return scored[0].comp;
}

function findCheapestCompatibleBuild({ purpose, includeMonitor, preferCompact }, pools, components, byId) {
  const { cpus, mbs, rams, gpus, storages, psus, cases, coolers, monitors } = pools;
  const useIgpuOnly = purpose === "work";
  const candidateCases = preferCompact ? cases.filter(isCompactCase) : cases;
  const casePool = candidateCases.length > 0 ? candidateCases : cases;

  let bestBuild = null;
  let bestCost = Number.MAX_SAFE_INTEGER;

  const cpuPool = useIgpuOnly ? cpus.filter((c) => c.specs?.has_igpu === true) : cpus;
  const topCpus = cpuPool.slice(0, 10);
  const cheapestGpu = useIgpuOnly ? null : gpus[0] || null;

  for (const cpu of topCpus) {
    const compatMbs = mbs.filter((mb) => mb.specs?.socket === cpu.specs?.socket).slice(0, 3);
    for (const mb of compatMbs) {
      const ram = rams.find(
        (r) =>
          r.specs?.type === mb.specs?.memory_type &&
          (cpu.specs?.memory_types || []).includes(r.specs?.type) &&
          (r.specs?.modules || 1) <= (mb.specs?.memory_slots || 2) &&
          (r.specs?.capacity_gb || 8) <= (mb.specs?.max_memory_gb || 64)
      );
      if (!ram) continue;

      const partial = {
        ...createEmptyBuild(),
        cpu: cpu.id,
        motherboard: mb.id,
        ram: ram.id,
        gpu: cheapestGpu ? cheapestGpu.id : null,
      };
      const sto = storages.find((s) => {
        const next = { ...partial, storage: [s.id] };
        return !checkCompatibility(next, components).issues.some((i) => i.severity === "error");
      });
      if (!sto) continue;
      partial.storage = [sto.id];

      // Try compact/cheapest cases that fit mb + gpu + cooler + psu
      for (const cs of casePool.slice(0, 6)) {
        const withCase = { ...partial, case: cs.id };
        if (checkCompatibility(withCase, components).issues.some((i) => i.severity === "error")) {
          continue;
        }
        const cooler = coolers.find((cl) => {
          const next = { ...withCase, cooler: cl.id };
          return !checkCompatibility(next, components).issues.some((i) => i.severity === "error");
        });
        if (!cooler) continue;
        const withCooler = { ...withCase, cooler: cooler.id };
        const psu = pickCompatiblePsu(withCooler, psus, components, true);
        if (!psu) continue;

        const complete = { ...withCooler, psu: psu.id };
        if (includeMonitor && monitors.length > 0) {
          complete.monitor = monitors[0].id;
        }
        if (hasFatalOrPsuIssue(complete, components)) continue;

        const { totalIdr } = calcBuildCost(complete, byId);
        if (totalIdr < bestCost) {
          bestCost = totalIdr;
          bestBuild = complete;
        }
        break;
      }
    }
  }

  return bestBuild ? { build: bestBuild, totalIdr: bestCost } : null;
}

function assembleForBudget({ pcBudgetIdr, purpose, preferCompact }, pools, components, byId) {
  const { cpus, mbs, rams, gpus, storages, psus, cases, coolers } = pools;
  const igpuWorkMode = purpose === "work" && pcBudgetIdr < 14_500_000;
  const preferModern = pcBudgetIdr >= 8_500_000;
  const preferNextGen = pcBudgetIdr >= 17_000_000;

  // Target budget shares per purpose
  const shares =
    purpose === "gaming"
      ? { gpu: 0.42, cpu: 0.19, mb: 0.11, ram: 0.09, storage: 0.07, case: 0.05, cooler: 0.03, psu: 0.04 }
      : purpose === "editing"
        ? { gpu: 0.34, cpu: 0.24, mb: 0.11, ram: 0.11, storage: 0.08, case: 0.05, cooler: 0.03, psu: 0.04 }
        : igpuWorkMode
          ? { gpu: 0, cpu: 0.34, mb: 0.18, ram: 0.16, storage: 0.13, case: 0.08, cooler: 0.05, psu: 0.06 }
          : { gpu: 0.26, cpu: 0.27, mb: 0.13, ram: 0.12, storage: 0.09, case: 0.05, cooler: 0.04, psu: 0.04 };

  const minRamGb =
    purpose === "editing"
      ? pcBudgetIdr >= 26_000_000
        ? 64
        : pcBudgetIdr >= 14_000_000
          ? 32
          : 16
      : pcBudgetIdr >= 18_000_000
        ? 32
        : 16;

  // 1. Evaluate CPU + Motherboard + RAM triads around target platform budget
  const platformCap = pcBudgetIdr * (shares.cpu + shares.mb + shares.ram + (igpuWorkMode ? 0.08 : 0.02));
  const candidateCpus = cpus.filter((cpu) => {
    if (igpuWorkMode && cpu.specs?.has_igpu !== true) return false;
    if (preferModern && !MODERN_SOCKETS.has(cpu.specs?.socket)) return false;
    return cpu.price_idr <= pcBudgetIdr * (shares.cpu + (igpuWorkMode ? 0.14 : 0.05));
  });
  const cpuList =
    candidateCpus.length > 0
      ? candidateCpus
      : igpuWorkMode
        ? cpus.filter((c) => c.specs?.has_igpu === true)
        : cpus.slice(0, 12);

  let bestTriad = null;
  let bestTriadScore = -Infinity;

  for (const cpu of cpuList) {
    const matchingMbs = mbs.filter((mb) => {
      if (mb.specs?.socket !== cpu.specs?.socket) return false;
      if (preferCompact && mb.specs?.form_factor === "ATX") return false;
      return true;
    });
    const mbPool = matchingMbs.length > 0
      ? matchingMbs
      : mbs.filter((mb) => mb.specs?.socket === cpu.specs?.socket);
    if (mbPool.length === 0) continue;

    // Pick best value compatible motherboard within budget share
    const targetMbPrice = pcBudgetIdr * shares.mb;
    const mb =
      mbPool.find((m) => m.price_idr >= targetMbPrice * 0.7 && m.price_idr <= targetMbPrice * 1.4) ||
      mbPool[0];

    const matchingRams = rams.filter(
      (r) =>
        r.specs?.type === mb.specs?.memory_type &&
        (cpu.specs?.memory_types || []).includes(r.specs?.type) &&
        (r.specs?.modules || 1) <= (mb.specs?.memory_slots || 2) &&
        (r.specs?.capacity_gb || 8) <= (mb.specs?.max_memory_gb || 64)
    );
    if (matchingRams.length === 0) continue;

    const ramTargetPrice = pcBudgetIdr * (shares.ram + 0.06);
    const ram =
      matchingRams.find((r) => (r.specs?.capacity_gb || 0) >= minRamGb && r.price_idr <= ramTargetPrice) ||
      matchingRams.find((r) => (r.specs?.capacity_gb || 0) >= 16 && r.price_idr <= ramTargetPrice) ||
      matchingRams[0];

    const triadCost = cpu.price_idr + mb.price_idr + ram.price_idr;
    if (triadCost > platformCap && bestTriad !== null) continue;

    let score = scoreCpuForPurpose(cpu, purpose, preferModern);
    if (preferNextGen && NEXT_GEN_SOCKETS.has(cpu.specs?.socket)) score *= 1.12;
    if ((ram.specs?.capacity_gb || 0) >= minRamGb) score += 18;
    if (ram.specs?.type === "DDR5") score += 6;
    if (triadCost > platformCap) score -= (triadCost - platformCap) / 250_000;

    if (score > bestTriadScore) {
      bestTriadScore = score;
      bestTriad = { cpu, mb, ram };
    }
  }

  if (!bestTriad) return null;

  const build = {
    ...createEmptyBuild(),
    cpu: bestTriad.cpu.id,
    motherboard: bestTriad.mb.id,
    ram: bestTriad.ram.id,
  };

  // 2. Pick Storage
  const sto = pickStorage(build, storages, components, pcBudgetIdr * (shares.storage + 0.02), purpose);
  if (!sto) return null;
  build.storage = [sto.id];

  // 3. Pick Case (tentative, will re-check against GPU length)
  const tentativeCase = pickCompatibleCase(
    build,
    cases,
    components,
    pcBudgetIdr * (shares.case + 0.02),
    preferCompact
  );
  if (!tentativeCase) return null;
  build.case = tentativeCase.id;

  // 4. Pick Cooler
  const cooler = pickCompatibleCooler(
    build,
    bestTriad.cpu,
    coolers,
    components,
    pcBudgetIdr * (shares.cooler + 0.015)
  );
  if (!cooler) return null;
  build.cooler = cooler.id;

  // 5. Pick GPU within remaining budget (reserving estimated PSU cost)
  if (!igpuWorkMode) {
    const spentSoFar = calcBuildCost(build, byId).pcTotalIdr;
    const estPsuReserve = Math.max(750_000, pcBudgetIdr * shares.psu);
    const gpuBudget = Math.max(gpus[0]?.price_idr || 0, pcBudgetIdr - spentSoFar - estPsuReserve);

    const validGpus = gpus.filter((g) => {
      if (g.price_idr > gpuBudget) return false;
      const testBuild = { ...build, gpu: g.id };
      const { issues } = checkCompatibility(testBuild, components);
      if (issues.some((i) => i.severity === "error")) return false;
      return Boolean(pickCompatiblePsu(testBuild, psus, components, true));
    });

    const modernValidGpus = preferModern ? validGpus.filter(isModernGpu) : validGpus;
    const gpuPool =
      modernValidGpus.length > 0
        ? modernValidGpus
        : validGpus.length > 0
          ? validGpus
          : gpus.filter(
              (g) => !checkCompatibility({ ...build, gpu: g.id }, components).issues.some((i) => i.severity === "error")
            );

    if (gpuPool.length > 0) {
      gpuPool.sort(
        (a, b) =>
          scoreGpuForPurpose(b, purpose, preferModern) - scoreGpuForPurpose(a, purpose, preferModern) ||
          a.price_idr - b.price_idr
      );
      build.gpu = gpuPool[0].id;
    }
  }

  // 6. Pick final compatible PSU with full headroom
  const finalPsu = pickCompatiblePsu(build, psus, components, false);
  if (!finalPsu) return null;
  build.psu = finalPsu.id;

  // 7. Budget refinement pass: trim overspend if total > pcBudgetIdr
  let guard = 0;
  while (calcBuildCost(build, byId).pcTotalIdr > pcBudgetIdr && guard < 12) {
    guard += 1;
    const over = calcBuildCost(build, byId).pcTotalIdr - pcBudgetIdr;
    let trimmed = false;

    const trimOrder = igpuWorkMode
      ? ["case", "cooler", "storage", "ram", "motherboard", "cpu"]
      : ["case", "cooler", "storage", "gpu", "ram", "motherboard", "cpu"];

    for (const slot of trimOrder) {
      const currentId = slot === "storage" ? build.storage[0] : build[slot];
      const currentComp = byId.get(currentId);
      if (!currentComp) continue;

      const slotPool =
        slot === "cpu"
          ? cpus.filter((c) => !igpuWorkMode || c.specs?.has_igpu === true)
          : slot === "gpu" && preferModern
            ? gpus.filter(isModernGpu)
            : slot === "case" && preferCompact
              ? cases.filter(isCompactCase)
              : pools[slot === "storage" ? "storages" : `${slot}s`];

      const cheaper = slotPool
        .filter((c) => c.price_idr < currentComp.price_idr)
        .sort((a, b) => b.price_idr - a.price_idr); // step down gently

      for (const alt of cheaper) {
        const candidate = slot === "storage" ? { ...build, storage: [alt.id] } : { ...build, [slot]: alt.id };
        const psuCheck = pickCompatiblePsu({ ...candidate, psu: null }, psus, components, true);
        if (!psuCheck) continue;
        candidate.psu = psuCheck.id;
        if (hasFatalOrPsuIssue(candidate, components)) continue;
        const nextCost = calcBuildCost(candidate, byId).pcTotalIdr;
        if (nextCost < calcBuildCost(build, byId).pcTotalIdr) {
          Object.assign(build, candidate);
          trimmed = true;
          if (over <= currentComp.price_idr - alt.price_idr) break;
          break;
        }
      }
      if (trimmed) break;
    }
    if (!trimmed) break;
  }

  // 8. Budget headroom upgrade pass: invest leftover budget into primary impact slot
  let upGuard = 0;
  while (pcBudgetIdr - calcBuildCost(build, byId).pcTotalIdr >= 900_000 && upGuard < 6) {
    upGuard += 1;
    const headroom = pcBudgetIdr - calcBuildCost(build, byId).pcTotalIdr;
    let upgraded = false;

    const upgradeOrder =
      purpose === "gaming"
        ? ["gpu", "cpu", "ram", "storage"]
        : purpose === "editing"
          ? ["gpu", "cpu", "ram", "storage"]
          : igpuWorkMode
            ? ["cpu", "ram", "storage"]
            : ["cpu", "gpu", "ram", "storage"];

    for (const slot of upgradeOrder) {
      if (slot === "gpu" && !build.gpu) continue;
      const currentId = slot === "storage" ? build.storage[0] : build[slot];
      const currentComp = byId.get(currentId);
      if (!currentComp) continue;

      const slotPool = pools[slot === "storage" ? "storages" : `${slot}s`];
      const better = slotPool
        .filter((c) => {
          if (c.price_idr <= currentComp.price_idr) return false;
          if (c.price_idr - currentComp.price_idr > headroom) return false;
          if (slot === "gpu") return scoreGpuForPurpose(c, purpose) > scoreGpuForPurpose(currentComp, purpose);
          if (slot === "cpu") return scoreCpuForPurpose(c, purpose, true) > scoreCpuForPurpose(currentComp, purpose, true);
          if (slot === "ram") return (c.specs?.capacity_gb || 0) > (currentComp.specs?.capacity_gb || 0);
          if (slot === "storage") return (c.specs?.capacity_gb || 0) > (currentComp.specs?.capacity_gb || 0);
          return false;
        })
        .sort((a, b) => {
          if (slot === "gpu") return scoreGpuForPurpose(b, purpose) - scoreGpuForPurpose(a, purpose);
          if (slot === "cpu") return scoreCpuForPurpose(b, purpose, true) - scoreCpuForPurpose(a, purpose, true);
          return (b.specs?.capacity_gb || 0) - (a.specs?.capacity_gb || 0);
        });

      for (const alt of better) {
        const candidate = slot === "storage" ? { ...build, storage: [alt.id] } : { ...build, [slot]: alt.id };
        const reqPsu = pickCompatiblePsu({ ...candidate, psu: null }, psus, components, false);
        if (!reqPsu) continue;
        // Keep current PSU if it still passes cleanly, otherwise upgrade PSU too
        const keepCur = !hasFatalOrPsuIssue(candidate, components);
        if (!keepCur) candidate.psu = reqPsu.id;
        if (hasFatalOrPsuIssue(candidate, components)) continue;
        if (calcBuildCost(candidate, byId).pcTotalIdr <= pcBudgetIdr) {
          Object.assign(build, candidate);
          upgraded = true;
          break;
        }
      }
      if (upgraded) break;
    }
    if (!upgraded) break;
  }

  return hasFatalOrPsuIssue(build, components) ? null : build;
}

function buildRationale(build, byId, purpose, power, airflow) {
  const rationale = [];
  const cpu = build.cpu ? byId.get(build.cpu) : null;
  const gpu = build.gpu ? byId.get(build.gpu) : null;
  const ram = build.ram ? byId.get(build.ram) : null;
  const psu = build.psu ? byId.get(build.psu) : null;
  const cs = build.case ? byId.get(build.case) : null;
  const mon = build.monitor ? byId.get(build.monitor) : null;

  if (gpu) {
    rationale.push({
      slot: "gpu",
      partId: gpu.id,
      key: purpose === "editing" ? "gpuEditing" : "gpuGaming",
      params: { vram: gpu.specs?.vram_gb || 8, chipset: gpu.specs?.chipset || gpu.name },
    });
  } else if (cpu?.specs?.has_igpu) {
    rationale.push({
      slot: "cpu",
      partId: cpu.id,
      key: "cpuIgpuWork",
      params: { cores: cpu.specs?.cores || 6, socket: cpu.specs?.socket || "" },
    });
  }

  if (cpu && gpu) {
    rationale.push({
      slot: "cpu",
      partId: cpu.id,
      key: "cpuPlatform",
      params: { cores: cpu.specs?.cores || 6, socket: cpu.specs?.socket || "" },
    });
  }

  if (ram) {
    rationale.push({
      slot: "ram",
      partId: ram.id,
      key: "ramCapacity",
      params: { gb: ram.specs?.capacity_gb || 16, type: ram.specs?.type || "DDR4" },
    });
  }

  if (psu) {
    rationale.push({
      slot: "psu",
      partId: psu.id,
      key: "psuHeadroom",
      params: { watts: psu.specs?.wattage || 550, rec: power.recommended_psu_w || 450 },
    });
  }

  if (cs && airflow?.hasCase) {
    rationale.push({
      slot: "case",
      partId: cs.id,
      key: "caseAirflow",
      params: { rating: airflow.rating || "okay", score: airflow.score || 60 },
    });
  }

  if (mon) {
    rationale.push({
      slot: "monitor",
      partId: mon.id,
      key: "monitorMatch",
      params: { res: String(mon.specs?.resolution || "1080p").toUpperCase(), hz: mon.specs?.refresh_hz || 144 },
    });
  }

  return rationale;
}

/**
 * Generates a deterministic, 100%-compatible PC build (and optional monitor)
 * tailored to `budgetIdr`, `purpose`, and `preferCompact`.
 */
export function generateBudgetBuild(
  {
    budgetIdr = 15_000_000,
    purpose = "gaming",
    includeMonitor = false,
    preferCompact = false,
    lang = "id",
  } = {},
  db
) {
  const safeLang = lang === "en" ? "en" : "id";
  const safePurpose = AUTO_BUILD_PURPOSES.includes(purpose) ? purpose : "gaming";
  const safeBudget =
    typeof budgetIdr === "number" && Number.isFinite(budgetIdr) && budgetIdr > 0
      ? Math.round(budgetIdr)
      : 15_000_000;

  const components = getComponentsList(db);
  const byId = indexById(components);

  const pools = {
    cpus: getPricedByCategory(components, "cpu"),
    mbs: getPricedByCategory(components, "motherboard"),
    rams: getPricedByCategory(components, "ram"),
    gpus: getPricedByCategory(components, "gpu").filter((g) => g.market_tier !== "legacy"),
    storages: getPricedByCategory(components, "storage"),
    psus: getPricedByCategory(components, "psu"),
    cases: getPricedByCategory(components, "case"),
    coolers: getPricedByCategory(components, "cooler"),
    monitors: getPricedByCategory(components, "monitor"),
  };

  const wantMonitor = Boolean(includeMonitor) && pools.monitors.length > 0;
  const minViable = findCheapestCompatibleBuild(
    { purpose: safePurpose, includeMonitor: wantMonitor, preferCompact: Boolean(preferCompact) },
    pools,
    components,
    byId
  );

  if (!minViable) {
    return {
      ok: false,
      withinBudget: false,
      underMinimum: true,
      budgetIdr: safeBudget,
      minBudgetIdr: 0,
      shortfallIdr: 0,
      totalIdr: 0,
      pcTotalIdr: 0,
      monitorTotalIdr: 0,
      remainingIdr: 0,
      purpose: safePurpose,
      includeMonitor: wantMonitor,
      preferCompact: Boolean(preferCompact),
      targetResolution: "1080p",
      build: createEmptyBuild(),
      issues: [],
      power: estimatePower(createEmptyBuild(), components),
      fps: estimateFps(createEmptyBuild(), components),
      airflow: estimateAirflow(createEmptyBuild(), components),
      rationale: [],
    };
  }

  let selectedBuild = null;
  let underMinimum = safeBudget < minViable.totalIdr;

  if (underMinimum) {
    selectedBuild = minViable.build;
  } else {
    const monitorShare = wantMonitor
      ? safeBudget >= 35_000_000
        ? 0.2
        : safeBudget >= 20_000_000
          ? 0.17
          : 0.16
      : 0;
    const minMonPrice = wantMonitor ? pools.monitors[0].price_idr : 0;
    const reservedMon = wantMonitor ? Math.max(minMonPrice, Math.round(safeBudget * monitorShare)) : 0;
    const pcBudgetIdr = Math.max(minViable.totalIdr - minMonPrice, safeBudget - reservedMon);

    selectedBuild = assembleForBudget(
      { pcBudgetIdr, purpose: safePurpose, preferCompact: Boolean(preferCompact) },
      pools,
      components,
      byId
    );

    if (!selectedBuild) {
      selectedBuild = { ...minViable.build };
      if (!wantMonitor) delete selectedBuild.monitor;
    } else if (wantMonitor) {
      const pcCost = calcBuildCost(selectedBuild, byId).pcTotalIdr;
      const monAllowance = Math.max(minMonPrice, safeBudget - pcCost);
      const mon = pickMonitorForBuild(selectedBuild, pools.monitors, byId, monAllowance, safePurpose);
      if (mon) selectedBuild.monitor = mon.id;
    }

    // Safety fallback if somehow slightly over budget
    if (calcBuildCost(selectedBuild, byId).totalIdr > safeBudget) {
      if (minViable.totalIdr <= safeBudget) {
        selectedBuild = minViable.build;
      } else {
        underMinimum = true;
      }
    }
  }

  const costs = calcBuildCost(selectedBuild, byId);
  const { issues } = checkCompatibility(selectedBuild, components, { lang: safeLang });
  const power = estimatePower(selectedBuild, components);
  const airflow = estimateAirflow(selectedBuild, components);

  const monComp = selectedBuild.monitor ? byId.get(selectedBuild.monitor) : null;
  const gpuComp = selectedBuild.gpu ? byId.get(selectedBuild.gpu) : null;
  const targetResolution =
    monComp?.specs?.resolution ||
    (gpuComp && getGpuScore(gpuComp) >= 210
      ? "4k"
      : gpuComp && getGpuScore(gpuComp) >= 135
        ? "1440p"
        : "1080p");

  const fps = estimateFps(selectedBuild, components, {
    resolution: targetResolution,
    quality: "high",
  });

  const withinBudget = costs.totalIdr <= safeBudget;
  return {
    ok: true,
    withinBudget,
    underMinimum: !withinBudget,
    budgetIdr: safeBudget,
    minBudgetIdr: minViable.totalIdr,
    shortfallIdr: withinBudget ? 0 : costs.totalIdr - safeBudget,
    totalIdr: costs.totalIdr,
    pcTotalIdr: costs.pcTotalIdr,
    monitorTotalIdr: costs.monitorTotalIdr,
    remainingIdr: Math.max(0, safeBudget - costs.totalIdr),
    purpose: safePurpose,
    includeMonitor: Boolean(selectedBuild.monitor),
    preferCompact: Boolean(preferCompact),
    targetResolution,
    build: selectedBuild,
    issues,
    power,
    fps,
    airflow,
    rationale: buildRationale(selectedBuild, byId, safePurpose, power, airflow),
  };
}
