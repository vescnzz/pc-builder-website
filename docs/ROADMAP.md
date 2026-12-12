# aPart City - Phased Evolution Roadmap (v3.3 to v5.0, Static-First / Zero-Supabase)

- **Created:** 2026-12-12
- **Starting Baseline:** aPart City v3.2 (Welcome Stage, Whoosh Pop-Up Quick Questions, Safeguards 1-2) + v3.3 (Monitor Setup Tab)
- **North-Star Goal:** Public Launch Polish + Smart Builder Tools (clean modular architecture, physics-accurate compatibility, deterministic Budget Auto-Builder / Upgrade Advisor / Build Comparison, verified Indonesian catalog data, and optional Cloudflare Edge short links)
- **Backend Policy:** **No Supabase.** Stay 100% static and offline-first (`localStorage` + `#build=...` + JSON export/import) across Phases 0-5; keep one unified web domain (`apartcity.com`) and reserve an optional Phase 6 for lightweight Cloudflare Workers + KV/D1 short links (`/b/:id`) and OpenGraph preview cards.

---

## Non-Negotiable Architecture Rules Across All Phases

1. **Pure Logic Isolation:** Every calculation engine (`compatibility.js`, `power.js`, `fps.js`, `airflow.js`, and new `value.js`, `autoBuilder.js`, `upgradeAdvisor.js`) remains pure, DOM-free ES modules runnable in both browser and `node --test`.
2. **Zero Frameworks / Zero External CDNs:** Native HTML5, CSS3, and ES Modules only. Zero `innerHTML`, zero raw hex outside `css/theme.css`, zero `U+2014` em dashes, zero decorative emoji.
3. **Guest-First & Backward-Compatible Persistence:** Preserve `pcbuilder_id_prefs_v1`, `pcbuilder_id_saved_builds_v1`, `pcbuilder_id_onboarding_v1`, and `#build=...` URL share decoding permanently.
4. **Accessibility & Mobile Floor:** WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3:1` large text & UI boundaries) across Dark/Light x 4 accents, `375x812` zero horizontal overflow, `>= 44x44px` interactive controls, full keyboard navigation, and `prefers-reduced-motion: reduce`.
5. **Single Web Domain:** Keep all tools under one domain (`/` Welcome, `/builder`, `/monitors`, `/fps`, `/compare`, `/b/:id`) so live build state, `localStorage`, and SEO authority stay unified.

---

## Roadmap Overview

| Phase | Target Version | Focus | Hosting / Infra |
|---|---|---|---|
| **Phase 0** | `v3.3` | Baseline Freeze, Doc Sync, Mobile Polish & Clean Git Commits | Static (Local / GitHub Pages) |
| **Phase 1** | `v3.4` | Codebase & Payload Modularization (CSS/JS/Data Split + Lazy `import()`) | Static |
| **Phase 2** | `v3.5` | GitHub Actions CI/CD (Tests, Schema, Contrast, Antislop, Auto Cache-Bust) | GitHub Actions + Static CDN |
| **Phase 3** | `v4.0` | Compatibility v2 (Rules 11-13) + FPS-per-Rupiah Value Badges | Static (Pure Logic) |
| **Phase 4** | `v4.1 - v4.2` | Smart PC Advisor: Budget Auto-Builder, Upgrade Advisor & Side-by-Side Compare | Static (Pure Logic) |
| **Phase 5** | `v4.3` | Real 2026 IDR Catalog Verification (Top ~50 Parts) + Flagship `.webp` Photos | Static (`assets/parts/`) |
| **Phase 6** *(Optional)* | `v5.0` | Cloudflare Workers + KV/D1 Short Links (`/b/:id`) & WhatsApp/Discord OG Cards | Cloudflare Pages + Workers |

---

## Phase 0: Baseline Freeze, Doc Sync & Clean Commits (`v3.3 Baseline`)

**Why first:** Lock down all currently uncommitted v3.2 and v3.3 (`monitorView.js`) features into clean Git history before refactoring files.

### Steps
1. **Full Test Verification:** Run `tests/test.html` (all suites including Monitor Setup) in browser and confirm 0 failures and 0 console errors on Desktop (`1440x900`) and Mobile (`375x812`).
2. **Documentation & Version Sync:**
   - Update `README.md` to match v3.2/v3.3 reality (Welcome `"Make it yourself"` splash + 4-dot loop, blurred pop-up Quick Questions, Safeguards 1-2, Monitor Setup tab, full test suite list).
   - Sync `docs/CONTRACT.md` with `PERIPHERAL_CATEGORIES` (`monitor`), `hasUnsavedBuildChanges`, and `index.html` asset query version (`?v=3.3`).
3. **Mobile Cutaway Touch Polish:** On narrow mobile (`< 480px`), make the miniature 2D `.chassis-preview` SVG cutaway display-only (or widen hit targets) so every interactive element on `375x812` meets `>= 44x44px` consistently while the 8 full-size slot cards sit immediately below.
4. **Milestone Commits:** Commit cleanly in logical slices (v3.2 Welcome/Pop-Up/Safeguards, then v3.3 Monitor Setup + docs/tests) and push to `main`.

### Exit Gate
- Clean `git status`, all browser suites passing, `0` em dashes / raw hex / `innerHTML`, `0` console errors.

---

## Phase 1: Modular Architecture, Lazy Loading & Data Split (`v3.4 Architecture`)

**Why now:** `css/components.css` (~4,478 lines / 129 KB), `js/main.js` (~1,772 lines), and `data/components.json` (~151 KB) are large enough that adding v4 tools directly into them will slow down both development and mobile load times.

### Steps
1. **Split `css/components.css` by Feature Domain** (keep `css/theme.css` as the single color token source):
   - `css/controls.css` (buttons, inputs, segmented switches, status tags, header, active build bar, toast)
   - `css/welcome.css` (Welcome stage, 1.5s intro, 4-slide loop, blurred whoosh Quick Questions pop-up)
   - `css/builder.css` (Live Build Hero, purpose-matched presets, 4-tier workbench, summary panel, cutaway, part art)
   - `css/pc3d.css` (Tier 04 3D chassis archetypes, hinge glass, airflow streamlines)
   - `css/monitors.css` (Monitor Setup hero, filters, cards)
   - `css/fps.css` (16-game FPS Calculator layout and bars)
   - `css/overlays.css` (catalog drawer, settings tab, saved build showcase, modals)
2. **Split `js/main.js` by Responsibility:**
   - `js/state/store.js`: centralized reactive app state, snapshots, and persistence hydration.
   - `js/state/actions.js`: build mutations, overwrite guard (`requestOverwriteOrRun`), save/import/export, onboarding actions.
   - `js/state/router.js`: clean route & `#build=...` hash coordination (supports clean History API paths `/builder`, `/monitors`, `/fps` when hosted on Cloudflare Pages while remaining 100% compatible with GitHub Pages).
   - `js/main.js`: slim app bootstrap and selective render orchestrator (`< 350` lines).
3. **Dynamic `import()` Lazy-Loading for Secondary Views:**
   - Load `welcomeView.js` + core builder immediately; dynamically `import()` `pcModel3d.js`, `model3dOverlay.js`, `monitorView.js`, `fpsView.js`, and `buildShowcase.js` on demand with calm skeleton/loading states (`R-27`).
4. **Split Catalog Data Payloads:**
   - Separate `data/components.json` into `data/parts-core.json` (8 PC categories) and `data/monitors.json` (loaded on demand when opening Monitor Setup or decoding a build with a monitor).
   - Provide a thin loader helper so existing pure logic functions and tests work seamlessly with merged or split datasets.

### Exit Gate
- Initial Welcome / Builder JS & data transfer drops noticeably, zero regression across all browser and Node tests, every tab loads cleanly on first click and repeat click.

---

## Phase 2: Automated Quality Gates & Static CI/CD (`v3.5 CI/CD`)

**Why now:** Because Node.js is not installed on the local Windows dev machine, GitHub Actions gives free automated verification on every push so regressions can never slip through.

### Steps
1. **Add `.github/workflows/ci.yml`** running automatically on push & pull request:
   - Run `node --test tests/logic.test.mjs tests/share.test.mjs` (plus new `onboarding` & `value` unit tests).
   - Run a small CI validation script (`scripts/verify-repo.mjs`) checking:
     - Valid JSON schema and unique IDs across `data/parts-core.json` and `data/monitors.json`.
     - Zero compatibility errors and valid PSU headroom across all `STARTER_PRESETS` and `ONBOARDING_PRESETS`.
     - Zero raw hex literals outside `css/theme.css`, zero `innerHTML`, zero `U+2014` em dashes, zero decorative emoji.
     - Full ID/EN key parity in `js/ui/i18n.js`.
     - Automated WCAG 2.1 AA contrast check across Dark & Light x 4 accents (solid + alpha-composited surfaces).
2. **Add Static Deploy & Auto Cache-Busting Workflow:**
   - Deploy automatically to GitHub Pages (or Cloudflare Pages) on green `main` builds.
   - Stamp asset query strings (`?v=<git-sha>`) automatically in the deploy artifact so browsers never serve stale CSS/JS after updates.

### Exit Gate
- Green CI workflow badge on `main`, automated deploy live, zero manual cache-busting chores.

---

## Phase 3: Compatibility v2 & FPS-per-Rupiah Value Badges (`v4.0 Core Engine`)

**Why this order:** Upgrading the compatibility and value math first gives the Budget Auto-Builder and Upgrade Advisor in Phase 4 rock-solid foundations.

### Steps
1. **Enrich Physical Fit Specs in `data/parts-core.json`:**
   - Add `psu_form_factors_supported` (e.g. `["ATX"]` or `["SFX"]` or `["ATX", "SFX"]`) and `radiator_support_mm` (`{ top: [240, 280], front: [240, 360] }`) to all 26 cases.
   - Add `radiator_mm` (`240` / `280` / `360`) to all AIO coolers.
2. **Add 3 Real-World Compatibility Rules to `js/logic/compatibility.js` (Rules 11-13):**
   - **Rule 11 (`psu-case-form-factor`, `error`):** Blocks full-size ATX PSUs inside SFX-only SFF cases (such as Fractal Design Terra, Lian Li A4-H2O, NZXT H1 V2).
   - **Rule 12 (`cooler-case-radiator`, `error`):** Checks AIO `radiator_mm` against `case.specs.radiator_support_mm` (top or front).
   - **Rule 13 (`cpu-ram-memory-type`, `error`):** Checks `cpu.specs.memory_types` against `ram.specs.type` even before a motherboard is selected.
3. **Build Pure Value Scoring Module (`js/logic/value.js`):**
   - Computes transparent **Performance-per-Rupiah** scores for GPUs and CPUs using existing `fps.js` benchmark scores divided by `price_idr` (within category / resolution tier).
   - Exports top-value flag (`isBestValue`) and normalized value score (`0..100`) without duplicating any FPS formulas.
4. **Surface Value Badges in Catalog Drawer (`js/ui/pickerDrawer.js`):**
   - Add a `Nilai Terbaik` / `Best Value` sort option for CPU and GPU categories.
   - Show at most 1 compact `Best Value` / `Paling Worth It` tag on qualifying rows (automatically hidden when `prefs.priceMode === 'off'`).
5. **Expand Test Suites:** Add deterministic unit tests for Rules 11-13 and `value.js` in `tests/logic.test.mjs` and `tests/test.html`.

### Exit Gate
- All 13 compatibility rules verified (pass + fail cases), zero false positives on existing presets, drawer value sort works in ID/EN and hides cleanly when prices are off.

---

## Phase 4: Smart PC Advisor Tools (`v4.1 - v4.2`)

**Why this makes the project 100x better:** Transforms aPart City from a manual part picker into an intelligent, transparent PC decision engine, running at `0ms` offline with zero backend or AI API cost.

### Sub-Phase 4A: Budget-First Auto-Builder (`v4.1`)
1. **Pure Optimizer (`js/logic/autoBuilder.js`):**
   - Inputs: `budgetIdr`, `purpose` (`gaming` | `editing` | `work`), `includeMonitor` (`boolean`), `preferCompact` (`boolean`, optional).
   - Uses deterministic budget-split curves per purpose + `value.js` + `checkCompatibility()` + `estimatePower()` to assemble a 100%-compatible 8-slot rig (and matched monitor when toggled) within budget, plus a short human-readable rationale per choice ("Why these parts?").
   - Gracefully handles edge cases: budget below cheapest possible build returns an honest minimum-viable estimate + clear message (`R-27`).
2. **Auto-Builder UI (`js/ui/autoBuilderModal.js`):**
   - Triggered from PC Builder Hero (or Quick Questions Step 3 as "Generate for my exact budget").
   - Quick IDR budget chips (e.g. `8 Jt`, `12 Jt`, `18 Jt`, `25 Jt`, `40 Jt`) + custom Rp input, live preview of generated rig + estimated 1080p/1440p FPS, and `"Use This Build"` guarded by Safeguard 1 (`hasUnsavedBuildChanges`).

### Sub-Phase 4B: Upgrade Advisor (`v4.2`)
1. **Pure Upgrade Engine (`js/logic/upgradeAdvisor.js`):**
   - Inputs: current `build`, `upgradeBudgetIdr`, `resolution` (`1080p` | `1440p` | `4k`), `purpose`.
   - Simulates single-part upgrades (GPU, CPU, RAM, Storage) and smart paired upgrades (e.g., GPU + higher-wattage PSU when current PSU headroom would fail Rule 9).
   - Strictly filters candidates through `checkCompatibility()` (socket, GPU length, cooler height, PSU form factor) and ranks the top 3 upgrades by real FPS gain (`estimateFps()` delta) and FPS-per-Rupiah efficiency.
2. **Upgrade Advisor UI (`js/ui/upgradeAdvisorView.js`):**
   - Launches from PC Builder Summary or Saved Builds ("Find Best Upgrade for This Rig").
   - Displays before/after FPS bar diff, bottleneck shift, fit warnings (if any), and 1-click **"Apply Upgrade"** (guarded cleanly with undo toast).

### Sub-Phase 4C: Side-by-Side Build Comparison (`v4.2`)
1. **Pure Diff Helper (`js/logic/compare.js`):**
   - Computes structured comparison between Build A and Build B: price delta (Rp / USD), per-slot part differences, estimated wattage + PSU headroom, case volume + `estimateAirflow()` rating delta, and 16-game FPS delta at selected resolution/quality.
2. **Comparison Overlay/View (`js/ui/compareView.js`):**
   - Accessible from Saved Builds (`#showcase-root`) and Summary panel ("Compare Builds").
   - Lets users pick any two builds (Current Build, any Saved Build, or any Preset) and inspect side-by-side on desktop (`2-column diff`) or stacked delta cards on mobile `375x812` with zero overflow.

### Exit Gate
- Full unit tests for `autoBuilder.js`, `upgradeAdvisor.js`, and `compare.js` (including tight budgets, iGPU builds, and SFF cases), WCAG AA + `375x812` mobile verified across all 3 tools.

---

## Phase 5: Catalog Verification & Flagship Hardware Photos (`v4.3 Real Market Data`)

**Why now:** Real prices and crisp photography on the most visible hardware build immediate trust with Indonesian buyers.

### Steps
1. **Verify Top ~50 Popular Components & Monitors:**
   - Cross-check specs (socket, length, height, TDP/TGP, wattage, panel specs) and update `price_idr` to verified 2026 Indonesian retail/marketplace ranges for all preset parts + top popular CPUs, GPUs, boards, cases, and monitors.
   - Update verified entries from `data_status: "sample"` to `data_status: "verified"` and record `last_updated` (ISO date) in catalog metadata, displayed subtly in the catalog drawer and summary footer.
2. **Flagship Local `.webp` Photo Drop-In (`assets/parts/`):**
   - Add clean, lightweight local `.webp` product images (`<= 40 KB`, 3:2 studio framing) for flagship GPUs, popular cases, and featured monitors, registered in `assets/parts/manifest.json`.
   - Retain bespoke offline SVGs (`partArt.js`) as instant zero-CLS fallbacks for all remaining parts and offline/broken-image safety.
3. **Optional Marketplace / Affiliate Links:**
   - Populate verified `buy_url` entries where desired while keeping live Tokopedia / Shopee / Blibli search links automatic for every component.

### Exit Gate
- All verified items pass strict schema + compatibility checks, zero 404 image requests, zero CLS (`aspect-ratio: 3 / 2` locked), total added image footprint kept lightweight and lazy-loaded.

---

## Phase 6 (Optional / Post-Launch): Zero-Supabase Edge Share Links & Rich Previews (`v5.0 Social Edge`)

**Why optional and last:** Phases 0-5 deliver a complete, zero-cost public launch. Add Phase 6 only when you are ready to host on **Cloudflare Pages + Workers** for viral WhatsApp/Discord/X sharing, with zero Supabase dependency.

### Steps
1. **Cloudflare Pages + Workers on One Domain (`apartcity.com`):**
   - Static app hosted on Cloudflare Pages (`$0` free tier, global edge CDN).
   - Add two lightweight Workers endpoints under the same domain:
     - `POST /api/share`: validates payload via your existing `js/share/buildCodec.js`, stores canonical build string in **Cloudflare KV** (or **Cloudflare D1**), and returns `https://apartcity.com/b/<shortId>`.
     - `GET /b/:id`: fetches build from KV/D1, computes summary via your existing pure `js/logic/*` modules directly inside the Worker, injects `<meta property="og:title">`, `<meta property="og:description">`, and a dynamic `/api/og/:id` SVG/PNG preview card (build name, total IDR, CPU+GPU, 1440p FPS avg), then loads the app pre-hydrated with that build.
2. **Graceful Offline Fallback:**
   - Client "Copy Link" uses short `/b/:id` link when online on `apartcity.com`, and falls back seamlessly to `#build=...` offline or on local/GitHub Pages hosting.
3. **Optional Future Extension (Same Cloudflare D1 Stack):**
   - Curated / moderated **Community Builds** gallery ("Best 10 Jt / 15 Jt / 25 Jt Builds") with 1-click **"Fork in PC Builder"** (still zero Supabase needed).

### Exit Gate
- Pasting `https://apartcity.com/b/<id>` in WhatsApp / Discord / X renders a crisp rich preview card with accurate IDR total & FPS, and opens directly into the matching build in under 1 second.
