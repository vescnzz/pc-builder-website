/**
 * Google Sheet CSV -> data/prices-live.json Price Overlay Sync (aPart City v5.2).
 * Zero external dependencies - runs on Node 20/22.
 *
 * Usage:
 *   node scripts/sync-prices-sheet.mjs "https://docs.google.com/spreadsheets/d/.../pub?output=csv"
 *   PRICE_SHEET_CSV_URL="..." node scripts/sync-prices-sheet.mjs
 *   node scripts/sync-prices-sheet.mjs --fx-only
 *
 * Expected Google Sheet columns (header row, case-insensitive):
 *   id, price_idr, trend, note
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CORE_PATH = join(ROOT, "data/parts-core.json");
const MONITORS_PATH = join(ROOT, "data/monitors.json");
const LIVE_PRICES_PATH = join(ROOT, "data/prices-live.json");
const FX_API_URL = "https://open.er-api.com/v6/latest/USD";
const VALID_TRENDS = new Set(["up", "down", "stable"]);
const MAX_CSV_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 15000;

function assertSafePublicHttpsUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("CSV URL is not a valid URL.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`CSV URL must use https:// (got ${parsed.protocol}).`);
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(?:1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw new Error(`CSV URL host "${host}" is blocked (private/loopback address).`);
  }
  return parsed.href;
}

function loadCatalogIds() {
  const core = JSON.parse(readFileSync(CORE_PATH, "utf8"));
  const monitors = JSON.parse(readFileSync(MONITORS_PATH, "utf8"));
  const ids = new Set();
  for (const item of [...(core.components || []), ...(monitors.components || [])]) {
    if (item && typeof item.id === "string") ids.add(item.id);
  }
  return ids;
}

function loadExistingOverlay() {
  if (!existsSync(LIVE_PRICES_PATH)) {
    return {
      schema_version: 1,
      currency: "IDR",
      updated_at: new Date().toISOString().slice(0, 10),
      usd_idr_rate: 18380,
      source: "Indonesian Retail & Global FX Overlay",
      sheet_columns: ["id", "price_idr", "trend", "note"],
      prices: {},
    };
  }
  return JSON.parse(readFileSync(LIVE_PRICES_PATH, "utf8"));
}

/**
 * RFC 4180 compliant minimal CSV parser (handles quoted cells and commas).
 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
      i += 1;
    } else if (ch === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.length > 0));
}

function parsePriceIdr(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const digits = String(raw).replace(/[^0-9]/g, "");
  if (!digits) return null;
  const val = Number.parseInt(digits, 10);
  if (!Number.isFinite(val) || val < 10000 || val > 500_000_000) return null;
  return val;
}

async function fetchLiveUsdIdrRate(fallbackRate) {
  try {
    const resp = await fetch(FX_API_URL, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!resp.ok) return fallbackRate;
    const data = await resp.json();
    const rate = data?.rates?.IDR;
    if (typeof rate === "number" && Number.isFinite(rate) && rate >= 10000 && rate <= 30000) {
      return Math.round(rate);
    }
  } catch (err) {
    console.warn(`FX fetch skipped (${err?.message || "offline"}), keeping ${fallbackRate}.`);
  }
  return fallbackRate;
}

async function main() {
  const args = process.argv.slice(2);
  const fxOnly = args.includes("--fx-only");
  const mergeMode = args.includes("--merge");
  const urlArg = args.find((a) => !a.startsWith("--"));
  const csvUrl = (urlArg || process.env.PRICE_SHEET_CSV_URL || "").trim();

  const existing = loadExistingOverlay();
  const validIds = loadCatalogIds();
  const nextRate = await fetchLiveUsdIdrRate(existing.usd_idr_rate || 18380);
  let nextPrices = { ...(existing.prices || {}) };
  let appliedRows = 0;
  let skippedRows = 0;

  if (!fxOnly) {
    if (!csvUrl) {
      console.error(
        "Missing Google Sheet CSV URL. Pass it as an argument, set PRICE_SHEET_CSV_URL, or pass --fx-only."
      );
      process.exit(1);
    }

    const safeCsvUrl = assertSafePublicHttpsUrl(csvUrl);
    const resp = await fetch(safeCsvUrl, {
      headers: { accept: "text/csv,text/plain,*/*" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!resp.ok) {
      console.error(`Failed to fetch CSV (${resp.status} ${resp.statusText}).`);
      process.exit(1);
    }
    const contentLength = Number.parseInt(resp.headers.get("content-length") || "", 10);
    if (Number.isFinite(contentLength) && contentLength > MAX_CSV_BYTES) {
      console.error(`CSV response exceeds ${MAX_CSV_BYTES} byte safety limit.`);
      process.exit(1);
    }
    const csvText = await resp.text();
    if (Buffer.byteLength(csvText, "utf8") > MAX_CSV_BYTES) {
      console.error(`CSV body exceeds ${MAX_CSV_BYTES} byte safety limit.`);
      process.exit(1);
    }
    const rows = parseCsv(csvText);
    if (rows.length < 2) {
      console.error("CSV has no data rows beneath header.");
      process.exit(1);
    }

    const headers = rows[0].map((h) => h.toLowerCase().trim());
    const idIdx = headers.indexOf("id");
    const priceIdx = headers.indexOf("price_idr");
    const trendIdx = headers.indexOf("trend");
    const noteIdx = headers.indexOf("note");

    if (idIdx === -1 || priceIdx === -1) {
      console.error('CSV header must include "id" and "price_idr" columns.');
      process.exit(1);
    }

    if (!mergeMode) {
      nextPrices = {};
    }

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      const id = (cols[idIdx] || "").trim().toLowerCase();
      const priceIdr = parsePriceIdr(cols[priceIdx]);
      const rawTrend = trendIdx >= 0 ? (cols[trendIdx] || "").trim().toLowerCase() : "stable";
      const rawNote = noteIdx >= 0 ? (cols[noteIdx] || "").trim() : "";

      if (!id || !validIds.has(id)) {
        console.warn(`Row ${i + 1}: skipped unknown catalog id "${id}".`);
        skippedRows += 1;
        continue;
      }
      if (priceIdr === null) {
        console.warn(`Row ${i + 1}: skipped invalid price_idr for "${id}".`);
        skippedRows += 1;
        continue;
      }

      const entry = {
        price_idr: priceIdr,
        trend: VALID_TRENDS.has(rawTrend) ? rawTrend : "stable",
      };
      if (rawNote) {
        entry.note = rawNote.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\u2014/g, "-").trim().slice(0, 120);
      }
      nextPrices[id] = entry;
      appliedRows += 1;
    }

    if (appliedRows === 0) {
      console.error("No valid catalog rows parsed from CSV; aborting without overwriting prices-live.json.");
      process.exit(1);
    }
  }

  const output = {
    schema_version: 1,
    currency: "IDR",
    updated_at: new Date().toISOString().slice(0, 10),
    usd_idr_rate: nextRate,
    source: fxOnly ? existing.source || "Indonesian Retail & Global FX Overlay" : "Google Sheet CSV & Global FX Overlay",
    sheet_columns: ["id", "price_idr", "trend", "note"],
    prices: nextPrices,
  };

  writeFileSync(LIVE_PRICES_PATH, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  console.log(
    `Updated data/prices-live.json: usd_idr_rate=${nextRate}, entries=${Object.keys(nextPrices).length}` +
      (fxOnly ? " (fx-only mode)" : ` (applied=${appliedRows}, skipped=${skippedRows})`)
  );
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
