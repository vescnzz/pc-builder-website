import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createEmptyBuild } from "../js/logic/constants.js";
import { checkCompatibility } from "../js/logic/compatibility.js";
import { mergeCatalogDatabases } from "../js/data/catalogLoader.js";
import {
  AUTO_BUILD_PURPOSES,
  QUICK_BUDGET_PRESETS_IDR,
  generateBudgetBuild,
} from "../js/logic/autoBuilder.js";
import { recommendUpgrades } from "../js/logic/upgradeAdvisor.js";
import { compareBuilds } from "../js/logic/compare.js";
import { ONBOARDING_PRESETS } from "../js/ui/presets.js";

const CORE_DB = JSON.parse(
  readFileSync(new URL("../data/parts-core.json", import.meta.url), "utf8")
);
const MONITORS_DB = JSON.parse(
  readFileSync(new URL("../data/monitors.json", import.meta.url), "utf8")
);
const FULL_DB = mergeCatalogDatabases(CORE_DB, MONITORS_DB);
const BY_ID = new Map(FULL_DB.components.map((c) => [c.id, c]));

describe("js/logic/autoBuilder.js - Budget-First Auto-Builder", () => {
  it("generates 100%-compatible gaming rigs within budget across multiple tiers", () => {
    assert.deepEqual(AUTO_BUILD_PURPOSES, ["gaming", "editing", "work"]);
    assert.equal(QUICK_BUDGET_PRESETS_IDR.length, 5);

    for (const budget of [12_000_000, 18_000_000, 25_000_000, 40_000_000]) {
      const res = generateBudgetBuild({ budgetIdr: budget, purpose: "gaming" }, FULL_DB);
      assert.equal(res.ok, true, `gaming ${budget} should succeed`);
      assert.equal(res.withinBudget, true, `gaming ${budget}: total ${res.totalIdr} > ${budget}`);
      assert.equal(res.underMinimum, false);
      assert.ok(res.totalIdr <= budget);
      assert.equal(
        res.issues.filter((i) => i.severity === "error" || i.id === "psu-wattage-low-headroom").length,
        0,
        `gaming ${budget} has compat/PSU issues: ${JSON.stringify(res.issues)}`
      );
      assert.equal(res.fps.ready, true);
      assert.ok(res.rationale.length >= 4);
    }
  });

  it("handles work iGPU rigs, editing rigs, compact SFF cases, and included monitors cleanly", () => {
    const workRig = generateBudgetBuild({ budgetIdr: 10_000_000, purpose: "work" }, FULL_DB);
    assert.equal(workRig.ok, true);
    assert.equal(workRig.withinBudget, true);
    assert.equal(workRig.build.gpu, null, "10M work rig should use iGPU");
    assert.equal(workRig.issues.length, 0, `work rig issues: ${JSON.stringify(workRig.issues)}`);

    const editRig = generateBudgetBuild({ budgetIdr: 22_000_000, purpose: "editing" }, FULL_DB);
    assert.equal(editRig.ok, true);
    assert.equal(editRig.withinBudget, true);
    assert.equal(editRig.issues.filter((i) => i.severity === "error").length, 0);

    // 12M Editing rig must pick a modern DX12 Ultimate GPU instead of a 2016 legacy fallback
    const edit12 = generateBudgetBuild({ budgetIdr: 12_000_000, purpose: "editing", lang: "en" }, FULL_DB);
    assert.equal(edit12.ok, true);
    assert.equal(edit12.withinBudget, true);
    assert.equal(edit12.issues.filter((i) => i.severity === "error" || i.id === "psu-wattage-low-headroom").length, 0);
    const edit12Gpu = BY_ID.get(edit12.build.gpu);
    assert.ok(edit12Gpu, "12M editing rig should include a discrete GPU");
    assert.ok(
      !/gtx\s*10\d{2}|rx\s*5[789]0/i.test(`${edit12Gpu.specs?.chipset || ""} ${edit12Gpu.name}`),
      `12M editing rig should pick a modern GPU, got ${edit12Gpu.id}`
    );

    const compactRig = generateBudgetBuild(
      { budgetIdr: 18_000_000, purpose: "gaming", preferCompact: true },
      FULL_DB
    );
    assert.equal(compactRig.ok, true);
    assert.equal(compactRig.withinBudget, true);
    const chosenCase = BY_ID.get(compactRig.build.case);
    assert.ok(
      chosenCase && (chosenCase.specs.style === "mini" || chosenCase.specs.style === "cube"),
      `Expected compact case, got ${chosenCase?.id}`
    );
    assert.equal(compactRig.issues.filter((i) => i.severity === "error").length, 0);

    const withMonitor = generateBudgetBuild(
      { budgetIdr: 18_000_000, purpose: "gaming", includeMonitor: true },
      FULL_DB
    );
    assert.equal(withMonitor.ok, true);
    assert.equal(withMonitor.withinBudget, true);
    assert.equal(withMonitor.includeMonitor, true);
    assert.ok(typeof withMonitor.build.monitor === "string" && withMonitor.build.monitor.startsWith("mon-"));
    assert.ok(withMonitor.totalIdr <= 18_000_000);
  });

  it("handles below-minimum budgets honestly by returning minimum viable compatible build + shortfall", () => {
    const tight = generateBudgetBuild({ budgetIdr: 3_000_000, purpose: "gaming" }, FULL_DB);
    assert.equal(tight.ok, true);
    assert.equal(tight.withinBudget, false);
    assert.equal(tight.underMinimum, true);
    assert.ok(tight.minBudgetIdr > 3_000_000);
    assert.equal(tight.shortfallIdr, tight.totalIdr - 3_000_000);
    assert.equal(tight.issues.filter((i) => i.severity === "error").length, 0);
  });
});

describe("js/logic/upgradeAdvisor.js - Smart Upgrade Advisor", () => {
  it("rejects empty builds cleanly and recommends valid positive-FPS upgrades for gaming & iGPU rigs", () => {
    const empty = recommendUpgrades({ build: createEmptyBuild(), upgradeBudgetIdr: 5_000_000 }, FULL_DB);
    assert.equal(empty.ready, false);
    assert.equal(empty.reason, "empty-build");

    const budgetPreset = ONBOARDING_PRESETS.find((p) => p.id === "gaming-budget").build;
    const upg = recommendUpgrades(
      { build: budgetPreset, upgradeBudgetIdr: 8_000_000, resolution: "1080p", purpose: "gaming" },
      FULL_DB
    );
    assert.equal(upg.ready, true);
    assert.ok(upg.recommendations.length >= 1 && upg.recommendations.length <= 3);
    for (const rec of upg.recommendations) {
      assert.ok(rec.costIdr <= 8_000_000);
      assert.ok(rec.fpsDelta > 0);
      const compat = checkCompatibility(rec.nextBuild, FULL_DB);
      assert.equal(compat.issues.filter((i) => i.severity === "error").length, 0);
    }

    const workIgpu = ONBOARDING_PRESETS.find((p) => p.id === "work-budget").build;
    const igpuUpg = recommendUpgrades(
      { build: workIgpu, upgradeBudgetIdr: 6_000_000, resolution: "1080p", purpose: "gaming" },
      FULL_DB
    );
    assert.equal(igpuUpg.ready, true);
    assert.ok(igpuUpg.recommendations.length >= 1);
    assert.ok(
      igpuUpg.recommendations.some((r) => r.categories.includes("gpu") && r.fpsDelta >= 20),
      "iGPU rig should recommend adding a discrete GPU"
    );
  });

  it("pairs GPU + PSU upgrades automatically when current PSU fails Rule 9 and respects SFF SFX rules", () => {
    const weakPsuRig = {
      ...ONBOARDING_PRESETS.find((p) => p.id === "gaming-budget").build,
      psu: "psu-corsair-cv450",
    };
    const pairedRes = recommendUpgrades(
      { build: weakPsuRig, upgradeBudgetIdr: 18_000_000, resolution: "1440p", purpose: "gaming" },
      FULL_DB
    );
    assert.equal(pairedRes.ready, true);
    assert.ok(
      pairedRes.recommendations.some((r) => r.kind === "paired" && r.categories.includes("psu")),
      "Should offer paired GPU + PSU upgrade when 450W PSU is insufficient"
    );
    for (const rec of pairedRes.recommendations) {
      const compat = checkCompatibility(rec.nextBuild, FULL_DB);
      assert.equal(compat.issues.filter((i) => i.severity === "error").length, 0);
    }

    // SFF Terra case must never pair an ATX PSU or oversized GPU
    const sffRig = {
      ...createEmptyBuild(),
      cpu: "cpu-amd-ryzen-5-7600",
      motherboard: "mb-asrock-a620i-lightning-wifi",
      ram: "ram-kingston-fury-beast-32gb-ddr5-5600",
      gpu: "gpu-asrock-rx-6600-challenger-d",
      storage: ["sto-wd-sn580-1tb"],
      psu: "psu-fsp-dagger-pro-650w-sfx",
      case: "case-fractal-design-terra",
      cooler: "cool-noctua-nh-l12s",
    };
    const sffUpg = recommendUpgrades(
      { build: sffRig, upgradeBudgetIdr: 15_000_000, resolution: "1440p", purpose: "gaming" },
      FULL_DB
    );
    assert.equal(sffUpg.ready, true);
    for (const rec of sffUpg.recommendations) {
      const compat = checkCompatibility(rec.nextBuild, FULL_DB);
      assert.equal(compat.issues.filter((i) => i.severity === "error").length, 0);
      const psuComp = BY_ID.get(rec.nextBuild.psu);
      assert.equal(psuComp.specs.form_factor, "SFX");
    }

    const tinyBudget = recommendUpgrades(
      { build: weakPsuRig, upgradeBudgetIdr: 300_000, resolution: "1080p", purpose: "gaming" },
      FULL_DB
    );
    assert.equal(tinyBudget.ready, true);
    assert.equal(tinyBudget.recommendations.length, 0);
    assert.equal(tinyBudget.reason, "no-upgrade-in-budget");
  });
});

describe("js/logic/compare.js - Side-by-Side Build Comparison", () => {
  it("computes accurate price, power, airflow, 16-game FPS, and per-slot diffs", () => {
    const budget = ONBOARDING_PRESETS.find((p) => p.id === "gaming-budget").build;
    const high = {
      ...ONBOARDING_PRESETS.find((p) => p.id === "gaming-high").build,
      monitor: "mon-xiaomi-g27qi-27-qhd-180",
    };

    const diff = compareBuilds(budget, high, FULL_DB, { resolution: "1440p", quality: "high" });
    assert.ok(diff.price.deltaIdr > 0);
    assert.equal(diff.price.winner, "a");
    assert.equal(diff.fps.readyA, true);
    assert.equal(diff.fps.readyB, true);
    assert.ok(diff.fps.deltaAvg > 50);
    assert.equal(diff.fps.winner, "b");
    assert.equal(diff.fps.games.length, 16);
    assert.ok(diff.power.deltaWatts > 0);
    assert.equal(diff.slots.length, 9);
    assert.ok(diff.summary.changedSlotCount >= 6);
    const monSlot = diff.slots.find((s) => s.category === "monitor");
    assert.equal(monSlot.changed, true);
    assert.equal(monSlot.partA, null);
    assert.equal(monSlot.partB.id, "mon-xiaomi-g27qi-27-qhd-180");

    const same = compareBuilds(budget, budget, FULL_DB, { resolution: "1080p", quality: "high" });
    assert.equal(same.price.deltaIdr, 0);
    assert.equal(same.price.winner, "tie");
    assert.equal(same.fps.deltaAvg, 0);
    assert.equal(same.fps.winner, "tie");
    assert.equal(same.summary.changedSlotCount, 0);
  });
});
