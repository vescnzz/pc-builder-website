/**
 * Pure Social Edge Share & OpenGraph Preview Engine (aPart City v5.0).
 *
 * Zero DOM dependencies: runs identically in Cloudflare Pages Functions (Workers),
 * Node 22 unit tests, and browser test suites.
 *
 * Reuses existing pure logic engines directly (zero duplicated formulas):
 * - js/share/buildCodec.js (canonical build validation & encoding)
 * - js/logic/compatibility.js, power.js, fps.js, airflow.js
 */

import { CATEGORIES } from "../logic/constants.js";
import { checkCompatibility } from "../logic/compatibility.js";
import { estimatePower } from "../logic/power.js";
import { estimateFps } from "../logic/fps.js";
import { estimateAirflow } from "../logic/airflow.js";
import { encodeBuild, decodeBuild } from "./buildCodec.js";

export const SHORT_ID_RE = /^[a-z0-9]{6,12}$/;
export const MAX_BUILD_NAME_LEN = 64;

const BASE36_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/**
 * Checks whether a short share ID matches strict URL-safe lowercase alphanumeric rules.
 * @param {unknown} id
 * @returns {boolean}
 */
export function isValidShortId(id) {
  return typeof id === "string" && SHORT_ID_RE.test(id);
}

/**
 * Sanitizes an optional user-provided build name for safe KV storage & OG rendering.
 * @param {unknown} rawName
 * @returns {string}
 */
export function normalizeBuildName(rawName) {
  if (typeof rawName !== "string") return "";
  return rawName
    .replace(/[\u0000-\u001F\u007F<>]/g, " ")
    .replace(/\u2014/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_BUILD_NAME_LEN);
}

/**
 * Escapes untrusted strings for safe XML / SVG text interpolation.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escapes untrusted strings for HTML attribute values.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtmlAttr(value) {
  return escapeXml(value).replace(/\r?\n/g, " ");
}

/**
 * Formats an integer IDR amount using dot thousand separators (e.g. "Rp 26.010.000").
 * Pure, locale-independent formatter safe inside Workers & Node.
 * @param {number} amount
 * @returns {string}
 */
export function formatIdrPlain(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return "Rp 0";
  }
  const rounded = Math.round(amount);
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp ${grouped}`;
}

/**
 * Derives a deterministic 8-character lowercase alphanumeric short ID from a canonical
 * encoded build payload (+ optional build name) using SHA-256 via Web Crypto API,
 * falling back to dual FNV-1a hashes if SubtleCrypto is unavailable.
 *
 * Identical builds map to the same short ID, preventing KV spam and duplicate links.
 *
 * @param {string} encoded
 * @param {string} [name=""]
 * @returns {Promise<string>}
 */
export async function deriveShortIdFromEncoded(encoded, name = "") {
  const cleanName = normalizeBuildName(name);
  const input = cleanName ? `${encoded}|${cleanName.toLowerCase()}` : String(encoded || "");

  if (globalThis.crypto && globalThis.crypto.subtle && typeof TextEncoder !== "undefined") {
    const bytes = new TextEncoder().encode(input);
    const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes));
    let out = "";
    for (let i = 0; i < 8; i += 1) {
      out += BASE36_ALPHABET[digest[i] % BASE36_ALPHABET.length];
    }
    return out;
  }

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const combined =
    ((h1 >>> 0).toString(36).padStart(6, "0") + (h2 >>> 0).toString(36).padStart(6, "0")).slice(0, 8);
  return combined;
}

function getComponentsList(db) {
  if (Array.isArray(db)) return db;
  if (db && Array.isArray(db.components)) return db.components;
  return [];
}

function indexById(components) {
  const map = new Map();
  for (const c of components) {
    if (c && typeof c.id === "string" && c.id) {
      map.set(c.id, c);
    }
  }
  return map;
}

function formatPartTitle(comp) {
  if (!comp) return null;
  const brand = typeof comp.brand === "string" ? comp.brand.trim() : "";
  const name = typeof comp.name === "string" ? comp.name.trim() : "";
  if (!brand) return name || comp.id;
  if (name.toLowerCase().startsWith(brand.toLowerCase())) return name;
  return `${brand} ${name}`.trim();
}

function truncateText(text, maxLen) {
  const str = String(text || "");
  if (str.length <= maxLen) return str;
  return `${str.slice(0, Math.max(1, maxLen - 3)).trimEnd()}...`;
}

/**
 * Computes a complete, deterministic build summary and OpenGraph metadata payload
 * from either an encoded `#build=...` string or a build object.
 *
 * @param {string | object} encodedOrBuild
 * @param {{ components?: Array<object> } | Array<object>} db
 * @param {{ name?: string, lang?: "id" | "en" }} [options]
 */
export function computeSharedBuildSummary(encodedOrBuild, db, options = {}) {
  const components = getComponentsList(db);
  const byId = indexById(components);
  const lang = options?.lang === "en" ? "en" : "id";
  const customName = normalizeBuildName(options?.name);

  const rawEncoded =
    typeof encodedOrBuild === "string"
      ? encodedOrBuild
      : encodeBuild(encodedOrBuild);

  const build = decodeBuild(rawEncoded, components);
  const canonical = encodeBuild(build);

  let pcTotalIdr = 0;
  let filledCoreSlots = 0;
  let totalItems = 0;

  for (const cat of CATEGORIES) {
    if (cat === "storage") {
      const list = Array.isArray(build.storage) ? build.storage : [];
      if (list.length > 0) filledCoreSlots += 1;
      for (const id of list) {
        totalItems += 1;
        pcTotalIdr += byId.get(id)?.price_idr || 0;
      }
    } else if (build[cat]) {
      filledCoreSlots += 1;
      totalItems += 1;
      pcTotalIdr += byId.get(build[cat])?.price_idr || 0;
    }
  }

  const monitorComp = build.monitor ? byId.get(build.monitor) : null;
  const monitorTotalIdr = monitorComp?.price_idr || 0;
  if (monitorComp) totalItems += 1;
  const totalIdr = pcTotalIdr + monitorTotalIdr;

  const cpuComp = build.cpu ? byId.get(build.cpu) : null;
  const gpuComp = build.gpu ? byId.get(build.gpu) : null;
  const ramComp = build.ram ? byId.get(build.ram) : null;
  const mbComp = build.motherboard ? byId.get(build.motherboard) : null;
  const caseComp = build.case ? byId.get(build.case) : null;
  const psuComp = build.psu ? byId.get(build.psu) : null;

  const compat = checkCompatibility(build, components, { lang });
  const errorCount = compat.issues.filter((i) => i.severity === "error").length;
  const warningCount = compat.issues.filter((i) => i.severity === "warning").length;
  const power = estimatePower(build, components);
  const airflow = estimateAirflow(build, components);
  const fps1440 = estimateFps(build, components, { resolution: "1440p", quality: "high" });
  const fps1080 = estimateFps(build, components, { resolution: "1080p", quality: "high" });

  const cpuTitle = formatPartTitle(cpuComp);
  const gpuTitle = formatPartTitle(gpuComp);
  const ramLabel = ramComp
    ? `${ramComp.specs?.capacity_gb || 16}GB ${ramComp.specs?.type || "DDR4"}`
    : null;
  const caseTitle = formatPartTitle(caseComp);
  const monitorTitle = formatPartTitle(monitorComp);
  const mbTitle = formatPartTitle(mbComp);
  const psuLabel = psuComp ? `${psuComp.specs?.wattage || 0}W` : null;

  const autoTitle =
    cpuTitle && gpuTitle
      ? `${cpuComp.name} + ${gpuComp.specs?.chipset || gpuComp.name}`
      : cpuTitle || gpuTitle || (lang === "en" ? "Custom PC Build" : "Rakitan PC Kustom");

  const displayTitle = customName || autoTitle;
  const formattedTotal = formatIdrPlain(totalIdr);

  const ogTitle = `${displayTitle} | ${formattedTotal} | aPart City`;

  const descParts = [];
  if (cpuTitle) descParts.push(`CPU: ${cpuTitle}`);
  if (gpuTitle) descParts.push(`GPU: ${gpuTitle}`);
  else if (cpuComp?.specs?.has_igpu) descParts.push(lang === "en" ? "Graphics: Integrated iGPU" : "Grafis: iGPU Bawaan");
  if (ramLabel) descParts.push(`RAM: ${ramLabel}`);
  if (monitorTitle) descParts.push(`Monitor: ${monitorComp.name}`);
  if (fps1440.ready) descParts.push(`1440p High: ${fps1440.averageFps} FPS`);
  if (power.estimated_w > 0) descParts.push(`~${power.estimated_w}W`);
  descParts.push(
    errorCount === 0
      ? lang === "en"
        ? "100% Compatible"
        : "Semua Part Cocok"
      : lang === "en"
        ? `${errorCount} Compat Issues`
        : `${errorCount} Konflik Kompatibilitas`
  );

  const ogDescription = descParts.join(" | ");

  return {
    valid: canonical.length > 0 && totalItems > 0,
    encoded: canonical,
    build,
    displayTitle,
    customName,
    totalIdr,
    pcTotalIdr,
    monitorTotalIdr,
    formattedTotal,
    filledCoreSlots,
    totalItems,
    cpuTitle,
    gpuTitle,
    mbTitle,
    ramLabel,
    caseTitle,
    psuLabel,
    monitorTitle,
    estimatedWatts: power.estimated_w || 0,
    recommendedPsuW: power.recommended_psu_w || 0,
    fps1440Ready: fps1440.ready,
    fps1440Avg: fps1440.ready ? fps1440.averageFps : 0,
    fps1080Avg: fps1080.ready ? fps1080.averageFps : 0,
    compatErrorCount: errorCount,
    compatWarningCount: warningCount,
    airflowScore: airflow.hasCase ? airflow.score : null,
    airflowRating: airflow.hasCase ? airflow.rating : null,
    ogTitle,
    ogDescription,
  };
}

/**
 * Renders a crisp 1200x630 OpenGraph preview card SVG in aPart City's technical editorial
 * dark palette (standalone inline colors for WhatsApp, Discord, Telegram, and X crawlers).
 *
 * @param {ReturnType<typeof computeSharedBuildSummary> | null} summary
 * @param {{ shortId?: string, hostLabel?: string }} [meta]
 * @returns {string}
 */
export function renderOgCardSvg(summary, meta = {}) {
  const hostLabel = escapeXml(meta.hostLabel || "apartcity.com");
  const shortTag = meta.shortId ? escapeXml(`/b/${meta.shortId}`) : "";

  if (!summary || !summary.valid) {
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="aPart City PC Builder">`,
      `<rect width="1200" height="630" fill="#0D1016"/>`,
      `<rect x="44" y="44" width="1112" height="542" rx="20" fill="#151A23" stroke="#283347" stroke-width="2"/>`,
      `<rect x="44" y="44" width="1112" height="6" rx="3" fill="#38BDF8"/>`,
      `<text x="96" y="150" fill="#F3F6FA" font-family="system-ui,Segoe UI,sans-serif" font-size="56" font-weight="800">aPart City</text>`,
      `<text x="96" y="214" fill="#94A3B8" font-family="system-ui,Segoe UI,sans-serif" font-size="28" font-weight="500">PC Builder, Monitor Setup &amp; 16-Game FPS Calculator</text>`,
      `<text x="96" y="530" fill="#38BDF8" font-family="ui-monospace,Consolas,monospace" font-size="22" font-weight="700">${hostLabel}</text>`,
      `</svg>`,
    ].join("");
  }

  const titleText = escapeXml(truncateText(summary.displayTitle, 44));
  const priceText = escapeXml(summary.formattedTotal);
  const cpuLine = escapeXml(truncateText(summary.cpuTitle || "Not selected", 44));
  const gpuLine = escapeXml(
    truncateText(
      summary.gpuTitle || (summary.cpuTitle ? "Integrated Graphics" : "Not selected"),
      44
    )
  );
  const platformParts = [summary.ramLabel, summary.mbTitle, summary.caseTitle].filter(Boolean);
  const platformLine = escapeXml(
    truncateText(platformParts.join(" | ") || `${summary.filledCoreSlots}/8 Core Slots`, 56)
  );
  const monitorLine = summary.monitorTitle
    ? escapeXml(truncateText(summary.monitorTitle, 52))
    : "";

  const statusFill =
    summary.compatErrorCount > 0
      ? "#3B1B22"
      : summary.compatWarningCount > 0
        ? "#352815"
        : "#122B26";
  const statusStroke =
    summary.compatErrorCount > 0
      ? "#F87171"
      : summary.compatWarningCount > 0
        ? "#FBBF24"
        : "#34D399";
  const statusColor =
    summary.compatErrorCount > 0
      ? "#FCA5A5"
      : summary.compatWarningCount > 0
        ? "#FDE68A"
        : "#6EE7B7";
  const statusLabel = escapeXml(
    summary.compatErrorCount > 0
      ? `${summary.compatErrorCount} Compat Issues`
      : summary.compatWarningCount > 0
        ? `Compatible | ${summary.compatWarningCount} Note`
        : "100% Compatible"
  );

  const fpsVal = summary.fps1440Ready ? `${summary.fps1440Avg} FPS` : "-";
  const fpsSub = summary.fps1440Ready
    ? `1080p: ${summary.fps1080Avg} FPS`
    : "Add CPU + GPU";
  const powerVal = summary.estimatedWatts > 0 ? `~${summary.estimatedWatts} W` : "-";
  const powerSub =
    summary.recommendedPsuW > 0
      ? `Rec. PSU >= ${summary.recommendedPsuW}W`
      : "Power estimate";
  const slotsVal = `${summary.filledCoreSlots}/8`;
  const slotsSub = summary.monitorTitle ? "+ 1 Monitor" : "Core PC slots";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${titleText}">`,
    `<rect width="1200" height="630" fill="#0D1016"/>`,
    `<rect x="36" y="36" width="1128" height="558" rx="22" fill="#151A23" stroke="#283347" stroke-width="2"/>`,
    `<rect x="36" y="36" width="1128" height="5" fill="#38BDF8"/>`,

    // Header row: Brand + Status badge
    `<text x="84" y="102" fill="#F3F6FA" font-family="system-ui,Segoe UI,sans-serif" font-size="30" font-weight="500">aPart <tspan font-weight="800">City</tspan></text>`,
    `<rect x="246" y="76" width="66" height="32" rx="8" fill="#1C2330" stroke="#334155" stroke-width="1.5"/>`,
    `<text x="279" y="98" text-anchor="middle" fill="#CBD5E1" font-family="ui-monospace,Consolas,monospace" font-size="16" font-weight="700">v5.0</text>`,
    `<rect x="868" y="72" width="248" height="40" rx="10" fill="${statusFill}" stroke="${statusStroke}" stroke-width="1.5"/>`,
    `<text x="992" y="98" text-anchor="middle" fill="${statusColor}" font-family="system-ui,Segoe UI,sans-serif" font-size="18" font-weight="700">${statusLabel}</text>`,

    // Build title & giant price
    `<text x="84" y="182" fill="#F8FAFC" font-family="system-ui,Segoe UI,sans-serif" font-size="44" font-weight="800">${titleText}</text>`,
    `<text x="84" y="252" fill="#38BDF8" font-family="ui-monospace,Consolas,monospace" font-size="52" font-weight="800">${priceText}</text>`,

    // Hardware spec list card (left column)
    `<rect x="84" y="286" width="668" height="222" rx="14" fill="#1C2330" stroke="#2B364B" stroke-width="1.5"/>`,
    `<text x="112" y="328" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="15" font-weight="700">CPU</text>`,
    `<text x="184" y="328" fill="#F3F6FA" font-family="system-ui,Segoe UI,sans-serif" font-size="22" font-weight="700">${cpuLine}</text>`,
    `<line x1="112" y1="348" x2="724" y2="348" stroke="#283347" stroke-width="1"/>`,

    `<text x="112" y="388" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="15" font-weight="700">GPU</text>`,
    `<text x="184" y="388" fill="#F3F6FA" font-family="system-ui,Segoe UI,sans-serif" font-size="22" font-weight="700">${gpuLine}</text>`,
    `<line x1="112" y1="408" x2="724" y2="408" stroke="#283347" stroke-width="1"/>`,

    `<text x="112" y="446" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="15" font-weight="700">RIG</text>`,
    `<text x="184" y="446" fill="#CBD5E1" font-family="system-ui,Segoe UI,sans-serif" font-size="19" font-weight="600">${platformLine}</text>`,
    monitorLine
      ? `<text x="112" y="486" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="15" font-weight="700">MON</text><text x="184" y="486" fill="#CBD5E1" font-family="system-ui,Segoe UI,sans-serif" font-size="18" font-weight="600">${monitorLine}</text>`
      : `<text x="112" y="486" fill="#94A3B8" font-family="system-ui,Segoe UI,sans-serif" font-size="16">Open link to inspect 3D chassis, 16-game FPS &amp; upgrade paths</text>`,

    // KPI stack (right column)
    `<rect x="776" y="286" width="340" height="102" rx="14" fill="#1C2330" stroke="#2B364B" stroke-width="1.5"/>`,
    `<text x="802" y="318" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="14" font-weight="700">1440P HIGH AVERAGE</text>`,
    `<text x="802" y="358" fill="#F8FAFC" font-family="ui-monospace,Consolas,monospace" font-size="34" font-weight="800">${escapeXml(fpsVal)}</text>`,
    `<text x="970" y="356" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="15">${escapeXml(fpsSub)}</text>`,

    `<rect x="776" y="406" width="162" height="102" rx="14" fill="#1C2330" stroke="#2B364B" stroke-width="1.5"/>`,
    `<text x="796" y="436" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="13" font-weight="700">POWER</text>`,
    `<text x="796" y="472" fill="#F8FAFC" font-family="ui-monospace,Consolas,monospace" font-size="26" font-weight="800">${escapeXml(powerVal)}</text>`,
    `<text x="796" y="496" fill="#94A3B8" font-family="system-ui,Segoe UI,sans-serif" font-size="13">${escapeXml(powerSub)}</text>`,

    `<rect x="954" y="406" width="162" height="102" rx="14" fill="#1C2330" stroke="#2B364B" stroke-width="1.5"/>`,
    `<text x="974" y="436" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="13" font-weight="700">SLOTS</text>`,
    `<text x="974" y="472" fill="#F8FAFC" font-family="ui-monospace,Consolas,monospace" font-size="26" font-weight="800">${escapeXml(slotsVal)}</text>`,
    `<text x="974" y="496" fill="#94A3B8" font-family="system-ui,Segoe UI,sans-serif" font-size="13">${escapeXml(slotsSub)}</text>`,

    // Footer line
    `<text x="84" y="556" fill="#94A3B8" font-family="ui-monospace,Consolas,monospace" font-size="18" font-weight="600">${hostLabel}${shortTag}</text>`,
    `<text x="1116" y="556" text-anchor="end" fill="#94A3B8" font-family="system-ui,Segoe UI,sans-serif" font-size="18">Indonesian PC Builder &amp; FPS Calculator</text>`,
    `</svg>`,
  ].join("");
}

function normalizeSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.href;
  } catch {
    return "";
  }
}

function serializeSafeJsonForScriptTag(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Injects dynamic OpenGraph / Twitter meta tags, Cloudflare edge routing markers,
 * and a safe JSON hydration script into index.html for `/b/:id` responses.
 *
 * @param {string} indexHtml
 * @param {{
 *   summary?: ReturnType<typeof computeSharedBuildSummary> | null,
 *   canonicalUrl: string,
 *   ogImageUrl?: string,
 *   shortId?: string,
 *   enableEdgeMeta?: boolean
 * }} params
 * @returns {string}
 */
export function injectEdgeHeadAndPayload(
  indexHtml,
  {
    summary = null,
    canonicalUrl = "",
    ogImageUrl = "",
    shortId = "",
    enableEdgeMeta = true,
    enableHistoryRouting = enableEdgeMeta,
    enableEdgeShare = enableEdgeMeta,
  } = {}
) {
  let html = String(indexHtml || "");
  const headAdditions = [];

  if (enableHistoryRouting) {
    headAdditions.push(`  <meta name="apart-routing" content="history">`);
  }
  if (enableEdgeShare) {
    headAdditions.push(`  <meta name="apart-edge-share" content="enabled">`);
  }

  if (summary && summary.valid) {
    const safeTitle = escapeHtmlAttr(summary.ogTitle);
    const safeDesc = escapeHtmlAttr(summary.ogDescription);
    const safeUrl = escapeHtmlAttr(normalizeSafeHttpUrl(canonicalUrl));
    const safeImg = escapeHtmlAttr(normalizeSafeHttpUrl(ogImageUrl));

    // Use callback replacers so `$&`, `$'`, or `$$` inside user build names are never expanded
    html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safeTitle}</title>`);
    html = html.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta name="description" content="${safeDesc}">`
    );

    if (safeUrl) headAdditions.push(`  <link rel="canonical" href="${safeUrl}">`);
    headAdditions.push(`  <meta property="og:type" content="website">`);
    headAdditions.push(`  <meta property="og:site_name" content="aPart City">`);
    headAdditions.push(`  <meta property="og:title" content="${safeTitle}">`);
    headAdditions.push(`  <meta property="og:description" content="${safeDesc}">`);
    if (safeUrl) headAdditions.push(`  <meta property="og:url" content="${safeUrl}">`);
    if (safeImg) {
      headAdditions.push(`  <meta property="og:image" content="${safeImg}">`);
      headAdditions.push(`  <meta property="og:image:type" content="image/svg+xml">`);
      headAdditions.push(`  <meta property="og:image:width" content="1200">`);
      headAdditions.push(`  <meta property="og:image:height" content="630">`);
    }
    headAdditions.push(`  <meta name="twitter:card" content="summary_large_image">`);
    headAdditions.push(`  <meta name="twitter:title" content="${safeTitle}">`);
    headAdditions.push(`  <meta name="twitter:description" content="${safeDesc}">`);
    if (safeImg) headAdditions.push(`  <meta name="twitter:image" content="${safeImg}">`);

    const payloadJson = serializeSafeJsonForScriptTag({
      id: shortId || null,
      encoded: summary.encoded,
      name: summary.customName || null,
    });

    headAdditions.push(
      `  <script id="apart-shared-build" type="application/json">${payloadJson}</script>`
    );
  }

  if (headAdditions.length === 0) return html;
  const block = `${headAdditions.join("\n")}\n</head>`;
  return html.includes("</head>")
    ? html.replace("</head>", () => block)
    : `${html}\n${headAdditions.join("\n")}`;
}
