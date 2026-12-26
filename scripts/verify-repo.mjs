/**
 * Automated Repository Quality Gate (aPart City v3.5 CI/CD).
 * Zero external dependencies - runs directly on Node 20/22 (`node scripts/verify-repo.mjs`).
 *
 * Verifies:
 * 1. Catalog JSON schema, unique IDs, and case specs (data/parts-core.json + data/monitors.json)
 *    plus assets/parts/manifest.json path safety.
 * 2. Zero compatibility issues, valid PSU headroom, and FPS readiness for all STARTER_PRESETS
 *    and ONBOARDING_PRESETS.
 * 3. Static hygiene & antislop rules: zero raw hex outside css/theme.css, zero color: var(--accent)
 *    text misuse, zero executable innerHTML/insertAdjacentHTML/outerHTML in js/, zero U+2014 em dashes,
 *    zero decorative emoji, and zero stale references to components.json / components.css.
 * 4. Full ID/EN key & type parity + zero parentheses / em dashes in js/ui/i18n.js.
 * 5. WCAG 2.1 AA contrast matrix (>= 4.5:1) across Dark & Light x 4 accents (solid + alpha-composited).
 * 6. Local asset link integrity in index.html.
 */

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CATEGORIES,
  SETUP_CATEGORIES,
  MAX_STORAGE_ITEMS,
} from "../js/logic/constants.js";
import { checkCompatibility } from "../js/logic/compatibility.js";
import { estimatePower } from "../js/logic/power.js";
import { canCalculateFps } from "../js/logic/fps.js";
import {
  mergeCatalogDatabases,
  buildComponentsIndex,
} from "../js/data/catalogLoader.js";
import {
  STARTER_PRESETS,
  ONBOARDING_PRESETS,
} from "../js/ui/presets.js";
import { getStrings } from "../js/ui/i18n.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const failures = [];
const summaries = [];

function fail(check, message) {
  failures.push(`[${check}] ${message}`);
}

function pass(check, detail) {
  summaries.push(`PASS  ${check}: ${detail}`);
}

function walkFiles(dirRel, filterExt = null) {
  const start = join(ROOT, dirRel);
  if (!existsSync(start)) return [];
  const results = [];
  function visit(current) {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        visit(full);
      } else if (entry.isFile()) {
        if (!filterExt || filterExt.includes(extname(entry.name).toLowerCase())) {
          results.push(full);
        }
      }
    }
  }
  visit(start);
  return results;
}

function stripJsComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:\\])\/\/[^\n]*/g, "$1");
}

/* ==================== 1. Catalog JSON & Manifest Integrity ==================== */

function verifyCatalogAndManifest() {
  const corePath = join(ROOT, "data/parts-core.json");
  const monPath = join(ROOT, "data/monitors.json");
  const manifestPath = join(ROOT, "assets/parts/manifest.json");

  const coreDb = JSON.parse(readFileSync(corePath, "utf8"));
  const monDb = JSON.parse(readFileSync(monPath, "utf8"));

  if (coreDb.schema_version !== 1 || coreDb.currency !== "IDR") {
    fail("catalog", "data/parts-core.json schema_version/currency invalid");
  }
  if (monDb.schema_version !== 1 || monDb.currency !== "IDR") {
    fail("catalog", "data/monitors.json schema_version/currency invalid");
  }
  if (typeof coreDb.last_updated !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(coreDb.last_updated)) {
    fail("catalog", "data/parts-core.json missing valid ISO last_updated (YYYY-MM-DD)");
  }
  if (typeof monDb.last_updated !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(monDb.last_updated)) {
    fail("catalog", "data/monitors.json missing valid ISO last_updated (YYYY-MM-DD)");
  }
  if (!Array.isArray(coreDb.components) || coreDb.components.length === 0) {
    fail("catalog", "data/parts-core.json components array is empty");
  }
  if (!Array.isArray(monDb.components) || monDb.components.length === 0) {
    fail("catalog", "data/monitors.json components array is empty");
  }

  for (const item of coreDb.components) {
    if (!CATEGORIES.includes(item.category)) {
      fail("catalog", `Unexpected category in parts-core.json: ${item.id} (${item.category})`);
    }
  }
  for (const item of monDb.components) {
    if (item.category !== "monitor") {
      fail("catalog", `Non-monitor entry in monitors.json: ${item.id} (${item.category})`);
    }
  }

  const seenIds = new Set();
  const counts = Object.fromEntries(SETUP_CATEGORIES.map((c) => [c, 0]));
  const validPanels = new Set(["mesh", "glass", "solid"]);
  const validStyles = new Set(["mid-tower", "cube", "mini"]);
  const validStatuses = new Set(["sample", "verified"]);
  let verifiedCount = 0;

  for (const item of [...coreDb.components, ...monDb.components]) {
    if (typeof item.id !== "string" || !/^[a-z0-9-]+$/.test(item.id)) {
      fail("catalog", `Invalid slug id: ${item.id}`);
    }
    if (!validStatuses.has(item.data_status)) {
      fail("catalog", `Invalid data_status on ${item.id}: ${item.data_status}`);
    } else if (item.data_status === "verified") {
      verifiedCount += 1;
    }
    if (seenIds.has(item.id)) {
      fail("catalog", `Duplicate id across catalog files: ${item.id}`);
    }
    seenIds.add(item.id);

    if (!SETUP_CATEGORIES.includes(item.category)) {
      fail("catalog", `Unknown category ${item.category} on ${item.id}`);
    } else {
      counts[item.category] += 1;
    }

    if (typeof item.brand !== "string" || item.brand.trim().length === 0) {
      fail("catalog", `Missing brand on ${item.id}`);
    }
    if (typeof item.name !== "string" || item.name.trim().length === 0) {
      fail("catalog", `Missing name on ${item.id}`);
    }
    if (item.price_idr !== null && (typeof item.price_idr !== "number" || item.price_idr < 0)) {
      fail("catalog", `Invalid price_idr on ${item.id}`);
    }
    if (item.market_tier !== undefined && item.market_tier !== "legacy") {
      fail("catalog", `Invalid market_tier on ${item.id}: ${item.market_tier}`);
    }
    if (!item.specs || typeof item.specs !== "object") {
      fail("catalog", `Missing specs object on ${item.id}`);
    }

    if (item.category === "case") {
      const sp = item.specs || {};
      for (const dim of ["height_mm", "width_mm", "depth_mm"]) {
        if (!Number.isInteger(sp[dim]) || sp[dim] <= 0) {
          fail("catalog", `Case ${item.id} missing valid integer ${dim}`);
        }
      }
      if (!validPanels.has(sp.front_panel)) {
        fail("catalog", `Case ${item.id} invalid front_panel: ${sp.front_panel}`);
      }
      if (!validStyles.has(sp.style)) {
        fail("catalog", `Case ${item.id} invalid style: ${sp.style}`);
      }
      if (!sp.fan_slots || typeof sp.fan_slots !== "object") {
        fail("catalog", `Case ${item.id} missing fan_slots`);
      }
      if (!Array.isArray(sp.psu_form_factors_supported) || sp.psu_form_factors_supported.length === 0) {
        fail("catalog", `Case ${item.id} missing psu_form_factors_supported`);
      }
      if (
        !sp.radiator_support_mm ||
        !Array.isArray(sp.radiator_support_mm.top) ||
        !Array.isArray(sp.radiator_support_mm.front)
      ) {
        fail("catalog", `Case ${item.id} missing radiator_support_mm { top, front }`);
      }
    }

    if (item.category === "cooler" && item.specs?.type === "aio") {
      if (![240, 280, 360].includes(item.specs?.radiator_mm)) {
        fail("catalog", `AIO cooler ${item.id} missing valid radiator_mm (240/280/360)`);
      }
    }
  }

  for (const cat of SETUP_CATEGORIES) {
    if (counts[cat] < 20) {
      fail("catalog", `Category ${cat} has ${counts[cat]} items (minimum 20 required)`);
    }
  }
  if (verifiedCount < 50) {
    fail("catalog", `Verified items count ${verifiedCount} is below Phase 5 minimum (50)`);
  }

  let manifestCount = 0;
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    for (const [key, val] of Object.entries(manifest)) {
      if (key.startsWith("_")) continue;
      manifestCount += 1;
      if (!seenIds.has(key)) {
        fail("manifest", `Manifest key does not match any catalog component: ${key}`);
      }
      if (typeof val !== "string" || !/^assets\/parts\/[a-zA-Z0-9._/-]+\.(webp|png|jpe?g)$/.test(val) || val.includes("..")) {
        fail("manifest", `Unsafe photo manifest path for ${key}: ${val}`);
        continue;
      }
      const absPhoto = join(ROOT, val);
      if (!existsSync(absPhoto)) {
        fail("manifest", `Missing photo file on disk for ${key}: ${val}`);
        continue;
      }
      const sizeBytes = statSync(absPhoto).size;
      if (sizeBytes <= 0 || sizeBytes > 45 * 1024) {
        fail("manifest", `Photo ${val} size ${sizeBytes} bytes exceeds 45 KB budget`);
      }
    }
  }

  let livePriceCount = 0;
  const livePricesPath = join(ROOT, "data/prices-live.json");
  if (existsSync(livePricesPath)) {
    const liveData = JSON.parse(readFileSync(livePricesPath, "utf8"));
    if (liveData.schema_version !== 1 || liveData.currency !== "IDR") {
      fail("prices-live", "data/prices-live.json schema_version/currency invalid");
    }
    if (typeof liveData.updated_at !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(liveData.updated_at)) {
      fail("prices-live", "data/prices-live.json missing valid ISO updated_at");
    }
    if (typeof liveData.usd_idr_rate !== "number" || liveData.usd_idr_rate < 10000 || liveData.usd_idr_rate > 30000) {
      fail("prices-live", `data/prices-live.json invalid usd_idr_rate: ${liveData.usd_idr_rate}`);
    }
    const validTrends = new Set(["up", "down", "stable"]);
    for (const [id, entry] of Object.entries(liveData.prices || {})) {
      livePriceCount += 1;
      if (!seenIds.has(id)) {
        fail("prices-live", `Unknown component id in data/prices-live.json: ${id}`);
      }
      if (!entry || typeof entry.price_idr !== "number" || !Number.isInteger(entry.price_idr) || entry.price_idr < 10000) {
        fail("prices-live", `Invalid price_idr for ${id} in data/prices-live.json`);
      }
      if (entry.trend !== undefined && !validTrends.has(entry.trend)) {
        fail("prices-live", `Invalid trend for ${id} in data/prices-live.json: ${entry.trend}`);
      }
    }
  } else {
    fail("prices-live", "Missing data/prices-live.json");
  }

  const mergedDb = mergeCatalogDatabases(coreDb, monDb);
  pass(
    "catalog",
    `${coreDb.components.length} core + ${monDb.components.length} monitors = ${mergedDb.components.length} unique items (${verifiedCount} verified, ${manifestCount} local photos, ${livePriceCount} live price overlays, updated ${mergedDb.last_updated})`
  );
  return mergedDb;
}

/* ==================== 2. Preset Compatibility & PSU Headroom ==================== */

function verifyPresets(mergedDb) {
  const byId = buildComponentsIndex(mergedDb.components);
  const allPresets = [...STARTER_PRESETS, ...ONBOARDING_PRESETS];

  for (const preset of allPresets) {
    const b = preset.build || {};
    for (const cat of ["cpu", "motherboard", "ram", "psu", "case", "cooler"]) {
      const comp = byId.get(b[cat]);
      if (!comp || comp.category !== cat) {
        fail("presets", `${preset.id}: invalid ${cat} id "${b[cat]}"`);
      }
    }
    if (b.gpu !== null) {
      const gpu = byId.get(b.gpu);
      if (!gpu || gpu.category !== "gpu") {
        fail("presets", `${preset.id}: invalid gpu id "${b.gpu}"`);
      }
    }
    if (!Array.isArray(b.storage) || b.storage.length === 0 || b.storage.length > MAX_STORAGE_ITEMS) {
      fail("presets", `${preset.id}: invalid storage array`);
    } else {
      for (const stoId of b.storage) {
        const sto = byId.get(stoId);
        if (!sto || sto.category !== "storage") {
          fail("presets", `${preset.id}: invalid storage id "${stoId}"`);
        }
      }
    }

    const compat = checkCompatibility(b, mergedDb);
    if (compat.issues.length > 0) {
      fail("presets", `${preset.id}: compatibility issues found (${compat.issues.map((i) => i.id).join(", ")})`);
    }

    const power = estimatePower(b, mergedDb);
    const psu = byId.get(b.psu);
    if (psu && psu.specs.wattage < power.recommended_psu_w) {
      fail("presets", `${preset.id}: PSU ${psu.specs.wattage}W < recommended ${power.recommended_psu_w}W`);
    }

    if (!canCalculateFps(b, mergedDb).ready) {
      fail("presets", `${preset.id}: not FPS-ready`);
    }
  }

  pass("presets", `${allPresets.length} presets (4 starter + 9 onboarding) verified 0 compat issues & safe PSU headroom`);
}

/* ==================== 3. Static Hygiene & Antislop Checks ==================== */

function verifyStaticHygiene() {
  const nonThemeCss = walkFiles("css", [".css"]).filter((p) => !p.endsWith("theme.css"));
  let rawHexCount = 0;
  let accentTextMisuse = 0;

  for (const file of nonThemeCss) {
    const content = readFileSync(file, "utf8");
    const rel = relative(ROOT, file);
    const hexMatches = content.match(/#[0-9a-fA-F]{3,8}\b/g);
    if (hexMatches) {
      rawHexCount += hexMatches.length;
      fail("css-tokens", `${rel} contains raw hex literal(s): ${hexMatches.slice(0, 3).join(", ")}`);
    }
    if (/(?<![a-z-])color\s*:\s*var\(--accent\)/.test(content)) {
      accentTextMisuse += 1;
      fail("css-tokens", `${rel} uses color: var(--accent) instead of var(--accent-text)`);
    }
  }

  const jsFiles = [...walkFiles("js", [".js", ".mjs"]), ...walkFiles("functions", [".js", ".mjs"])];
  for (const file of jsFiles) {
    const stripped = stripJsComments(readFileSync(file, "utf8"));
    const rel = relative(ROOT, file);
    if (/\b(innerHTML|insertAdjacentHTML|outerHTML)\b/.test(stripped)) {
      fail("dom-safety", `${rel} contains forbidden DOM HTML injection call`);
    }
  }

  const textFiles = [
    join(ROOT, "index.html"),
    join(ROOT, "README.md"),
    ...walkFiles("css"),
    ...walkFiles("js"),
    ...walkFiles("functions"),
    ...walkFiles("data"),
    ...walkFiles("docs"),
    ...walkFiles("tests"),
    ...walkFiles("scripts"),
  ].filter((p) => existsSync(p) && statSync(p).isFile());

  let emDashFiles = 0;
  let emojiFiles = 0;
  const emojiRegex = /[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]/;

  for (const file of textFiles) {
    const content = readFileSync(file, "utf8");
    const rel = relative(ROOT, file);
    if (content.includes("\u2014")) {
      emDashFiles += 1;
      fail("antislop", `${rel} contains forbidden U+2014 em dash`);
    }
    if (emojiRegex.test(content)) {
      emojiFiles += 1;
      fail("antislop", `${rel} contains decorative emoji/dingbat symbol`);
    }
  }

  const runtimeFiles = [
    join(ROOT, "index.html"),
    ...walkFiles("js"),
    ...walkFiles("tests"),
  ];
  for (const file of runtimeFiles) {
    const raw = readFileSync(file, "utf8");
    const stripped = file.endsWith(".html") ? raw : stripJsComments(raw);
    const rel = relative(ROOT, file);
    if (/\bcomponents\.(json|css)\b/.test(stripped)) {
      fail("runtime-refs", `${rel} still references removed components.json or components.css`);
    }
  }

  pass(
    "hygiene",
    `${nonThemeCss.length} non-theme CSS files (rawHex=${rawHexCount}, accentMisuse=${accentTextMisuse}), ${jsFiles.length} JS files (0 innerHTML), ${textFiles.length} files (emDash=${emDashFiles}, emoji=${emojiFiles})`
  );
}

/* ==================== 4. i18n Key Parity & Copy Restraint ==================== */

function verifyI18nParity() {
  const idDict = getStrings("id");
  const enDict = getStrings("en");
  let keyCount = 0;

  function compare(a, b, path = "root") {
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
        fail("i18n", `Array mismatch at ${path}`);
        return;
      }
      for (let i = 0; i < a.length; i++) compare(a[i], b[i], `${path}[${i}]`);
      return;
    }
    if (a && b && typeof a === "object" && typeof b === "object") {
      const ka = Object.keys(a).sort();
      const kb = Object.keys(b).sort();
      const missingInEn = ka.filter((k) => !kb.includes(k));
      const missingInId = kb.filter((k) => !ka.includes(k));
      if (missingInEn.length) fail("i18n", `Missing in en at ${path}: ${missingInEn.join(", ")}`);
      if (missingInId.length) fail("i18n", `Missing in id at ${path}: ${missingInId.join(", ")}`);
      for (const k of ka) {
        if (kb.includes(k)) compare(a[k], b[k], `${path}.${k}`);
      }
      return;
    }
    keyCount += 1;
    if (typeof a !== typeof b) {
      fail("i18n", `Type mismatch at ${path}: id=${typeof a} vs en=${typeof b}`);
    }
  }

  compare(idDict, enDict);

  function checkStrings(obj, lang, path = "root") {
    if (typeof obj === "string") {
      if (obj.includes("(") || obj.includes(")")) {
        fail("i18n", `Parentheses found in ${lang} ${path}: ${obj}`);
      }
      if (obj.includes("\u2014")) {
        fail("i18n", `Em dash found in ${lang} ${path}`);
      }
    } else if (typeof obj === "function") {
      const sample = String(obj(2, "Sample", 3, 4));
      if (sample.includes("(") || sample.includes(")")) {
        fail("i18n", `Parentheses in formatted ${lang} ${path}(): ${sample}`);
      }
      if (sample.includes("\u2014")) {
        fail("i18n", `Em dash in formatted ${lang} ${path}()`);
      }
    } else if (Array.isArray(obj)) {
      obj.forEach((v, i) => checkStrings(v, lang, `${path}[${i}]`));
    } else if (obj && typeof obj === "object") {
      for (const [k, v] of Object.entries(obj)) checkStrings(v, lang, `${path}.${k}`);
    }
  }

  checkStrings(idDict, "id");
  checkStrings(enDict, "en");

  pass("i18n", `${keyCount} localized entries verified with full ID/EN parity & zero parentheses/em dashes`);
}

/* ==================== 5. WCAG 2.1 AA Contrast Matrix ==================== */

function parseVars(blockText) {
  const map = {};
  const re = /--([a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(blockText)) !== null) {
    map[`--${m[1]}`] = m[2].trim();
  }
  return map;
}

function extractBlock(css, selectorRegex) {
  const m = css.match(new RegExp(`${selectorRegex}\\s*\\{([^}]*)\\}`, "m"));
  return m ? parseVars(m[1]) : {};
}

function parseColor(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  const hex = s.match(/^#([0-9a-fA-F]{6})$/);
  if (hex) {
    const h = hex[1];
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      1,
    ];
  }
  const rgba = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/);
  if (rgba) {
    return [
      Number(rgba[1]),
      Number(rgba[2]),
      Number(rgba[3]),
      rgba[4] !== undefined ? Number(rgba[4]) : 1,
    ];
  }
  return null;
}

function compositeOver(fg, bg) {
  const a = fg[3];
  return [
    Math.round(fg[0] * a + bg[0] * (1 - a)),
    Math.round(fg[1] * a + bg[1] * (1 - a)),
    Math.round(fg[2] * a + bg[2] * (1 - a)),
    1,
  ];
}

function relativeLuminance(rgb) {
  const vals = rgb.slice(0, 3).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2];
}

function contrastRatio(c1, c2) {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

function verifyWcagContrast() {
  const css = readFileSync(join(ROOT, "css/theme.css"), "utf8");
  const darkBase = extractBlock(css, `:root,\\s*\\[data-theme="dark"\\]`);
  const lightBase = extractBlock(css, `^\\[data-theme="light"\\]`);

  const surfaces = [
    "--bg-page",
    "--bg-surface",
    "--bg-surface-elevated",
    "--bg-surface-muted",
    "--bg-slot-empty",
    "--bg-input",
    "--bg-row-hover",
    "--welcome-card-bg",
    "--welcome-hero-surface",
    "--welcome-card-tint-1",
    "--welcome-card-tint-2",
    "--welcome-card-tint-3",
    "--welcome-card-tint-4",
    "--welcome-slide-bg",
    "--welcome-option-bg",
    "--active-bar-bg",
  ];
  const textTokens = [
    "--text-primary",
    "--text-secondary",
    "--text-muted",
    "--text-muted-elevated",
    "--accent-text",
  ];
  const semanticPairs = [
    ["--text-inverse", "--accent-cta"],
    ["--text-inverse", "--accent-cta-hover"],
    ["--status-error-text", "--status-error-bg"],
    ["--status-warning-text", "--status-warning-bg"],
    ["--status-ok-text", "--status-ok-bg"],
    ["--shop-tokopedia-text", "--shop-tokopedia-bg"],
    ["--shop-shopee-text", "--shop-shopee-bg"],
    ["--shop-blibli-text", "--shop-blibli-bg"],
    ["--active-bar-badge-text", "--active-bar-badge-bg"],
    ["--active-bar-dirty-text", "--active-bar-dirty-bg"],
    ["--chassis-label", "--chassis-bg"],
    ["--chassis-label-active", "--chassis-bg"],
    ["--airflow-intake-text", "--bg-surface"],
    ["--airflow-exhaust-text", "--bg-surface"],
    ["--airflow-great-text", "--bg-surface"],
    ["--airflow-okay-text", "--bg-surface"],
    ["--airflow-tight-text", "--bg-surface"],
    ["--art-screen-ink", "--art-pcb"],
    ["--art-screen-accent", "--art-pcb"],
    ["--art-screen-copper", "--art-pcb"],
    ["--story-stage-ink", "--story-stage-bg"],
    ["--story-stage-muted", "--story-stage-bg"],
    ["--story-stage-ink", "--story-stage-card"],
    ["--story-stage-muted", "--story-stage-card"],
    ["--story-emerald", "--story-stage-card"],
    ["--story-sky", "--story-stage-card"],
  ];
  const alphaPairs = [
    ["--accent-text", "--accent-soft", "--bg-surface"],
    ["--accent-text", "--accent-soft-strong", "--bg-surface"],
    ["--airflow-intake-text", "--airflow-intake-soft", "--bg-surface"],
    ["--airflow-exhaust-text", "--airflow-exhaust-soft", "--bg-surface"],
    ["--airflow-great-text", "--airflow-great-soft", "--bg-surface"],
    ["--airflow-okay-text", "--airflow-okay-soft", "--bg-surface"],
    ["--airflow-tight-text", "--airflow-tight-soft", "--bg-surface"],
  ];

  let checked = 0;
  let minRatio = 999;

  for (const theme of ["dark", "light"]) {
    const base = theme === "dark" ? darkBase : lightBase;
    for (const accent of ["cyan", "crimson", "emerald", "amber"]) {
      const accentVars = extractBlock(css, `\\[data-theme="${theme}"\\]\\[data-accent="${accent}"\\]`);
      const vars = { ...base, ...accentVars };

      for (const bg of surfaces) {
        const bgCol = parseColor(vars[bg]);
        if (!bgCol) continue;
        for (const fg of textTokens) {
          const fgCol = parseColor(vars[fg]);
          if (!fgCol) continue;
          const ratio = contrastRatio(fgCol, bgCol);
          checked += 1;
          if (ratio < minRatio) minRatio = ratio;
          if (ratio < 4.5) {
            fail("wcag", `${theme}/${accent} ${fg} on ${bg} = ${ratio}:1 (< 4.5:1)`);
          }
        }
      }

      for (const [fg, bg] of semanticPairs) {
        const fgCol = parseColor(vars[fg]);
        const bgCol = parseColor(vars[bg]);
        if (!fgCol || !bgCol) continue;
        const ratio = contrastRatio(fgCol, bgCol);
        checked += 1;
        if (ratio < minRatio) minRatio = ratio;
        if (ratio < 4.5) {
          fail("wcag", `${theme}/${accent} ${fg} on ${bg} = ${ratio}:1 (< 4.5:1)`);
        }
      }

      for (const [fg, overlay, baseBg] of alphaPairs) {
        const fgCol = parseColor(vars[fg]);
        const ovCol = parseColor(vars[overlay]);
        const unCol = parseColor(vars[baseBg]);
        if (!fgCol || !ovCol || !unCol) continue;
        const compBg = compositeOver(ovCol, unCol);
        const ratio = contrastRatio(fgCol, compBg);
        checked += 1;
        if (ratio < minRatio) minRatio = ratio;
        if (ratio < 4.5) {
          fail("wcag", `${theme}/${accent} ${fg} on ${overlay}/${baseBg} = ${ratio}:1 (< 4.5:1)`);
        }
      }
    }
  }

  pass("wcag", `${checked} solid & alpha-composited token pairs checked (min ${minRatio}:1, 0 failures < 4.5:1)`);
}

/* ==================== 6. index.html Local Asset Links ==================== */

function verifyIndexAssets() {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const matches = [...html.matchAll(/(?:href|src)="(\.\/(?:css|js)\/[^"]+)"/g)];
  if (matches.length < 9) {
    fail("index-assets", `Expected >= 9 local CSS/JS assets in index.html, found ${matches.length}`);
  }
  const versions = new Set();
  for (const [, assetRef] of matches) {
    const [cleanPath, query = ""] = assetRef.split("?");
    const fullPath = join(ROOT, cleanPath);
    if (!existsSync(fullPath)) {
      fail("index-assets", `Missing local asset referenced by index.html: ${cleanPath}`);
    }
    const verMatch = query.match(/(?:^|&)v=([^&]+)/);
    if (!verMatch) {
      fail("index-assets", `Asset missing ?v= cache-bust parameter: ${assetRef}`);
    } else {
      versions.add(verMatch[1]);
    }
  }
  if (versions.size > 1) {
    fail("index-assets", `Inconsistent ?v= tags in index.html: ${[...versions].join(", ")}`);
  }
  pass("index-assets", `${matches.length} local CSS/JS links verified in index.html (v=${[...versions][0] || "none"})`);
}

/* ==================== Run All Gates ==================== */

const mergedDb = verifyCatalogAndManifest();
verifyPresets(mergedDb);
verifyStaticHygiene();
verifyI18nParity();
verifyWcagContrast();
verifyIndexAssets();

for (const line of summaries) {
  console.log(line);
}

if (failures.length > 0) {
  console.error(`\nFAILED (${failures.length} issue${failures.length === 1 ? "" : "s"}):`);
  for (const err of failures) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log("\nALL REPO QUALITY GATES PASSED.");
