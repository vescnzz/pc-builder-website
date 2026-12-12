import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  MAX_STORAGE_ITEMS,
  createEmptyBuild,
} from "../js/logic/constants.js";
import { checkCompatibility } from "../js/logic/compatibility.js";
import { estimatePower } from "../js/logic/power.js";
import { canCalculateFps } from "../js/logic/fps.js";
import { encodeBuild } from "../js/share/buildCodec.js";
import {
  mergeCatalogDatabases,
  buildComponentsIndex,
  createCatalogManager,
} from "../js/data/catalogLoader.js";
import {
  ONBOARDING_KEY,
  VALID_EXPERIENCES,
  VALID_PURPOSES,
  DEFAULT_ONBOARDING,
  sanitizeOnboardingState,
  loadOnboardingState,
  saveOnboardingState,
  getExperiencePrefsPatch,
  resolveInitialWindow,
  hasUnsavedBuildChanges,
} from "../js/ui/onboarding.js";
import {
  STARTER_PRESETS,
  ONBOARDING_PURPOSES,
  ONBOARDING_TIERS,
  ONBOARDING_PRESETS,
  getOnboardingPresetsByPurpose,
} from "../js/ui/presets.js";
import { DEFAULT_PREFS, sanitizePrefs } from "../js/ui/prefs.js";
import {
  createEmptyActiveBuildMeta,
  resolveActiveBuildViewModel,
} from "../js/ui/activeBuildBar.js";
import { getStrings } from "../js/ui/i18n.js";
import {
  WINDOW_PATHS,
  parseWindowFromPathname,
  resolveWindowFromLocation,
  hashMentionsMonitor,
  detectCleanPathRoutingEnabled,
} from "../js/state/router.js";

const CORE_DB = JSON.parse(
  readFileSync(new URL("../data/parts-core.json", import.meta.url), "utf8")
);
const MONITORS_DB = JSON.parse(
  readFileSync(new URL("../data/monitors.json", import.meta.url), "utf8")
);
const FULL_DB = mergeCatalogDatabases(CORE_DB, MONITORS_DB);
const BY_ID = buildComponentsIndex(FULL_DB.components);

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

describe("js/ui/onboarding.js - persistence, prefs patch, routing, and Safeguard 1", () => {
  it("sanitizes raw input and persists safely to localStorage", () => {
    assert.equal(ONBOARDING_KEY, "pcbuilder_id_onboarding_v1");
    assert.deepEqual(VALID_EXPERIENCES, ["beginner", "intermediate", "expert"]);
    assert.deepEqual(VALID_PURPOSES, ["gaming", "editing", "work"]);
    assert.deepEqual(sanitizeOnboardingState(null), DEFAULT_ONBOARDING);
    assert.deepEqual(
      sanitizeOnboardingState({ completed: 1, experience: "pro", purpose: "gaming" }),
      { completed: true, experience: null, purpose: "gaming" }
    );

    const store = createMockStorage();
    assert.deepEqual(loadOnboardingState(store), DEFAULT_ONBOARDING);
    saveOnboardingState({ completed: true, experience: "beginner", purpose: "editing" }, store);
    assert.deepEqual(loadOnboardingState(store), {
      completed: true,
      experience: "beginner",
      purpose: "editing",
    });

    const throwingStore = {
      getItem() {
        throw new Error("Blocked");
      },
      setItem() {
        throw new Error("QuotaExceeded");
      },
    };
    assert.deepEqual(loadOnboardingState(throwingStore), DEFAULT_ONBOARDING);
    assert.deepEqual(
      saveOnboardingState({ completed: true, experience: "expert", purpose: "work" }, throwingStore),
      { completed: true, experience: "expert", purpose: "work" }
    );
  });

  it("maps experience levels to initial prefs patches cleanly", () => {
    assert.deepEqual(getExperiencePrefsPatch("beginner"), {
      showComponentDescriptions: true,
      showIgpuWarning: true,
      compatLock: "strict",
      density: "comfortable",
    });
    assert.deepEqual(getExperiencePrefsPatch("intermediate"), {
      showComponentDescriptions: false,
      showIgpuWarning: true,
      compatLock: "strict",
      density: "comfortable",
    });
    assert.deepEqual(getExperiencePrefsPatch("expert"), {
      showComponentDescriptions: false,
      density: "compact",
    });
    assert.deepEqual(getExperiencePrefsPatch("unknown"), {});
  });

  it("resolves initial window and detects unsaved build changes including monitors", () => {
    assert.equal(resolveInitialWindow({ hash: "", onboarding: { completed: false } }), "welcome");
    assert.equal(resolveInitialWindow({ hash: "", onboarding: { completed: true } }), "builder");
    assert.equal(
      resolveInitialWindow({
        hash: "#build=cpu:cpu-amd-ryzen-5-5600",
        onboarding: { completed: false },
      }),
      "builder"
    );

    const empty = createEmptyBuild();
    assert.equal(hasUnsavedBuildChanges(empty, createEmptyActiveBuildMeta()), false);

    const customBuild = { ...empty, cpu: "cpu-amd-ryzen-5-5600" };
    assert.equal(hasUnsavedBuildChanges(customBuild, createEmptyActiveBuildMeta()), true);

    const savedMeta = {
      source: "saved",
      name: "My Rig",
      baselineEncoded: encodeBuild(customBuild),
    };
    assert.equal(hasUnsavedBuildChanges(customBuild, savedMeta), false);
    assert.equal(
      hasUnsavedBuildChanges({ ...customBuild, monitor: "mon-xiaomi-g27qi-27-qhd-180" }, savedMeta),
      true
    );
    assert.equal(
      hasUnsavedBuildChanges({ ...empty, monitor: "mon-xiaomi-g27qi-27-qhd-180" }, createEmptyActiveBuildMeta()),
      true
    );
  });
});

describe("js/data/catalogLoader.js - split JSON payloads & deduplicated lazy monitor fetch", () => {
  it("loads core catalog on startup (319) and lazily loads monitors (22) once with deduplication", async () => {
    const requestedUrls = [];
    const mockFetch = async (url) => {
      requestedUrls.push(url);
      if (url === "./data/parts-core.json") {
        return { ok: true, status: 200, json: async () => CORE_DB };
      }
      if (url === "./data/monitors.json") {
        return { ok: true, status: 200, json: async () => MONITORS_DB };
      }
      return { ok: false, status: 404, json: async () => null };
    };

    const manager = createCatalogManager({ fetchImpl: mockFetch });
    const initRes = await manager.initCore();
    assert.equal(initRes.usingStubData, false);
    assert.equal(initRes.db.components.length, 319);
    assert.equal(manager.hasMonitorsLoaded(), false);
    assert.deepEqual(requestedUrls, ["./data/parts-core.json"]);

    const [m1, m2] = await Promise.all([
      manager.ensureMonitorsLoaded(),
      manager.ensureMonitorsLoaded(),
    ]);
    assert.equal(m1.ok, true);
    assert.equal(m2.ok, true);
    assert.equal(manager.hasMonitorsLoaded(), true);
    assert.equal(manager.getDb().components.length, 341);
    assert.equal(manager.getComponentsById().size, 341);
    assert.deepEqual(requestedUrls, ["./data/parts-core.json", "./data/monitors.json"]);

    await manager.ensureMonitorsLoaded();
    assert.equal(requestedUrls.length, 2);
  });

  it("falls back to stubDb cleanly when core catalog fetch fails", async () => {
    const failingFetch = async () => ({ ok: false, status: 500, json: async () => null });
    const stubDb = {
      schema_version: 1,
      currency: "IDR",
      components: [CORE_DB.components[0]],
    };
    const manager = createCatalogManager({ fetchImpl: failingFetch, stubDb });
    const res = await manager.initCore();
    assert.equal(res.usingStubData, true);
    assert.ok(typeof res.loadError === "string" && res.loadError.includes("500"));
    assert.equal(res.db.components.length, 1);
  });
});

describe("js/state/router.js - SPA paths, GitHub Pages safety, and mon: detection", () => {
  it("parses clean paths without misclassifying root or subpath repo URLs", () => {
    assert.equal(WINDOW_PATHS.welcome, "/");
    assert.equal(WINDOW_PATHS.builder, "/builder");
    assert.equal(WINDOW_PATHS.monitor, "/monitors");
    assert.equal(WINDOW_PATHS.fps, "/fps");

    assert.equal(parseWindowFromPathname("/"), null);
    assert.equal(parseWindowFromPathname("/index.html"), null);
    assert.equal(parseWindowFromPathname("/pc-builder-website/"), null);
    assert.equal(parseWindowFromPathname("/builder"), "builder");
    assert.equal(parseWindowFromPathname("/monitors"), "monitor");
    assert.equal(parseWindowFromPathname("/monitors/"), "monitor");
    assert.equal(parseWindowFromPathname("/fps"), "fps");

    assert.equal(
      resolveWindowFromLocation({ pathname: "/monitors", hash: "", onboarding: { completed: false } }),
      "monitor"
    );
    assert.equal(
      resolveWindowFromLocation({
        pathname: "/monitors",
        hash: "#build=cpu:cpu-amd-ryzen-5-5600",
        onboarding: { completed: false },
      }),
      "builder"
    );
    assert.equal(
      resolveWindowFromLocation({
        pathname: "/pc-builder-website/",
        hash: "",
        onboarding: { completed: false },
      }),
      "welcome"
    );

    assert.equal(hashMentionsMonitor("#build=cpu:a;mon:mon-xiaomi-g27qi-27-qhd-180"), true);
    assert.equal(hashMentionsMonitor("#build=mon:mon-xiaomi-g27qi-27-qhd-180"), true);
    assert.equal(hashMentionsMonitor("#build=cpu:a;gpu:b"), false);
    assert.equal(hashMentionsMonitor(""), false);
    assert.equal(detectCleanPathRoutingEnabled(null), false);
  });
});

describe("js/ui/presets.js, prefs.js, activeBuildBar.js & i18n.js parity", () => {
  it("verifies all STARTER_PRESETS (4) and ONBOARDING_PRESETS (9) have 0 compat issues and safe PSU headroom", () => {
    assert.equal(STARTER_PRESETS.length, 4);
    assert.equal(ONBOARDING_PRESETS.length, 9);

    for (const preset of [...STARTER_PRESETS, ...ONBOARDING_PRESETS]) {
      const b = preset.build;
      for (const cat of ["cpu", "motherboard", "ram", "psu", "case", "cooler"]) {
        const comp = BY_ID.get(b[cat]);
        assert.ok(comp && comp.category === cat, `${preset.id}: invalid ${cat} id ${b[cat]}`);
      }
      if (b.gpu !== null) {
        const gpu = BY_ID.get(b.gpu);
        assert.ok(gpu && gpu.category === "gpu", `${preset.id}: invalid gpu id ${b.gpu}`);
      }
      assert.ok(
        Array.isArray(b.storage) && b.storage.length >= 1 && b.storage.length <= MAX_STORAGE_ITEMS
      );
      const compat = checkCompatibility(b, FULL_DB);
      assert.equal(
        compat.issues.length,
        0,
        `${preset.id} has compat issues: ${JSON.stringify(compat.issues)}`
      );
      const power = estimatePower(b, FULL_DB);
      const psu = BY_ID.get(b.psu);
      assert.ok(
        psu.specs.wattage >= power.recommended_psu_w,
        `${preset.id} PSU ${psu.specs.wattage}W < recommended ${power.recommended_psu_w}W`
      );
      assert.equal(canCalculateFps(b, FULL_DB).ready, true, `${preset.id} must be FPS-ready`);
    }

    for (const purpose of ONBOARDING_PURPOSES) {
      const group = getOnboardingPresetsByPurpose(purpose);
      assert.deepEqual(
        group.map((p) => p.tier),
        [...ONBOARDING_TIERS]
      );
    }
  });

  it("maintains DEFAULT_PREFS contract and localized preset names in activeBuildBar", () => {
    assert.equal(DEFAULT_PREFS.theme, "dark");
    assert.equal(DEFAULT_PREFS.accent, "cyan");
    assert.equal(DEFAULT_PREFS.lang, "id");
    assert.deepEqual(sanitizePrefs(null), DEFAULT_PREFS);

    const sampleBuild = { ...createEmptyBuild(), cpu: "cpu-amd-ryzen-5-5600" };
    const meta = {
      source: "preset",
      sourceId: "editing-balanced",
      name: "Editing 4K & Render",
      isRenamed: false,
      baselineEncoded: encodeBuild(sampleBuild),
      detachedFrom: null,
    };
    assert.equal(
      resolveActiveBuildViewModel({ build: sampleBuild, activeBuildMeta: meta, savedCount: 0, lang: "id" }).displayName,
      "Editing 4K & Render"
    );
    assert.equal(
      resolveActiveBuildViewModel({ build: sampleBuild, activeBuildMeta: meta, savedCount: 0, lang: "en" }).displayName,
      "Balanced 4K Editing"
    );
  });

  it("enforces full ID/EN key & type parity plus zero parentheses and zero em dashes in i18n", () => {
    const idDict = getStrings("id");
    const enDict = getStrings("en");

    function compareShape(a, b, path = "root") {
      if (Array.isArray(a) || Array.isArray(b)) {
        assert.ok(Array.isArray(a) && Array.isArray(b), `Array mismatch at ${path}`);
        assert.equal(a.length, b.length, `Array length mismatch at ${path}`);
        for (let i = 0; i < a.length; i++) {
          compareShape(a[i], b[i], `${path}[${i}]`);
        }
        return;
      }
      if (a && b && typeof a === "object" && typeof b === "object") {
        const keysA = Object.keys(a).sort();
        const keysB = Object.keys(b).sort();
        assert.deepEqual(keysA, keysB, `Key mismatch at ${path}`);
        for (const k of keysA) {
          compareShape(a[k], b[k], `${path}.${k}`);
        }
        return;
      }
      assert.equal(typeof a, typeof b, `Type mismatch at ${path}`);
    }

    compareShape(idDict, enDict);

    function checkCopy(obj, lang, path = "root") {
      if (typeof obj === "string") {
        assert.equal(obj.includes("(") || obj.includes(")"), false, `Parentheses in ${lang} ${path}: ${obj}`);
        assert.equal(obj.includes("\u2014"), false, `Em dash in ${lang} ${path}: ${obj}`);
      } else if (typeof obj === "function") {
        const out = String(obj(2, "Sample", 3, 4));
        assert.equal(out.includes("(") || out.includes(")"), false, `Parentheses in ${lang} ${path}(): ${out}`);
        assert.equal(out.includes("\u2014"), false, `Em dash in ${lang} ${path}(): ${out}`);
      } else if (Array.isArray(obj)) {
        obj.forEach((item, idx) => checkCopy(item, lang, `${path}[${idx}]`));
      } else if (obj && typeof obj === "object") {
        for (const [k, v] of Object.entries(obj)) checkCopy(v, lang, `${path}.${k}`);
      }
    }

    checkCopy(idDict, "id");
    checkCopy(enDict, "en");
  });
});
