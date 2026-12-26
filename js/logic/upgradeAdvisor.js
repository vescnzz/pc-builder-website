/**
 * Pure Smart Upgrade Advisor Engine (aPart City v4.2).
 *
 * Evaluates single-part upgrades (GPU, CPU, RAM, Storage) and smart paired
 * upgrades (GPU + higher-wattage PSU when Rule 9 would otherwise block)
 * strictly validated through checkCompatibility(), estimatePower(), and estimateFps().
 *
 * Pure ES module with zero DOM or browser global access.
 */

import { MAX_STORAGE_ITEMS, createEmptyBuild } from "./constants.js";
import { checkCompatibility } from "./compatibility.js";
import { estimatePower } from "./power.js";
import {
  FPS_RESOLUTIONS,
  FPS_QUALITIES,
  estimateFps,
  getGpuScore,
  getCpuScore,
} from "./fps.js";

export const QUICK_UPGRADE_BUDGETS_IDR = Object.freeze([
  2_000_000,
  4_000_000,
  7_000_000,
  12_000_000,
  20_000_000,
]);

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

function cloneBuild(raw) {
  const base = createEmptyBuild();
  if (!raw || typeof raw !== "object") return base;
  const next = {
    ...base,
    cpu: typeof raw.cpu === "string" ? raw.cpu : null,
    motherboard: typeof raw.motherboard === "string" ? raw.motherboard : null,
    ram: typeof raw.ram === "string" ? raw.ram : null,
    gpu: typeof raw.gpu === "string" ? raw.gpu : null,
    storage: Array.isArray(raw.storage) ? [...raw.storage] : [],
    psu: typeof raw.psu === "string" ? raw.psu : null,
    case: typeof raw.case === "string" ? raw.case : null,
    cooler: typeof raw.cooler === "string" ? raw.cooler : null,
  };
  if (typeof raw.monitor === "string" && raw.monitor.length > 0) {
    next.monitor = raw.monitor;
  }
  return next;
}

function findUpgradePsu(candidateBuild, currentPsu, psus, components) {
  const power = estimatePower(candidateBuild, components);
  const minWatts = Math.max(550, power.recommended_psu_w || 550);
  const curWatts = currentPsu?.specs?.wattage || 0;

  const valid = psus
    .filter((psu) => {
      if ((psu.specs?.wattage || 0) < minWatts) return false;
      if (currentPsu && psu.id === currentPsu.id) return false;
      if ((psu.specs?.wattage || 0) <= curWatts && currentPsu) return false;
      const test = { ...candidateBuild, psu: psu.id };
      const { issues } = checkCompatibility(test, components);
      return !issues.some((i) => i.severity === "error" || i.id === "psu-wattage-low-headroom");
    })
    .sort((a, b) => a.price_idr - b.price_idr || a.id.localeCompare(b.id));

  return valid[0] || null;
}

function computeNewErrors(baselineIssues, nextIssues) {
  const baseIds = new Set(
    baselineIssues
      .filter((i) => i.severity === "error")
      .map((i) => `${i.id}:${(i.parts || []).join(",")}`)
  );
  return nextIssues.filter(
    (i) => i.severity === "error" && !baseIds.has(`${i.id}:${(i.parts || []).join(",")}`)
  );
}

/**
 * Recommends top compatible upgrades for an existing PC build within `upgradeBudgetIdr`.
 */
export function recommendUpgrades(
  {
    build,
    upgradeBudgetIdr = 6_000_000,
    resolution = "1080p",
    quality = "high",
    purpose = "gaming",
    maxResults = 3,
    lang = "id",
  } = {},
  db
) {
  const safeLang = lang === "en" ? "en" : "id";
  const safeBuild = cloneBuild(build);
  const safeRes = FPS_RESOLUTIONS.includes(resolution) ? resolution : "1080p";
  const safeQual = FPS_QUALITIES.includes(quality) ? quality : "high";
  const safePurpose = ["gaming", "editing", "work"].includes(purpose) ? purpose : "gaming";
  const safeBudget =
    typeof upgradeBudgetIdr === "number" && Number.isFinite(upgradeBudgetIdr) && upgradeBudgetIdr > 0
      ? Math.round(upgradeBudgetIdr)
      : 6_000_000;

  const components = getComponentsList(db);
  const byId = buildIndex(components);

  const curCpu = safeBuild.cpu ? byId.get(safeBuild.cpu) : null;
  const curGpu = safeBuild.gpu ? byId.get(safeBuild.gpu) : null;
  const curRam = safeBuild.ram ? byId.get(safeBuild.ram) : null;
  const curPsu = safeBuild.psu ? byId.get(safeBuild.psu) : null;
  const curStorages = (safeBuild.storage || []).map((id) => byId.get(id)).filter(Boolean);

  if (!curCpu && !curGpu && !curRam && curStorages.length === 0) {
    return {
      ready: false,
      reason: "empty-build",
      upgradeBudgetIdr: safeBudget,
      resolution: safeRes,
      quality: safeQual,
      purpose: safePurpose,
      baseline: null,
      recommendations: [],
    };
  }

  const baselineCompat = checkCompatibility(safeBuild, components, { lang: safeLang });
  const baselinePower = estimatePower(safeBuild, components);
  const baselineFps = estimateFps(safeBuild, components, {
    resolution: safeRes,
    quality: safeQual,
  });

  const baseFpsAvg = baselineFps.ready ? baselineFps.averageFps : 0;
  const baseBottleneck = baselineFps.ready ? baselineFps.bottleneck : "balanced";

  const priced = (cat) =>
    components
      .filter(
        (c) =>
          c &&
          c.category === cat &&
          typeof c.price_idr === "number" &&
          Number.isFinite(c.price_idr) &&
          c.price_idr > 0
      )
      .sort((a, b) => a.price_idr - b.price_idr || a.id.localeCompare(b.id));

  const gpus = priced("gpu");
  const cpus = priced("cpu");
  const rams = priced("ram");
  const storages = priced("storage");
  const psus = priced("psu");

  const rawCandidates = [];

  // 1. GPU Upgrades (single GPU or paired GPU + PSU when Rule 9 needs higher wattage)
  if (curCpu) {
    const curGpuScore = curGpu ? getGpuScore(curGpu) : 22;
    const curVram = curGpu?.specs?.vram_gb || 0;

    for (const gpu of gpus) {
      if (curGpu && gpu.id === curGpu.id) continue;
      if (gpu.market_tier === "legacy") continue;
      if (safePurpose === "gaming" && gpu.specs?.workstation === true) continue;

      const candGpuScore = getGpuScore(gpu);
      const candVram = gpu.specs?.vram_gb || 0;
      const meaningfullyBetter =
        candGpuScore >= curGpuScore + 14 ||
        (safePurpose === "editing" && candVram >= curVram + 4 && candGpuScore >= curGpuScore);
      if (!meaningfullyBetter) continue;
      if (gpu.price_idr > safeBudget) continue;

      let nextBuild = { ...safeBuild, gpu: gpu.id };
      let pairedPsu = null;
      let costIdr = gpu.price_idr;

      let nextCompat = checkCompatibility(nextBuild, components, { lang: safeLang });
      let newErrors = computeNewErrors(baselineCompat.issues, nextCompat.issues);
      const hasPsuLowHeadroom = nextCompat.issues.some((i) => i.id === "psu-wattage-low-headroom");
      const onlyPsuIssue =
        newErrors.every((i) => i.id === "psu-wattage-insufficient") &&
        (newErrors.length > 0 || hasPsuLowHeadroom);

      if (curPsu && onlyPsuIssue) {
        const replacementPsu = findUpgradePsu(nextBuild, curPsu, psus, components);
        if (replacementPsu && gpu.price_idr + replacementPsu.price_idr <= safeBudget) {
          pairedPsu = replacementPsu;
          costIdr = gpu.price_idr + replacementPsu.price_idr;
          nextBuild = { ...nextBuild, psu: replacementPsu.id };
          nextCompat = checkCompatibility(nextBuild, components, { lang: safeLang });
          newErrors = computeNewErrors(baselineCompat.issues, nextCompat.issues);
        } else {
          // Do not recommend a GPU that leaves the current PSU overloaded or under headroom
          continue;
        }
      }

      if (newErrors.length > 0) continue;

      const nextFps = estimateFps(nextBuild, components, {
        resolution: safeRes,
        quality: safeQual,
      });
      const fpsAfter = nextFps.ready ? nextFps.averageFps : baseFpsAvg;
      const fpsDelta = Math.max(0, fpsAfter - baseFpsAvg);
      const fpsDeltaPct = baseFpsAvg > 0 ? Math.round((fpsDelta / baseFpsAvg) * 100) : fpsDelta > 0 ? 100 : 0;
      const fpsPerMillion = Math.round((fpsDelta / (costIdr / 1_000_000)) * 100) / 100;

      if (fpsDelta <= 2 && !(safePurpose === "editing" && candVram >= curVram + 4)) continue;

      const bottleneckBonus = baseBottleneck === "gpu-bound" ? 1.25 : 1.0;
      const vramBonus = safePurpose === "editing" && candVram > curVram ? (candVram - curVram) * 4 : 0;
      const rankScore = (fpsDelta * 1.4 + fpsPerMillion * 3.2 + vramBonus) * bottleneckBonus;

      const changes = [{ category: "gpu", fromId: safeBuild.gpu, toId: gpu.id, priceIdr: gpu.price_idr }];
      if (pairedPsu) {
        changes.push({
          category: "psu",
          fromId: safeBuild.psu,
          toId: pairedPsu.id,
          priceIdr: pairedPsu.price_idr,
        });
      }

      rawCandidates.push({
        id: pairedPsu ? `upg-gpu-psu-${gpu.id}` : `upg-gpu-${gpu.id}`,
        dedupeKey: `gpu:${String(gpu.specs?.chipset || gpu.name).toLowerCase()}:${candVram}:${Boolean(pairedPsu)}`,
        kind: pairedPsu ? "paired" : "single",
        categories: pairedPsu ? ["gpu", "psu"] : ["gpu"],
        changes,
        costIdr,
        nextBuild,
        fpsBefore: baseFpsAvg,
        fpsAfter,
        fpsDelta,
        fpsDeltaPct,
        fpsPerMillion,
        bottleneckBefore: baseBottleneck,
        bottleneckAfter: nextFps.ready ? nextFps.bottleneck : baseBottleneck,
        warnings: nextCompat.issues.filter((i) => i.severity === "warning").map((i) => i.message),
        rankScore,
        reasonKey: pairedPsu ? "gpuPairedPsu" : curGpu ? "gpuUpgrade" : "addFirstGpu",
        reasonParams: {
          fpsDelta,
          fpsDeltaPct,
          vram: candVram,
          psuWatts: pairedPsu?.specs?.wattage || 0,
        },
      });
    }
  }

  // 2. CPU Upgrades (same-socket drop-in upgrade)
  if (curCpu) {
    const curCpuScore = getCpuScore(curCpu);
    const curCores = curCpu.specs?.cores || 6;

    for (const cpu of cpus) {
      if (cpu.id === curCpu.id) continue;
      if (cpu.specs?.socket !== curCpu.specs?.socket) continue;
      if (cpu.price_idr > safeBudget) continue;

      const candCpuScore = getCpuScore(cpu);
      const candCores = cpu.specs?.cores || 6;
      const better =
        candCpuScore >= curCpuScore + 12 ||
        ((safePurpose === "editing" || safePurpose === "work") && candCores >= curCores + 2);
      if (!better) continue;

      let nextBuild = { ...safeBuild, cpu: cpu.id };
      let pairedPsu = null;
      let costIdr = cpu.price_idr;
      let nextCompat = checkCompatibility(nextBuild, components, { lang: safeLang });
      let newErrors = computeNewErrors(baselineCompat.issues, nextCompat.issues);
      const hasCpuPsuLow = nextCompat.issues.some((i) => i.id === "psu-wattage-low-headroom");
      const onlyCpuPsuIssue =
        newErrors.every((i) => i.id === "psu-wattage-insufficient") &&
        (newErrors.length > 0 || hasCpuPsuLow);

      if (curPsu && onlyCpuPsuIssue) {
        const replacementPsu = findUpgradePsu(nextBuild, curPsu, psus, components);
        if (replacementPsu && cpu.price_idr + replacementPsu.price_idr <= safeBudget) {
          pairedPsu = replacementPsu;
          costIdr = cpu.price_idr + replacementPsu.price_idr;
          nextBuild = { ...nextBuild, psu: replacementPsu.id };
          nextCompat = checkCompatibility(nextBuild, components, { lang: safeLang });
          newErrors = computeNewErrors(baselineCompat.issues, nextCompat.issues);
        } else {
          continue;
        }
      }
      if (newErrors.length > 0) continue;

      const nextFps = estimateFps(nextBuild, components, {
        resolution: safeRes,
        quality: safeQual,
      });
      const fpsAfter = nextFps.ready ? nextFps.averageFps : baseFpsAvg;
      const fpsDelta = Math.max(0, fpsAfter - baseFpsAvg);
      const fpsDeltaPct = baseFpsAvg > 0 ? Math.round((fpsDelta / baseFpsAvg) * 100) : 0;
      const fpsPerMillion = Math.round((fpsDelta / (costIdr / 1_000_000)) * 100) / 100;

      const coreGain = Math.max(0, candCores - curCores);
      const multiThreadBonus =
        safePurpose === "editing" || safePurpose === "work" ? coreGain * 14 : coreGain * 2;
      const bottleneckBonus = baseBottleneck === "cpu-bound" ? 1.4 : 1.0;

      if (fpsDelta <= 1 && multiThreadBonus < 20) continue;

      const rankScore = (fpsDelta * 1.45 + fpsPerMillion * 3.0 + multiThreadBonus) * bottleneckBonus;
      const changes = [{ category: "cpu", fromId: safeBuild.cpu, toId: cpu.id, priceIdr: cpu.price_idr }];
      if (pairedPsu) {
        changes.push({
          category: "psu",
          fromId: safeBuild.psu,
          toId: pairedPsu.id,
          priceIdr: pairedPsu.price_idr,
        });
      }

      rawCandidates.push({
        id: pairedPsu ? `upg-cpu-psu-${cpu.id}` : `upg-cpu-${cpu.id}`,
        dedupeKey: `cpu:${cpu.id}`,
        kind: pairedPsu ? "paired" : "single",
        categories: pairedPsu ? ["cpu", "psu"] : ["cpu"],
        changes,
        costIdr,
        nextBuild,
        fpsBefore: baseFpsAvg,
        fpsAfter,
        fpsDelta,
        fpsDeltaPct,
        fpsPerMillion,
        bottleneckBefore: baseBottleneck,
        bottleneckAfter: nextFps.ready ? nextFps.bottleneck : baseBottleneck,
        warnings: nextCompat.issues.filter((i) => i.severity === "warning").map((i) => i.message),
        rankScore,
        reasonKey:
          baseBottleneck === "cpu-bound"
            ? "cpuBottleneckFix"
            : candCores > curCores
              ? "cpuMultiCore"
              : "cpuGamingCache",
        reasonParams: {
          fpsDelta,
          fpsDeltaPct,
          cores: candCores,
          socket: cpu.specs?.socket || "",
        },
      });
    }
  }

  // 3. RAM Capacity Upgrade (when < 32GB for editing/work or < 16GB for gaming)
  if (curRam) {
    const curCap = curRam.specs?.capacity_gb || 0;
    const targetCap = safePurpose === "editing" || safePurpose === "work" ? 32 : 16;
    if (curCap < targetCap) {
      const betterRam = rams.find((r) => {
        if (r.price_idr > safeBudget) return false;
        if ((r.specs?.capacity_gb || 0) <= curCap) return false;
        const nextBuild = { ...safeBuild, ram: r.id };
        const nextCompat = checkCompatibility(nextBuild, components);
        return computeNewErrors(baselineCompat.issues, nextCompat.issues).length === 0;
      });
      if (betterRam) {
        const nextBuild = { ...safeBuild, ram: betterRam.id };
        const nextCompat = checkCompatibility(nextBuild, components, { lang: safeLang });
        const nextFps = estimateFps(nextBuild, components, {
          resolution: safeRes,
          quality: safeQual,
        });
        const fpsAfter = nextFps.ready ? nextFps.averageFps : baseFpsAvg;
        const fpsDelta = Math.max(0, fpsAfter - baseFpsAvg);
        const fpsDeltaPct = baseFpsAvg > 0 ? Math.round((fpsDelta / baseFpsAvg) * 100) : 0;
        const fpsPerMillion = Math.round((fpsDelta / (betterRam.price_idr / 1_000_000)) * 100) / 100;
        const capBoostScore = curCap < 16 ? 55 : safePurpose === "editing" ? 45 : 30;

        rawCandidates.push({
          id: `upg-ram-${betterRam.id}`,
          dedupeKey: `ram:${betterRam.specs?.capacity_gb}`,
          kind: "single",
          categories: ["ram"],
          changes: [{ category: "ram", fromId: safeBuild.ram, toId: betterRam.id, priceIdr: betterRam.price_idr }],
          costIdr: betterRam.price_idr,
          nextBuild,
          fpsBefore: baseFpsAvg,
          fpsAfter,
          fpsDelta,
          fpsDeltaPct,
          fpsPerMillion,
          bottleneckBefore: baseBottleneck,
          bottleneckAfter: nextFps.ready ? nextFps.bottleneck : baseBottleneck,
          warnings: nextCompat.issues.filter((i) => i.severity === "warning").map((i) => i.message),
          rankScore: capBoostScore + fpsDelta * 1.5,
          reasonKey: "ramHeadroom",
          reasonParams: { fromGb: curCap, toGb: betterRam.specs?.capacity_gb || 32 },
        });
      }
    }
  }

  // 4. Storage NVMe Upgrade (when no NVMe SSD exists yet and slot is available)
  const hasNvme = curStorages.some((s) => s.specs?.interface === "M.2");
  if (!hasNvme && safeBuild.storage.length < MAX_STORAGE_ITEMS) {
    const nvme = storages.find((s) => {
      if (s.specs?.interface !== "M.2") return false;
      if ((s.specs?.capacity_gb || 0) < 500) return false;
      if (s.price_idr > safeBudget) return false;
      const nextBuild = { ...safeBuild, storage: [...safeBuild.storage, s.id] };
      const nextCompat = checkCompatibility(nextBuild, components);
      return computeNewErrors(baselineCompat.issues, nextCompat.issues).length === 0;
    });
    if (nvme) {
      const nextBuild = { ...safeBuild, storage: [...safeBuild.storage, nvme.id] };
      const nextCompat = checkCompatibility(nextBuild, components, { lang: safeLang });
      rawCandidates.push({
        id: `upg-sto-${nvme.id}`,
        dedupeKey: "storage:nvme",
        kind: "single",
        categories: ["storage"],
        changes: [{ category: "storage", fromId: null, toId: nvme.id, priceIdr: nvme.price_idr }],
        costIdr: nvme.price_idr,
        nextBuild,
        fpsBefore: baseFpsAvg,
        fpsAfter: baseFpsAvg,
        fpsDelta: 0,
        fpsDeltaPct: 0,
        fpsPerMillion: 0,
        bottleneckBefore: baseBottleneck,
        bottleneckAfter: baseBottleneck,
        warnings: nextCompat.issues.filter((i) => i.severity === "warning").map((i) => i.message),
        rankScore: 28,
        reasonKey: "storageNvme",
        reasonParams: { gb: nvme.specs?.capacity_gb || 1000 },
      });
    }
  }

  // Deduplicate by dedupeKey keeping highest rankScore, then pick diverse top N
  rawCandidates.sort((a, b) => b.rankScore - a.rankScore || a.costIdr - b.costIdr || a.id.localeCompare(b.id));
  const seenKeys = new Set();
  const deduped = [];
  for (const cand of rawCandidates) {
    if (seenKeys.has(cand.dedupeKey)) continue;
    seenKeys.add(cand.dedupeKey);
    deduped.push(cand);
  }

  const recommendations = deduped.slice(0, Math.max(1, maxResults)).map((rec, idx) => ({
    ...rec,
    rank: idx + 1,
  }));

  return {
    ready: true,
    reason: recommendations.length > 0 ? null : "no-upgrade-in-budget",
    upgradeBudgetIdr: safeBudget,
    resolution: safeRes,
    quality: safeQual,
    purpose: safePurpose,
    baseline: {
      fps: baselineFps,
      power: baselinePower,
      bottleneck: baseBottleneck,
      issues: baselineCompat.issues,
    },
    recommendations,
  };
}
