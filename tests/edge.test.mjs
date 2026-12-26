import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { mergeCatalogDatabases } from "../js/data/catalogLoader.js";
import { encodeBuild } from "../js/share/buildCodec.js";
import { ONBOARDING_PRESETS } from "../js/ui/presets.js";
import {
  isValidShortId,
  normalizeBuildName,
  formatIdrPlain,
  deriveShortIdFromEncoded,
  computeSharedBuildSummary,
  renderOgCardSvg,
  injectEdgeHeadAndPayload,
} from "../js/share/edgePreview.js";
import {
  parseShortBuildIdFromPathname,
  isEdgeShareEnabled,
  readInjectedSharedBuild,
  requestShortShareUrl,
  fetchSharedBuildById,
} from "../js/share/edgeClient.js";
import { parseWindowFromPathname, resolveWindowFromLocation } from "../js/state/router.js";

import { onRequestPost as sharePost, onRequestGet as shareGet } from "../functions/api/share.js";
import { onRequestGet as shortBuildGet } from "../functions/b/[id].js";
import { onRequestGet as ogCardGet } from "../functions/api/og/[id].js";
import { onRequestGet as spaPassthroughGet } from "../functions/[[path]].js";

const CORE_DB = JSON.parse(
  readFileSync(new URL("../data/parts-core.json", import.meta.url), "utf8")
);
const MONITORS_DB = JSON.parse(
  readFileSync(new URL("../data/monitors.json", import.meta.url), "utf8")
);
const FULL_DB = mergeCatalogDatabases(CORE_DB, MONITORS_DB);
const INDEX_HTML = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function createMockKv() {
  const store = new Map();
  return {
    store,
    async put(key, value) {
      store.set(key, String(value));
    },
    async get(key, type) {
      if (!store.has(key)) return null;
      const val = store.get(key);
      return type === "json" ? JSON.parse(val) : val;
    },
  };
}

describe("js/share/edgePreview.js - pure summary, deterministic short IDs, OG SVG & head injection", () => {
  it("validates short IDs, sanitizes names, formats IDR, and derives deterministic 8-char IDs", async () => {
    assert.equal(isValidShortId("a7k9p2m4"), true);
    assert.equal(isValidShortId("abc123"), true);
    assert.equal(isValidShortId("short"), false);
    assert.equal(isValidShortId("BAD_ID!"), false);
    assert.equal(isValidShortId("../etc"), false);

    assert.equal(normalizeBuildName("  My <script> Rig \u2014 2026  "), "My script Rig - 2026");
    assert.equal(formatIdrPlain(26_010_000), "Rp 26.010.000");
    assert.equal(formatIdrPlain(0), "Rp 0");

    const id1 = await deriveShortIdFromEncoded("cpu:cpu-amd-ryzen-5-7600", "My Rig");
    const id2 = await deriveShortIdFromEncoded("cpu:cpu-amd-ryzen-5-7600", "my rig");
    const id3 = await deriveShortIdFromEncoded("cpu:cpu-amd-ryzen-5-5600", "My Rig");
    assert.equal(isValidShortId(id1), true);
    assert.equal(id1.length, 8);
    assert.equal(id1, id2, "Same build + case-insensitive name should deduplicate to same short ID");
    assert.notEqual(id1, id3);
  });

  it("computes accurate build summaries and renders safe XML-escaped 1200x630 OG SVGs", () => {
    const preset = ONBOARDING_PRESETS.find((p) => p.id === "gaming-balanced");
    const buildWithMon = {
      ...preset.build,
      monitor: "mon-msi-mag-274qrf-qd-e2-27-qhd-180",
    };

    const summary = computeSharedBuildSummary(buildWithMon, FULL_DB, {
      name: 'QHD <Pro> & "Silent" Rig',
      lang: "en",
    });

    assert.equal(summary.valid, true);
    assert.ok(summary.totalIdr > 20_000_000);
    assert.equal(summary.filledCoreSlots, 8);
    assert.equal(summary.totalItems, 9);
    assert.equal(summary.compatErrorCount, 0);
    assert.equal(summary.fps1440Ready, true);
    assert.ok(summary.fps1440Avg >= 60);
    assert.ok(summary.ogTitle.includes("Rp "));
    assert.ok(summary.ogDescription.includes("1440p High:"));

    const svg = renderOgCardSvg(summary, { shortId: "ab12cd34", hostLabel: "apartcity.com" });
    assert.ok(svg.startsWith("<svg "));
    assert.ok(svg.includes('width="1200" height="630"'));
    assert.ok(svg.includes("100% Compatible"));
    assert.ok(svg.includes("apartcity.com/b/ab12cd34"));
    assert.ok(svg.includes("&amp;"), "Ampersand must be XML-escaped");
    assert.equal(svg.includes("<Pro>"), false, "Raw angle brackets must be stripped/escaped");

    const fallbackSvg = renderOgCardSvg(null, { hostLabel: "apartcity.com" });
    assert.ok(fallbackSvg.includes("aPart City") && fallbackSvg.includes('width="1200" height="630"'));
  });

  it("injects OG meta tags and XSS-safe JSON hydration script into index.html", () => {
    const preset = ONBOARDING_PRESETS.find((p) => p.id === "gaming-budget");
    const summary = computeSharedBuildSummary(preset.build, FULL_DB, { name: "Budget Esports" });
    const html = injectEdgeHeadAndPayload(INDEX_HTML, {
      summary,
      canonicalUrl: "https://apartcity.com/b/a1b2c3d4",
      ogImageUrl: "https://apartcity.com/api/og/a1b2c3d4",
      shortId: "a1b2c3d4",
    });

    assert.ok(html.includes('<meta name="apart-routing" content="history">'));
    assert.ok(html.includes('<meta name="apart-edge-share" content="enabled">'));
    assert.ok(html.includes('property="og:image" content="https://apartcity.com/api/og/a1b2c3d4"'));
    assert.ok(html.includes('<script id="apart-shared-build" type="application/json">'));
    assert.ok(html.includes('"id":"a1b2c3d4"'));
    assert.equal(html.includes("</script><script>"), false);
  });
});

describe("js/share/edgeClient.js & router.js - /b/:id parsing and static zero-404 fallback", () => {
  it("parses /b/:id paths and resolves initial window to builder", () => {
    assert.equal(parseShortBuildIdFromPathname("/b/x7k9p2m4"), "x7k9p2m4");
    assert.equal(parseShortBuildIdFromPathname("/b/X7K9P2M4/"), "x7k9p2m4");
    assert.equal(parseShortBuildIdFromPathname("/b/bad"), null);
    assert.equal(parseShortBuildIdFromPathname("/builder"), null);

    assert.equal(parseWindowFromPathname("/b/x7k9p2m4"), "builder");
    assert.equal(
      resolveWindowFromLocation({ pathname: "/b/x7k9p2m4", hash: "", onboarding: { completed: false } }),
      "builder"
    );
  });

  it("disables edge fetches by default without meta tag and falls back cleanly on network errors", async () => {
    assert.equal(isEdgeShareEnabled(null), false);

    const mockDocWithoutMeta = { querySelector: () => null };
    assert.equal(isEdgeShareEnabled(mockDocWithoutMeta, { protocol: "https:" }, { onLine: true }), false);

    const mockDocWithMeta = {
      querySelector: (sel) =>
        sel === 'meta[name="apart-edge-share"]' ? { getAttribute: () => "enabled" } : null,
      getElementById: (id) =>
        id === "apart-shared-build"
          ? { textContent: JSON.stringify({ id: "a1b2c3d4", encoded: "cpu:cpu-amd-ryzen-5-5600", name: "Starter" }) }
          : null,
    };
    assert.equal(isEdgeShareEnabled(mockDocWithMeta, { protocol: "https:" }, { onLine: true }), true);
    assert.equal(isEdgeShareEnabled(mockDocWithMeta, { protocol: "https:" }, { onLine: false }), false);
    assert.equal(isEdgeShareEnabled(mockDocWithMeta, { protocol: "file:" }, { onLine: true }), false);

    const injected = readInjectedSharedBuild(mockDocWithMeta);
    assert.deepEqual(injected, {
      id: "a1b2c3d4",
      encoded: "cpu:cpu-amd-ryzen-5-5600",
      name: "Starter",
    });

    const preset = ONBOARDING_PRESETS[0].build;
    const okRes = await requestShortShareUrl({
      build: preset,
      name: "Gaming 1080p",
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, id: "ab12cd34", url: "https://apartcity.com/b/ab12cd34" }),
      }),
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.url, "https://apartcity.com/b/ab12cd34");

    const failRes = await requestShortShareUrl({
      build: preset,
      fetchImpl: async () => {
        throw new Error("Offline");
      },
    });
    assert.equal(failRes.ok, false);

    const remoteFetch = await fetchSharedBuildById("ab12cd34", {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, id: "ab12cd34", encoded: encodeBuild(preset), name: "Gaming 1080p" }),
      }),
    });
    assert.equal(remoteFetch.ok, true);
    assert.equal(remoteFetch.name, "Gaming 1080p");
  });
});

describe("Cloudflare Pages Functions - POST /api/share, GET /b/:id, GET /api/og/:id, SPA passthrough", () => {
  it("runs full share -> KV -> /b/:id HTML hydration -> /api/og/:id SVG card round-trip", async () => {
    const kv = createMockKv();
    const env = {
      APART_BUILDS: kv,
      __TEST_CATALOG_DB__: FULL_DB,
      __TEST_INDEX_HTML__: INDEX_HTML,
    };

    const preset = ONBOARDING_PRESETS.find((p) => p.id === "gaming-balanced");
    const postReq = new Request("https://apartcity.com/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ build: preset.build, name: "Balanced 1440p Rig" }),
    });

    const postResp = await sharePost({ request: postReq, env });
    assert.equal(postResp.status, 200);
    const created = await postResp.json();
    assert.equal(created.ok, true);
    assert.equal(isValidShortId(created.id), true);
    assert.equal(created.url, `https://apartcity.com/b/${created.id}`);
    assert.equal(created.ogImage, `https://apartcity.com/api/og/${created.id}`);

    // GET /api/share?id=... lookup
    const lookupResp = await shareGet({
      request: new Request(`https://apartcity.com/api/share?id=${created.id}`),
      env,
    });
    assert.equal(lookupResp.status, 200);
    const lookupJson = await lookupResp.json();
    assert.equal(lookupJson.encoded, created.encoded);
    assert.equal(lookupJson.name, "Balanced 1440p Rig");

    // GET /b/:id returns HTML with OG tags + hydration script
    const pageResp = await shortBuildGet({
      request: new Request(`https://apartcity.com/b/${created.id}`),
      env,
      params: { id: created.id },
    });
    assert.equal(pageResp.status, 200);
    assert.ok((pageResp.headers.get("Content-Type") || "").includes("text/html"));
    const pageHtml = await pageResp.text();
    assert.ok(pageHtml.includes("Balanced 1440p Rig"));
    assert.ok(pageHtml.includes(`https://apartcity.com/api/og/${created.id}`));
    assert.ok(pageHtml.includes('id="apart-shared-build"'));

    // GET /api/og/:id returns 1200x630 SVG card
    const ogResp = await ogCardGet({
      request: new Request(`https://apartcity.com/api/og/${created.id}`),
      env,
      params: { id: created.id },
    });
    assert.equal(ogResp.status, 200);
    assert.ok((ogResp.headers.get("Content-Type") || "").includes("image/svg+xml"));
    const ogSvg = await ogResp.text();
    assert.ok(ogSvg.includes('width="1200" height="630"'));
    assert.ok(ogSvg.includes("Balanced 1440p Rig"));
    assert.ok(ogSvg.includes("FPS"));

    // Invalid payloads and missing KV return clean HTTP errors
    const badPost = await sharePost({
      request: new Request("https://apartcity.com/api/share", {
        method: "POST",
        body: JSON.stringify({ encoded: "cpu:nonexistent-id" }),
      }),
      env,
    });
    assert.equal(badPost.status, 400);

    const noKvPost = await sharePost({
      request: new Request("https://apartcity.com/api/share", {
        method: "POST",
        body: JSON.stringify({ build: preset.build }),
      }),
      env: {},
    });
    assert.equal(noKvPost.status, 503);

    // Unknown /b/:id returns 404 shell without crashing
    const missingPage = await shortBuildGet({
      request: new Request("https://apartcity.com/b/zzzz9999"),
      env,
      params: { id: "zzzz9999" },
    });
    assert.equal(missingPage.status, 404);

    // SPA passthrough serves HTML with edge meta for /monitors and passes static CSS to next()
    let nextCalled = false;
    const monResp = await spaPassthroughGet({
      request: new Request("https://apartcity.com/monitors"),
      env,
      next: async () => {
        nextCalled = true;
        return new Response("next");
      },
    });
    assert.equal(monResp.status, 200);
    assert.equal(nextCalled, false);
    const monHtml = await monResp.text();
    assert.ok(monHtml.includes('<meta name="apart-routing" content="history">'));
    assert.ok(monHtml.includes('<meta name="apart-edge-share" content="enabled">'));

    const cssResp = await spaPassthroughGet({
      request: new Request("https://apartcity.com/css/base.css"),
      env,
      next: async () => {
        nextCalled = true;
        return new Response("css-passthrough");
      },
    });
    assert.equal(nextCalled, true);
    assert.equal(await cssResp.text(), "css-passthrough");

    // Security regression checks: headers, cross-origin CSRF guard, streaming payload limit, sandbox SVG CSP
    assert.ok((pageResp.headers.get("Content-Security-Policy") || "").includes("script-src 'self'"));
    assert.equal(pageResp.headers.get("X-Frame-Options"), "DENY");
    assert.ok((ogResp.headers.get("Content-Security-Policy") || "").includes("sandbox"));
    assert.equal(ogResp.headers.get("Cross-Origin-Resource-Policy"), "cross-origin");

    const crossOriginPost = await sharePost({
      request: new Request("https://apartcity.com/api/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.example",
        },
        body: JSON.stringify({ build: preset.build }),
      }),
      env,
    });
    assert.equal(crossOriginPost.status, 403);

    const oversizedPost = await sharePost({
      request: new Request("https://apartcity.com/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ encoded: "a".repeat(5000) }),
      }),
      env,
    });
    assert.equal(oversizedPost.status, 413);
  });
});
