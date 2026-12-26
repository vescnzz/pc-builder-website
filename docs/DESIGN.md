# aPart City v3.0 - v3.3: Visual, Structural, and Technical Design Specification

Phase 1 deliverable of the `Plan > Mockup > Build` workflow for **aPart City v3.0** (evolving and rebranding PartCraft v2.1), updated with the shipped **v3.1 "Make It Feel Alive" refresh** (Section 9), the **v3.2 Welcome Stage, Animated 4-Slide Showcase & 3-Step Quick Questions Onboarding** (Section 10), and the **v3.3 Monitor Setup Tab, Indonesian Marketplace Pricing Calibration, Workstation GPUs & Anti-Slop Visual/Copy Restraint** (Section 11).

> [!IMPORTANT]
> **v3.1 - v3.3 Shipped Baseline**: Sections 1-8 below preserve the original Phase 1 v3.0 design blueprint. **Section 9 (`v3.1 Addendum`)** documents the restored **v2.1 Dark `#0D1016` / `#151A23` + Cyan** default and **Light `#F4F6F9`** + 4 accents, Live Build Hero, Tier 04 3D Case + `js/logic/airflow.js`, and `#active-build-window` inline rename. **Section 10 (`v3.2 Addendum`)** specifies the Welcome page, 4-slide bespoke SVG showcase, and 3-step onboarding pop-up. **Section 11 (`v3.3 Addendum`)** specifies the top-level **Monitor Setup Tab** (`PC Builder | Monitor | FPS Calculator`), Official Store Indonesian marketplace pricing calibration for CPU/GPU/RAM/Storage/Monitors, 8 professional workstation editing GPUs (NVIDIA Quadro, RTX Ada, Radeon PRO), solid card surfaces without radial glow blobs, cyan accent restraint, solid borders (zero `dashed` lines), and concise copy free of `(...)` parenthetical explanations.

**Contract Alignment (`docs/CONTRACT.md`)**:
- Vanilla HTML5, CSS3, and ES modules only. Zero UI frameworks, zero bundlers, zero external CDN assets, and zero external web fonts.
- Zero `innerHTML` usage across all UI modules; all HTML and SVG nodes are constructed via native DOM builders (`el()`, `document.createElementNS()`, and `textContent`).
- Zero raw hex color literals outside `css/theme.css`; all rules in `css/base.css` and `css/components.css` consume semantic CSS custom properties (`var(--...)`).
- Pure DOM-free logic and share modules (`js/logic/*`, `js/share/*`) remain runnable in Node (`node --test`).
- Preserve existing client persistence keys (`pcbuilder_id_prefs_v1`, `pcbuilder_id_saved_builds_v1`) and URL share format (`#build=<encoded>`).
- Default user-facing language remains Bahasa Indonesia (`id`) with full English (`en`) parity in `js/ui/i18n.js`.
- Accessibility floor: WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3:1` large text and interactive UI boundaries), full keyboard navigation with visible focus rings, mobile `375x812` zero horizontal overflow, and `>= 44px` interactive tap targets on mobile.

---

## 1. Brand Identity and Rebrand (PartCraft to aPart City v3.0)

### 1.1 Naming and Wordmark Architecture
- **Product Name**: `aPart City` (exact casing preserved in both Bahasa Indonesia and English; never translated or uppercased into `APARTCITY` in primary display headings).
- **Document Title**: `aPart City | PC Builder & FPS Calculator` (in `index.html` `<title>` and `js/main.js` `document.title`).
- **Typographic Wordmark (Logo Removed)**:
  - The legacy PartCraft CPU-chip icon container (`<span class="brand-mark">` calling `createIcon('cpuChip', 26)` in `js/ui/header.js`) and its `.brand-mark` CSS styling are **completely removed**.
  - `#app-header` renders a clean, architectural typographic wordmark inside `.brand-title-line`:
    - `aPart` rendered in `--font-display`, weight `500`, tight tracking (`-0.025em`), color `var(--text-primary)`.
    - `City` rendered in `--font-display`, weight `800`, color `var(--text-primary)`, separated by a normal space and paired with a compact monospace `.brand-version` (`v3.0`) tag styled with `var(--accent-text)` and `var(--accent-soft)` fill so the wordmark stays clean across all 4 accents.
  - Sub-tagline (`.brand-tagline`) uses concise functional copy under `--text-secondary`:
    - ID: `Konfigurator rakitan PC, cek kompatibilitas, model 3D casing, dan estimasi FPS.`
    - EN: `PC build configurator, compatibility checks, 3D chassis view, and FPS estimator.`

### 1.2 Old Favicon Removal and Replacement
- Remove the legacy PartCraft CPU-chip inline SVG `<link rel="icon">` from `index.html` (which drew a dark slate square with a cyan CPU die box).
- Replace it with a clean, minimal typographic monogram SVG data URI (`viewBox="0 0 32 32"`): warm studio stone rounded tile (`#F6F3EE`) with crisp espresso-charcoal border (`#1C1917`) and bold geometric `aP` letterforms (`#1C1917`), containing zero CPU-chip graphics or circuit pins.

### 1.3 Brand String Migration Map
| Surface / File | Legacy PartCraft Copy | aPart City v3.0 Replacement |
|---|---|---|
| `index.html` `<title>` & `<meta name="description">` | `PartCraft \| PC Builder & FPS Calculator` | `aPart City \| PC Builder & FPS Calculator` |
| `index.html` loading & `<noscript>` | `Memuat PartCraft...` / `PartCraft membutuhkan JavaScript...` | `Memuat aPart City...` / `aPart City membutuhkan JavaScript...` |
| `js/ui/i18n.js` `appTitle` / `versionTag` | `PartCraft` / `v2.1` | `aPart City` / `v3.0` |
| `js/ui/i18n.js` `mastheadKicker` | `PARTCRAFT WORKBENCH \| ...` | `APART CITY WORKBENCH \| KATALOG KOMPONEN POPULER` (EN: `APART CITY WORKBENCH \| CURATED HARDWARE CATALOG`) |
| `js/ui/fpsView.js` kicker | `PARTCRAFT \| BENCHMARK ESTIMATOR` | `APART CITY \| BENCHMARK ESTIMATOR` |
| `js/ui/i18n.js` `settingsTabTitle` | `Pengaturan PartCraft` | `Pengaturan aPart City` (EN: `aPart City Settings`) |
| `js/ui/i18n.js` `footerLeft` / `footerRightLive` | `PartCraft: ...` / `PartCraft v2.1: ...` | `aPart City: ...` / `aPart City v3.0: <n> komponen` |
| `js/ui/buildShowcase.js` `buildShoppingListText` | `=== <name> (PartCraft) ===` | `=== <name> (aPart City) ===` |
| `js/main.js` JSON export filename | `partcraft-builds.json` | `apart-city-builds.json` (import continues accepting any valid saved-builds JSON array/object) |

---

## 2. Antislop DURING Dials, Typography, R-31 Surface Table, and Dose Caps

### 2.1 Antislop DURING Dials
- **`ENERGY: 2`** (Studio Technical Restraint): Calm drafting-table precision. Hardware information, compatibility telemetry, and dimensional fit take visual priority over decorative chrome. Color accents are reserved strictly for active navigation, primary CTAs, selected slots, PSU headroom fill, and subtle SVG technical traces.
- **`RHYTHM: 3`** (Tiered Workbench Cadence): Clear architectural progression from top to bottom: `#app-header` (brand + primary window switch + global tools) -> `#active-build-window` (slim build identity bar) -> 2-column desktop workbench (`minmax(0, 1fr)` builder column + sticky `var(--sidebar-width)` summary/schematic column) -> 3 distinct slot rhythms (`TIER 01` 2-up Core Engine, `TIER 02` vertical Platform Rack, `TIER 03` 3-up Foundation).
- **`MOTION: 2`** (Functional, Controlled Transitions):
  - Fast hover/focus state changes: `--transition-fast: 150ms ease`.
  - Structural transitions (drawer slide, bar width, 3D camera snap): `--transition-base: 220ms cubic-bezier(0.22, 1, 0.36, 1)`.
  - 3D side-panel hinge open/close: `320ms cubic-bezier(0.22, 1, 0.36, 1)`.
  - Airflow directional stream dashes animate only while the user explicitly toggles airflow ON and `prefers-reduced-motion: no-preference`.
  - Zero infinite pulsing badges, zero idle floating/bouncing icons, zero auto-rotating 3D turntables.

### 2.2 Antislop Hard Gates
- **Zero `U+2014` em dashes** anywhere in UI strings, HTML, comments, or documentation. Use plain hyphens (`-`), colons (`:`), pipes (`|`), or parentheses.
- **Zero decorative emoji** anywhere in headings, labels, status chips, toasts, or docs. Status always pairs a crisp native SVG icon with explicit text.
- **Zero decorative colored left stripes** on cards or callout boxes.
- **Badge Discipline**: Maximum 1 compatibility status tag in a slot card header; maximum 1 source badge plus 1 optional unsaved indicator inside `#active-build-window`.
- **Scroll Preservation**: Selective re-renders (`renderWorkspaceOnly`, `renderHeaderOnly`, `renderActiveBuildBarOnly`) preserve `window.scrollX` / `window.scrollY` and restore focus when controls re-render.

### 2.3 Local Zero-CDN Typography Stack
| Token | Font Stack | Role |
|---|---|---|
| `--font-display` | `"Segoe UI Variable Display", "Bahnschrift", "DIN Alternate", system-ui, -apple-system, "Segoe UI", sans-serif` | `aPart City` wordmark, masthead & tier titles, large price/FPS KPI numerals |
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif` | Body text, component names, controls, compatibility messages, beginner descriptions |
| `--font-mono` | `ui-monospace, "Cascadia Mono", "Segoe UI Mono", Consolas, monospace` | Slot indices (`01`-`08`), wattages, mm clearances, RAM timings, FPS readouts, version tags |

**Type Scale & Numeric Alignment**:
- `--text-xs: 0.75rem` (12px: micro metadata, kickers, 1% low labels; never used for long body paragraphs)
- `--text-sm: 0.875rem` (14px: buttons, specs, active build bar, drawer metadata)
- `--text-base: 0.9375rem` (15px: primary body and component names)
- `--text-lg: 1.0625rem` (17px: tier headings, Core Engine titles)
- `--text-xl: 1.25rem` (20px: masthead heading, overlay sheet headings)
- Wordmark scale: `clamp(1.375rem, 2.2vw, 1.75rem)`, line-height `1.1`.
- KPI Hero numeral (FPS average & total estimate): `clamp(1.75rem, 3vw, 2.35rem)`, `font-variant-numeric: tabular-nums`.

### 2.4 R-31 One-Line Purpose Table (Major UI Surfaces)
| Surface / Mount Point | Single Non-Overlapping Purpose (R-31) |
|---|---|
| `#app-header` | Displays the `aPart City` wordmark and hosts primary window navigation (`PC Builder` / `FPS Calculator`) plus global language, Saved Builds, and Settings triggers. |
| `#active-build-window` | Displays the currently loaded build identity, origin (`Preset` / `Saved` / `Shared` / `Custom` / `Empty`), unsaved edit state, slot count, and quick Save/Switch controls directly beneath the header. |
| `#app-banner` | Stays completely empty during normal operation and surfaces only critical data-load fallback notices when `data/components.json` fails to load. |
| `.workbench-masthead` | Frames the PC Builder workspace with current build cost/progress KPI and 1-click starter preset buttons. |
| `.hardware-tier` (Tier 01, 02, 03) | Presents all 8 hardware slots in a single continuous vertical scroll with bespoke hardware visuals, compatibility status tags, specs, and marketplace search links. |
| `.chassis-card` | Renders an interactive 2D SVG cutaway schematic with hover/focus zone tooltips and the trigger to launch the Tier 04 3D Chassis viewer. |
| `#build-summary-panel` | Provides a sticky live telemetry readout of total estimate, rough PSU wattage headroom bar, compatibility issues list, and Save / Copy Link / Reset actions. |
| `.mobile-summary-bar` | Gives mobile (`< 1080px`) users an immediate top summary of slots/cost, wattage, and issue count with a jump link to `#build-summary-panel`. |
| `#drawer-root` | Slides over the right viewport to search, filter, sort, and pick components for a single selected category without losing main scroll position. |
| `#model3d-root` | Opens the focused Tier 04 3D Chassis viewer overlay supporting 360-degree drag/keyboard orbit, side-panel opening, and toggleable intake/exhaust airflow visualization. |
| `#settings-root` | Centralizes appearance preferences (Warm Studio Light / Warm Obsidian Dark, 4 accents, density, language, currency) and beginner guidance toggles. |
| `#showcase-root` | Lets users inspect saved builds, copy a plain-text WhatsApp/chat shopping list, open marketplace search links, and launch the 3D view for any saved rig. |
| `#modal-root` | Handles focused single-task dialogs for saving/renaming/importing builds, confirming build reset, and manual URL copy fallback. |
| `#toast-root` | Delivers brief, non-blocking bottom-right status confirmations and validation alerts (such as FPS Calculator missing CPU/GPU). |
| `.fps-container` | Renders the dedicated 16-game FPS Calculator window with resolution/quality selectors, average FPS KPI, CPU/GPU balance readout, VRAM warning, and genre-filterable benchmark bars. |
| `.side-rail` | Provides subtle architectural drafting tick marks in outer desktop margins (`>= 1440px`), strictly `aria-hidden="true"` and zero interaction. |

### 2.5 Glass, Shadow, and Glow Dose Caps
| Effect | Allowed Surfaces | Strict Cap / Prohibition |
|---|---|---|
| Backdrop blur (`backdrop-filter: blur(8px)`) | Overlay scrims only (`#drawer-root`, `#model3d-root`, `#settings-root`, `#showcase-root`, `#modal-root`) | `0px` blur on `#app-header`, `#active-build-window`, slot cards, summary panel, and FPS cards. |
| Elevation shadows | Floating layers only (`--shadow-popover`, `--shadow-drawer`, `--shadow-modal`, `--shadow-toast`) plus 3D rig ground shadow (`--pc3d-shadow`) | Flat resting cards and slot bays use `1px` borders (`--border-subtle` / `--border-default`) and tonal background contrast instead of drop shadows. |
| Glow / Neon bloom | None | Zero `text-shadow` glow and zero colored outer `box-shadow` bloom on buttons or cards. Keyboard focus uses sharp `2px solid var(--accent-focus)` with `outline-offset: 2px`. |

---

## 3. Theme Token Architecture (Warm Studio Light Default + Warm Obsidian Dark)

### 3.1 Theme Default and Migration Rules
- **Default Theme**: **Warm Studio Light** (`data-theme="light"`).
  - `index.html`: `<html lang="id" data-theme="light" data-accent="cyan" data-density="comfortable">`
  - `js/ui/prefs.js`: `DEFAULT_PREFS.theme = 'light'` (keeps `PREFS_KEY = 'pcbuilder_id_prefs_v1'`).
  - Anti-FOUC inline script in `index.html` continues reading `pcbuilder_id_prefs_v1`; returning users who explicitly saved `theme: 'dark'` retain dark mode seamlessly, while fresh sessions load Warm Studio Light without flash.
  - Settings overlay (`#settings-root`) presents **Warm Studio Light** (`Terang Studio` / `Warm Studio Light`) and **Warm Obsidian Dark** (`Gelap Obsidian` / `Warm Obsidian Dark`) options cleanly.

### 3.2 Complete Core and v3.0 Semantic Token Table (Warm Studio Light vs Warm Obsidian Dark)
Every existing token from `css/theme.css` is preserved so zero CSS selectors break, and new v3.0 token families (`--active-bar-*`, `--art-*`, `--airflow-*`, and enhanced `--pc3d-*`) are added cleanly.

| Token | Warm Studio Light (`:root`, `[data-theme="light"]`) | Warm Obsidian Dark (`[data-theme="dark"]`) | Purpose |
|---|---|---|---|
| `color-scheme` | `light` | `dark` | Native scrollbars and form controls |
| `--bg-page` | `#F6F3EE` | `#121110` | Main warm studio stone / warm obsidian page canvas |
| `--bg-surface` | `#FFFDF9` | `#1B1917` | Header, panels, filled component cards, footer |
| `--bg-surface-elevated` | `#FAF7F2` | `#24211E` | Drawer, modal, overlay sheets, raised KPI blocks |
| `--bg-slot-empty` | `#EFEAE1` | `#151311` | Recessed empty component slots, 3D panel frame |
| `--bg-surface-muted` | `#F2EDE5` | `#181614` | Muted horizontal bands, banner, secondary wells |
| `--bg-input` | `#FFFDF9` | `#131210` | Search input, select boxes, modal text inputs |
| `--bg-row-hover` | `#F3EFE7` | `#23201D` | Hover highlight on catalog rows and interactive list items |
| `--bg-backdrop` | `rgba(28, 25, 23, 0.48)` | `rgba(10, 9, 8, 0.76)` | Scrim behind blurred overlays and modals |
| `--border-subtle` | `#DDD6CA` | `#2E2A26` | Hairline card borders and section dividers |
| `--border-default` | `#C8BFB0` | `#3D3732` | Standard control and button outlines |
| `--border-strong` | `#9E9383` | `#524A43` | Active borders, input focus base, structural separators |
| `--bracket-color` | `#7A6F60` | `#665C53` | Architectural `.corner-frame` L-brackets |
| `--text-primary` | `#1C1917` | `#F5F2EC` | Primary headings, titles, active values |
| `--text-secondary` | `#4A433B` | `#C4BCB2` | Descriptions, labels, secondary metadata |
| `--text-muted` | `#5E564C` | `#9D9489` | Captions, disclaimers, footer copy |
| `--text-muted-elevated` | `#524B42` | `#B0A79C` | Muted text seated on `--bg-surface-elevated` |
| `--chassis-bg` | `#EAE4DA` | `#100F0E` | 2D interactive cutaway schematic canvas |
| `--chassis-frame` | `#6E6458` | `#574E46` | 2D cutaway outer case wireframe |
| `--chassis-wire` | `#9A8F80` | `#3F3933` | 2D cutaway inner dashed zone lines |
| `--chassis-fill-empty` | `#FAF7F2` | `#171513` | 2D cutaway unfilled zone fill |
| `--chassis-label` | `#4A433B` | `#B0A79C` | 2D cutaway resting zone label |
| `--chassis-label-active` | `#1C1917` | `#F5F2EC` | 2D cutaway filled/hovered zone label |
| `--pc3d-stage-bg` | `#EAE4DA` | `#100F0E` | Tier 04 3D viewport stage backdrop |
| `--pc3d-case-metal` | `#D1C9BC` | `#272320` | Primary exterior chassis metal faces |
| `--pc3d-case-metal-dark` | `#AFA596` | `#191614` | Interior tray, rear panel, floor metal |
| `--pc3d-case-edge` | `#6E6458` | `#4E463F` | Chassis panel structural edge seams |
| `--pc3d-glass-bg` | `rgba(255, 253, 249, 0.34)` | `rgba(214, 206, 194, 0.09)` | Tempered glass side panel tint |
| `--pc3d-glass-border` | `rgba(68, 60, 52, 0.48)` | `rgba(214, 206, 194, 0.36)` | Tempered glass chamfer frame |
| `--pc3d-mesh-bg` | `#C4BBB0` | `#211D1A` | Perforated airflow mesh base fill (v3.0) |
| `--pc3d-wood-slat` | `#8B5E3C` | `#7C5233` | Walnut/oak slat finish for North and Terra (v3.0) |
| `--pc3d-wood-trim` | `#5C3B22` | `#4D311C` | Wood slat shadow groove bevel (v3.0) |
| `--pc3d-fan-blade` | `#524B42` | `#3D3732` | 3D fan rotor hub and blade rings (v3.0) |
| `--pc3d-pcb` | `#36322D` | `#1C1A17` | 3D motherboard PCB block |
| `--pc3d-heatsink` | `#575049` | `#403A35` | 3D CPU air cooler tower and AIO radiator |
| `--pc3d-gpu-body` | `#262320` | `#292522` | 3D GPU shroud block |
| `--pc3d-psu-body` | `#2F2B27` | `#151311` | 3D PSU shroud / SFX cage |
| `--pc3d-part-text` | `#FAF7F2` | `#F5F2EC` | Micro-stencil text on 3D hardware blocks |
| `--pc3d-shadow` | `rgba(28, 25, 23, 0.22)` | `rgba(0, 0, 0, 0.58)` | Ground contact shadow below 3D rig |
| `--airflow-intake` | `#0284C7` | `#38BDF8` | Tier 04 cool intake arrow stroke and arrowheads (v3.0) |
| `--airflow-intake-soft` | `rgba(2, 132, 199, 0.18)` | `rgba(56, 189, 248, 0.22)` | Intake directional ribbon trail fill (v3.0) |
| `--airflow-intake-text` | `#075985` | `#7DD3FC` | Intake legend label text (v3.0) |
| `--airflow-exhaust` | `#C2410C` | `#FB923C` | Tier 04 warm exhaust arrow stroke and arrowheads (v3.0) |
| `--airflow-exhaust-soft` | `rgba(194, 65, 12, 0.18)` | `rgba(251, 146, 60, 0.22)` | Exhaust directional ribbon trail fill (v3.0) |
| `--airflow-exhaust-text` | `#9A3412` | `#FDBA74` | Exhaust legend label text (v3.0) |
| `--art-bg` | `#F3EEE6` | `#161412` | Recessed studio frame behind SVG art and photo slot (v3.0) |
| `--art-border` | `#D7CFC2` | `#302B27` | Hardware art frame hairline border (v3.0) |
| `--art-pcb` | `#38342E` | `#211F1C` | SVG PCB substrate fill for MB/GPU/RAM/M.2 (v3.0) |
| `--art-pcb-trace` | `#7A7165` | `#4E473F` | Subtle technical PCB trace lines (v3.0) |
| `--art-metal` | `#CFC7BA` | `#3A3530` | Brushed aluminum IHS, heatsink fins, shrouds (v3.0) |
| `--art-metal-highlight` | `#EAE3D7` | `#575049` | Chamfer highlights and specular ridges (v3.0) |
| `--art-metal-dark` | `#8F8679` | `#24211E` | Fan cavities, recessed fin grooves, vents (v3.0) |
| `--art-copper` | `#B86B35` | `#C87D4B` | Heatpipes, PCIe/DIMM gold fingers, VRM coils (v3.0) |
| `--art-glass` | `rgba(255, 253, 249, 0.45)` | `rgba(229, 222, 211, 0.14)` | Mini case side-window tint inside SVG art (v3.0) |
| `--art-ink` | `#292524` | `#E7E1D8` | Crisp SVG structural linework and spec micro-labels (v3.0) |
| `--art-accent` | `var(--accent)` | `var(--accent)` | Dynamic accent LED wire / highlight strip (v3.0) |
| `--active-bar-bg` | `#F2EDE5` | `#181614` | `#active-build-window` horizontal bar background (v3.0) |
| `--active-bar-border` | `#DDD6CA` | `#2E2A26` | `#active-build-window` bottom hairline border (v3.0) |
| `--active-bar-badge-bg` | `#E7E0D4` | `#2B2723` | Build origin badge fill (`Preset`/`Saved`/`Shared`) (v3.0) |
| `--active-bar-badge-text` | `#3D3730` | `#E7E1D8` | Build origin badge label text (v3.0) |
| `--active-bar-dirty-bg` | `#FEF7E0` | `#2A2010` | Unsaved edit indicator chip fill (v3.0) |
| `--active-bar-dirty-border` | `#C27803` | `#9A6718` | Unsaved edit indicator border (v3.0) |
| `--active-bar-dirty-text` | `#854D0E` | `#FDE08A` | Unsaved edit indicator text (v3.0) |
| `--active-bar-dirty-dot` | `#B45309` | `#FBBF24` | Unsaved indicator dot paired with text (v3.0) |
| `--rail-tick` | `#CEC6B9` | `#332E29` | Desktop `>= 1440px` side-rail ruler ticks |
| `--rail-text` | `#6E6458` | `#756C62` | Desktop side-rail muted coordinate text |
| `--shop-tokopedia-bg` | `#EAF8EF` | `#11291B` | Tokopedia marketplace button surface |
| `--shop-tokopedia-bg-hover` | `#D5F2DF` | `#173A26` | Tokopedia hover surface |
| `--shop-tokopedia-border` | `#1A8A49` | `#23874D` | Tokopedia border |
| `--shop-tokopedia-text` | `#0C5C2E` | `#7CF2A9` | Tokopedia text |
| `--shop-shopee-bg` | `#FFF1EC` | `#2E1711` | Shopee marketplace button surface |
| `--shop-shopee-bg-hover` | `#FFE1D6` | `#422118` | Shopee hover surface |
| `--shop-shopee-border` | `#D94826` | `#C24927` | Shopee border |
| `--shop-shopee-text` | `#9A2910` | `#FFB199` | Shopee text |
| `--shop-blibli-bg` | `#EAF5FE` | `#102436` | Blibli marketplace button surface |
| `--shop-blibli-bg-hover` | `#D6EBFC` | `#163550` | Blibli hover surface |
| `--shop-blibli-border` | `#0F75BC` | `#1D75B8` | Blibli border |
| `--shop-blibli-text` | `#0A4D7D` | `#8CD2FF` | Blibli text |
| `--status-error-bg` | `#FEF2F2` | `#2B1519` | Compatibility error card background |
| `--status-error-row` | `#FFF5F5` | `#201215` | Incompatible drawer row background |
| `--status-error-border` | `#DC2626` | `#93303E` | Error border |
| `--status-error-text` | `#991B1B` | `#FDA4AF` | Error text |
| `--status-error-icon` | `#DC2626` | `#F87171` | Error SVG icon |
| `--status-error-hover` | `#FEE2E2` | `#3A1B21` | Danger button hover |
| `--status-warning-bg` | `#FEF7E0` | `#2A2010` | Warning card background |
| `--status-warning-border` | `#C27803` | `#9A6718` | Warning border |
| `--status-warning-text` | `#92400E` | `#FDE08A` | Warning text |
| `--status-warning-icon` | `#B45309` | `#FBBF24` | Warning SVG icon |
| `--status-warning-hover` | `#FDECC8` | `#382A14` | Warning hover |
| `--status-ok-bg` | `#ECFDF5` | `#12241A` | Compatible / OK background |
| `--status-ok-border` | `#059669` | `#217049` | OK border |
| `--status-ok-text` | `#065F46` | `#86EFAC` | OK text |
| `--status-ok-icon` | `#047857` | `#4ADE80` | OK SVG icon |
| `--swatch-cyan` | `#0369A1` | `#38BDF8` | Accent picker swatch dot (Cyan) |
| `--swatch-crimson` | `#BE123C` | `#FB7185` | Accent picker swatch dot (Crimson) |
| `--swatch-emerald` | `#047857` | `#34D399` | Accent picker swatch dot (Emerald) |
| `--swatch-amber` | `#A84908` | `#F59E0B` | Accent picker swatch dot (Amber) |
| `--shadow-popover` | `0 10px 28px rgba(28, 25, 23, 0.14)` | `0 10px 28px rgba(0, 0, 0, 0.50)` | Popover / tooltip shadow |
| `--shadow-drawer` | `-12px 0 32px rgba(28, 25, 23, 0.18)` | `-12px 0 32px rgba(0, 0, 0, 0.56)` | Catalog drawer shadow |
| `--shadow-modal` | `0 18px 44px rgba(28, 25, 23, 0.22)` | `0 18px 44px rgba(0, 0, 0, 0.64)` | Modal / overlay sheet shadow |
| `--shadow-toast` | `0 8px 24px rgba(28, 25, 23, 0.16)` | `0 8px 24px rgba(0, 0, 0, 0.46)` | Toast notification shadow |
| `--meter-track` | `#E3DDD3` | `#12100E` | PSU headroom and FPS bar track |
| `--meter-marker` | `#5E564C` | `#9D9489` | PSU bar marker line |
| `--meter-ok` | `#047857` | `#10B981` | Safe load / smooth FPS fill |
| `--meter-warning` | `#B45309` | `#F59E0B` | Low headroom / playable FPS fill |
| `--meter-error` | `#DC2626` | `#F43F5E` | Insufficient PSU / upgrade FPS fill |

### 3.3 Four-Accent Matrix Across Warm Studio Light and Warm Obsidian Dark

#### Warm Studio Light (`:root` defaults to `cyan`, `[data-theme="light"][data-accent="..."]`)
| Token | `cyan` (default) | `crimson` | `emerald` | `amber` |
|---|---|---|---|---|
| `--accent` | `#0369A1` | `#BE123C` | `#047857` | `#A84908` |
| `--accent-cta` | `#0369A1` | `#BE123C` | `#047857` | `#A84908` |
| `--accent-cta-hover` | `#075985` | `#9F1239` | `#065F46` | `#92400E` |
| `--accent-text` | `#075985` | `#9F1239` | `#065F46` | `#92400E` |
| `--text-inverse` | `#FFFDF9` | `#FFFDF9` | `#FFFDF9` | `#FFFDF9` |
| `--accent-soft` | `rgba(3, 105, 161, 0.10)` | `rgba(190, 18, 60, 0.10)` | `rgba(4, 120, 87, 0.10)` | `rgba(168, 73, 8, 0.11)` |
| `--accent-soft-strong` | `rgba(3, 105, 161, 0.18)` | `rgba(190, 18, 60, 0.18)` | `rgba(4, 120, 87, 0.18)` | `rgba(168, 73, 8, 0.19)` |
| `--accent-border` | `rgba(3, 105, 161, 0.45)` | `rgba(190, 18, 60, 0.44)` | `rgba(4, 120, 87, 0.45)` | `rgba(168, 73, 8, 0.48)` |
| `--accent-focus` | `#0284C7` | `#BE123C` | `#047857` | `#A84908` |

#### Warm Obsidian Dark (`[data-theme="dark"][data-accent="..."]`)
| Token | `cyan` | `crimson` | `emerald` | `amber` |
|---|---|---|---|---|
| `--accent` | `#38BDF8` | `#FB7185` | `#34D399` | `#F59E0B` |
| `--accent-cta` | `#38BDF8` | `#FB7185` | `#10B981` | `#F59E0B` |
| `--accent-cta-hover` | `#7DD3FC` | `#FDA4AF` | `#34D399` | `#FBBF24` |
| `--accent-text` | `#38BDF8` | `#FB7185` | `#34D399` | `#FBBF24` |
| `--text-inverse` | `#0B141A` | `#1A0408` | `#041A12` | `#1C1102` |
| `--accent-soft` | `rgba(56, 189, 248, 0.14)` | `rgba(251, 113, 133, 0.15)` | `rgba(52, 211, 153, 0.14)` | `rgba(245, 158, 11, 0.15)` |
| `--accent-soft-strong` | `rgba(56, 189, 248, 0.24)` | `rgba(251, 113, 133, 0.25)` | `rgba(52, 211, 153, 0.24)` | `rgba(245, 158, 11, 0.25)` |
| `--accent-border` | `rgba(56, 189, 248, 0.50)` | `rgba(251, 113, 133, 0.54)` | `rgba(52, 211, 153, 0.52)` | `rgba(245, 158, 11, 0.54)` |
| `--accent-focus` | `#7DD3FC` | `#FDA4AF` | `#6EE7B7` | `#FCD34D` |

### 3.4 Verified WCAG 2.1 AA Contrast Pairings (>= 4.5:1 Normal Text)
All ratios below are computed directly via WCAG relative luminance:

| Theme | Foreground Token -> Background Token | Hex Pair | Verified Ratio | Gate (`>= 4.5:1`) |
|---|---|---|---|---|
| Warm Studio Light | `--text-primary` on `--bg-surface` / `--bg-page` / `--bg-slot-empty` | `#1C1917` on `#FFFDF9` / `#F6F3EE` / `#EFEAE1` | `17.21:1` / `15.80:1` / `14.60:1` | PASS (AAA) |
| Warm Studio Light | `--text-secondary` on `--bg-surface` / `--active-bar-bg` | `#4A433B` on `#FFFDF9` / `#F2EDE5` | `9.58:1` / `8.35:1` | PASS (AAA) |
| Warm Studio Light | `--text-muted` on `--bg-surface` / `--bg-page` / `--bg-slot-empty` | `#5E564C` on `#FFFDF9` / `#F6F3EE` / `#EFEAE1` | `7.10:1` / `6.52:1` / `6.02:1` | PASS (AA+) |
| Warm Studio Light | `--text-muted-elevated` on `--bg-surface-elevated` | `#524B42` on `#FAF7F2` | `8.04:1` | PASS (AAA) |
| Warm Studio Light | Cyan `--accent-text` on `--bg-surface` / `--bg-slot-empty` | `#075985` on `#FFFDF9` / `#EFEAE1` | `7.44:1` / `6.31:1` | PASS (AA+) |
| Warm Studio Light | Cyan `--text-inverse` on `--accent-cta` | `#FFFDF9` on `#0369A1` | `5.84:1` | PASS (AA) |
| Warm Studio Light | Crimson `--accent-text` on `--bg-surface` / `--bg-slot-empty` | `#9F1239` on `#FFFDF9` / `#EFEAE1` | `7.89:1` / `6.69:1` | PASS (AA+) |
| Warm Studio Light | Crimson `--text-inverse` on `--accent-cta` | `#FFFDF9` on `#BE123C` | `6.19:1` | PASS (AA) |
| Warm Studio Light | Emerald `--accent-text` on `--bg-surface` / `--bg-slot-empty` | `#065F46` on `#FFFDF9` / `#EFEAE1` | `7.56:1` / `6.41:1` | PASS (AA+) |
| Warm Studio Light | Emerald `--text-inverse` on `--accent-cta` | `#FFFDF9` on `#047857` | `5.40:1` | PASS (AA) |
| Warm Studio Light | Amber `--accent-text` on `--bg-surface` / `--bg-slot-empty` | `#92400E` on `#FFFDF9` / `#EFEAE1` | `6.98:1` / `5.92:1` | PASS (AA+) |
| Warm Studio Light | Amber `--text-inverse` on `--accent-cta` | `#FFFDF9` on `#A84908` | `5.71:1` | PASS (AA) |
| Warm Studio Light | Status OK / Warning / Error text on status bg | `#065F46` / `#92400E` / `#991B1B` | `7.29:1` / `6.62:1` / `7.60:1` | PASS (AA+) |
| Warm Studio Light | Marketplace Tokopedia / Shopee / Blibli | `#0C5C2E` / `#9A2910` / `#0A4D7D` | `7.41:1` / `7.06:1` / `8.01:1` | PASS (AAA) |
| Warm Studio Light | `--active-bar-badge-text` / `--active-bar-dirty-text` | `#3D3730` on `#E7E0D4` / `#854D0E` on `#FEF7E0` | `8.96:1` / `6.39:1` | PASS (AA+) |
| Warm Studio Light | `--airflow-intake-text` / `--airflow-exhaust-text` on `--pc3d-stage-bg` | `#075985` / `#9A3412` on `#EAE4DA` | `5.98:1` / `5.78:1` | PASS (AA) |
| Warm Studio Light | `--art-ink` on `--art-bg` | `#292524` on `#F3EEE6` | `13.13:1` | PASS (AAA) |
| Warm Obsidian Dark | `--text-primary` on `--bg-page` / `--bg-surface` / `--bg-surface-elevated` | `#F5F2EC` on `#121110` / `#1B1917` / `#24211E` | `16.88:1` / `15.69:1` / `14.33:1` | PASS (AAA) |
| Warm Obsidian Dark | `--text-secondary` on `--bg-surface` / `--bg-surface-elevated` | `#C4BCB2` on `#1B1917` / `#24211E` | `9.33:1` / `8.53:1` | PASS (AAA) |
| Warm Obsidian Dark | `--text-muted` on `--bg-page` / `--bg-surface` / `--bg-slot-empty` | `#9D9489` on `#121110` / `#1B1917` / `#151311` | `6.31:1` / `5.87:1` / `6.20:1` | PASS (AA) |
| Warm Obsidian Dark | `--text-muted-elevated` on `--bg-surface-elevated` | `#B0A79C` on `#24211E` | `6.75:1` | PASS (AA+) |
| Warm Obsidian Dark | Cyan `--accent-text` on `--bg-surface` / `--bg-surface-elevated` | `#38BDF8` on `#1B1917` / `#24211E` | `8.18:1` / `7.48:1` | PASS (AAA) |
| Warm Obsidian Dark | Cyan `--text-inverse` on `--accent-cta` / `--accent-cta-hover` | `#0B141A` on `#38BDF8` / `#7DD3FC` | `8.68:1` / `11.15:1` | PASS (AAA) |
| Warm Obsidian Dark | Crimson `--accent-text` on `--bg-surface` / `--bg-surface-elevated` | `#FB7185` on `#1B1917` / `#24211E` | `6.51:1` / `5.95:1` | PASS (AA) |
| Warm Obsidian Dark | Crimson `--text-inverse` on `--accent-cta` / `--accent-cta-hover` | `#1A0408` on `#FB7185` / `#FDA4AF` | `7.33:1` / `10.43:1` | PASS (AAA) |
| Warm Obsidian Dark | Emerald `--accent-text` on `--bg-surface` / `--bg-surface-elevated` | `#34D399` on `#1B1917` / `#24211E` | `9.12:1` / `8.33:1` | PASS (AAA) |
| Warm Obsidian Dark | Emerald `--text-inverse` on `--accent-cta` / `--accent-cta-hover` | `#041A12` on `#10B981` / `#34D399` | `7.13:1` / `9.40:1` | PASS (AAA) |
| Warm Obsidian Dark | Amber `--accent-text` on `--bg-surface` / `--bg-surface-elevated` | `#FBBF24` on `#1B1917` / `#24211E` | `10.50:1` / `9.59:1` | PASS (AAA) |
| Warm Obsidian Dark | Amber `--text-inverse` on `--accent-cta` / `--accent-cta-hover` | `#1C1102` on `#F59E0B` / `#FBBF24` | `8.65:1` / `11.13:1` | PASS (AAA) |
| Warm Obsidian Dark | Status OK / Warning / Error text on status bg | `#86EFAC` / `#FDE08A` / `#FDA4AF` | `11.57:1` / `12.35:1` / `9.07:1` | PASS (AAA) |
| Warm Obsidian Dark | Marketplace Tokopedia / Shopee / Blibli | `#7CF2A9` / `#FFB199` / `#8CD2FF` | `11.15:1` / `9.63:1` / `9.62:1` | PASS (AAA) |
| Warm Obsidian Dark | `--active-bar-badge-text` / `--active-bar-dirty-text` | `#E7E1D8` on `#2B2723` / `#FDE08A` on `#2A2010` | `11.40:1` / `12.35:1` | PASS (AAA) |
| Warm Obsidian Dark | `--airflow-intake-text` / `--airflow-exhaust-text` on `--pc3d-stage-bg` | `#7DD3FC` / `#FDBA74` on `#100F0E` | `11.48:1` / `11.35:1` | PASS (AAA) |
| Warm Obsidian Dark | `--art-ink` on `--art-bg` | `#E7E1D8` on `#161412` | `14.14:1` | PASS (AAA) |

### 3.5 Layout, Density, and Z-Index Tokens
- Spacing (`--space-1` 0.25rem through `--space-8` 2rem), radii (`--radius-chip: 4px`, `--radius-control: 6px`, `--radius-slot: 10px`, `--radius-overlay: 12px`), density (`comfortable` vs `compact`), and container widths (`--container-max: 1320px`, `--sidebar-width: 392px` / `408px` at `>= 1280px`, `--drawer-width: 680px`) remain unchanged from `css/theme.css`.
- Z-index stack: `--z-rail: 5`, `--z-active-bar: 25`, `--z-header: 30`, `--z-drawer: 90`, `--z-overlay-tab: 105`, `--z-modal: 125`, `--z-toast: 160`.

---

## 4. Separate `#active-build-window` Bar Anatomy and State Machine

### 4.1 DOM Placement and Semantics
Mounted in `index.html` directly below `</header>` (`#app-header`) and above `<div id="app-banner">` and `<main id="app-main">`:

```html
<header id="app-header" class="site-header" role="banner">...</header>
<section id="active-build-window" class="active-build-bar" aria-label="Status rakitan aktif" aria-live="polite"></section>
<div id="app-banner" class="site-banner" role="region" aria-label="Pemberitahuan aplikasi"></div>
<main id="app-main" class="app-main" tabindex="-1">...</main>
```

- Remains visible across both main views (`PC Builder` and `FPS Calculator`) so users always know which build is currently active or being benchmarked.
- Never merges into `#app-header`; uses `--active-bar-bg` and a clean `1px solid var(--active-bar-border)` bottom rule.

### 4.2 Visual Anatomy
```text
+---------------------------------------------------------------------------------------------------+
| [Origin Badge]  Build Display Name (ellipsis)  [* Belum disimpan]  |  7/8 slot  [Simpan] [Kelola] |
+---------------------------------------------------------------------------------------------------+
```
- **Left Identity Group (`.active-build-identity`)**:
  - `.active-build-source` (monospace uppercase micro-tag using `--active-bar-badge-bg` / `--active-bar-badge-text`): identifies build origin.
  - `.active-build-name` (weight `600`, `--text-primary`, `overflow: hidden; text-overflow: ellipsis; white-space: nowrap`, `title` attribute for full hover reading).
  - `.active-build-dirty` (rendered only when `dirty === true`): subtle dot (`--active-bar-dirty-dot`) paired with explicit text (`Belum disimpan` / `Unsaved`) inside `--active-bar-dirty-bg` / `--active-bar-dirty-border` / `--active-bar-dirty-text`.
- **Right Controls Group (`.active-build-controls`)**:
  - `.active-build-slots` (monospace `tabular-nums`, `--text-secondary`): `X/8 slot`.
  - `#btn-active-bar-save` (shown when build has `>= 1` item and is `dirty` or `preset`/`shared`/`custom`): opens Save Build modal (pre-filling the current saved build name if editing a loaded saved build).
  - `#btn-active-bar-switch` (shown when `savedBuilds.length > 0` or a named build is active): opens `#showcase-root` saved builds switcher.

### 4.3 State Model (`state.activeBuildMeta`) and All 5 States
`js/main.js` tracks:
```js
activeBuildMeta: {
  source: 'empty',        // 'empty' | 'preset' | 'saved' | 'shared' | 'custom'
  sourceId: null,         // preset.id when source === 'preset', else null
  name: null,             // string | null (resolved dynamically via i18n for presets)
  baselineEncoded: '',    // encodeBuild() snapshot at load/save time
  detachedFrom: null      // previous name when a loaded saved build is deleted
}
```
Dirty calculation is deterministic and reversible:
`isDirty = (totalItems > 0) && (source === 'custom' || encodeBuild(state.build) !== activeBuildMeta.baselineEncoded)`.
If the user edits a loaded preset or saved build and then reverts the slot back to the original part, `isDirty` cleanly returns to `false`.

| State | `source` | `isDirty` | Origin Badge (ID / EN) | Display Name (ID / EN) | Dirty Chip | Actions |
|---|---|---|---|---|---|---|
| 1. **Detached / Empty** | `'empty'` | `false` | `Kosong` / `Empty` | `Belum ada rakitan aktif` / `No active build` | Hidden | `Muat Tersimpan` (only if `savedCount > 0`) |
| 2. **Preset Loaded** | `'preset'` | `false` | `Preset` / `Preset` | Localized `preset.title[lang]` (e.g. `Gaming 1440p`) | Hidden | `Simpan` / `Save`, `Build Tersimpan` |
| 3. **Saved Build Loaded** | `'saved'` | `false` | `Tersimpan` / `Saved` | Exact saved `entry.name` | Hidden | `Kelola` / `Manage` |
| 4. **Shared Link Loaded** | `'shared'` | `false` | `Tautan` / `Shared` | `Rakitan dari Tautan` / `Shared Link Build` | Hidden | `Simpan` / `Save` |
| 5. **Edited / Unsaved** | `'preset' \| 'saved' \| 'shared' \| 'custom'` | `true` | Matches source (`Kustom` / `Custom` if built from scratch or detached after delete) | Loaded name (or `Rakitan Kustom` / `Custom Build`, or `<oldName> (Terlepas)` if deleted) | Shown (`Belum disimpan` / `Unsaved`) | Primary `Simpan` / `Save` (or `Perbarui` / `Update` for edited saved build), `Kelola` |

**Transition Edge Cases**:
- **Save current build**: `source` becomes `'saved'`, `name` becomes trimmed saved name, `baselineEncoded = encodeBuild(state.build)`, `isDirty` becomes `false`.
- **Rename active saved build**: `activeBuildMeta.name` updates immediately to `newName`.
- **Delete active saved build**: preserves parts in workbench, sets `source: 'custom'`, `detachedFrom: deletedName`, `baselineEncoded: ''`, so user sees `Belum disimpan` and can re-save without data loss.
- **Reset build**: returns immediately to State 1 (`source: 'empty'`, `name: null`, `baselineEncoded: ''`).
- **Remove all parts manually**: when `totalItems === 0`, transitions cleanly to State 1 (`empty`).

### 4.4 Mobile `375x812` Layout Specification
- Uses `.container` horizontal padding (`var(--space-4)`), vertical padding `var(--space-2)`.
- Stacks cleanly into max 2 flex-wrapped rows:
  - Row 1: Origin badge (`flex-shrink: 0`) + Build Name (`min-width: 0; flex: 1; text-overflow: ellipsis`) + Dirty chip (wraps neatly below if needed without forcing horizontal scroll).
  - Row 2: `X/8 slot` counter on left + Save/Manage button(s) on right with `min-height: 44px` tap target height and `>= 8px` gap.
- Zero horizontal overflow at `375px` (`document.documentElement.scrollWidth <= 375`).

---

## 5. Bespoke Offline SVG Hardware Art and `assets/parts/` Photo Drop-In Slot

### 5.1 Design Direction and Module Architecture
- New pure-DOM UI module `js/ui/partArt.js` exports `createPartVisual(component, options)`.
- All SVG artwork is generated 100% offline via `document.createElementNS('http://www.w3.org/2000/svg', ...)` with zero external files, zero `innerHTML`, and zero raw hex colors (every fill and stroke binds to `--art-*` and `--accent` tokens).
- Automatically adapts tone and contrast between Warm Studio Light, Warm Obsidian Dark, and all 4 accents.

### 5.2 Spec-Driven Bespoke SVG Art Rules for All 8 Categories
All illustrations use `viewBox="0 0 120 80"` (3:2 studio drafting elevation) inside `.part-visual`.

| Category | Primary Silhouette & Geometry | Spec-Driven Dynamic Variations |
|---|---|---|
| `cpu` | Isometric/top-down ceramic substrate + brushed aluminum IHS (`--art-metal`) + copper pin-1 triangle (`--art-copper`) | IHS shape changes by `specs.socket`: AM5 notched 8-tab IHS, AM4 square IHS, LGA1700/1851 elongated tall rectangle, LGA1151/1200 classic square. Displays `cores`C/`threads`T micro-stencil and `iGPU` dot if `has_igpu === true`. |
| `gpu` | Horizontal graphics card elevation with shroud (`--art-metal-dark`), axial fan rings, PCIe gold edge fingers (`--art-copper`), and rear bracket | Length and fan count adapt to `specs.length_mm`: `< 220mm` = compact dual/single fan; `220-290mm` = dual-fan shroud; `> 290mm` = full triple-fan shroud with fin exhaust cutout. Stencils `specs.vram_gb` GB badge. |
| `motherboard` | Top-down PCB board (`--art-pcb`) with trace lines (`--art-pcb-trace`), rear I/O shroud, VRM heatsink, socket frame, DIMM bank, PCIe lanes, and M.2 shields | Board proportions match `specs.form_factor` (`ATX` full height + 3 PCIe slots, `mATX` compact + 2 PCIe slots, `ITX` tight square + 1 PCIe slot). Exact DIMM lanes match `specs.memory_slots` (2 vs 4) and M.2 shields match `specs.m2_slots` (0..3). |
| `ram` | Side-by-side beveled aluminum heatspreader modules with top accent edge (`--art-accent`) and gold edge contacts (`--art-copper`) | Exact stick count matches `specs.modules` (`1`, `2`, or `4`). Key notch position and top bar style differentiate `DDR5` (flat linear diffuser bar) from `DDR4` (chamfered stepped heatsink). |
| `storage` | Distinct physical drive form per `specs.type` and `specs.interface` | `NVMe` (`M.2`): sleek 2280 stick with controller IC, NAND chips, copper foil strip, M-key pins. `SATA SSD`: 2.5-inch brushed housing with corner screws and SATA lip. `HDD`: 3.5-inch cast-aluminum drive with platter disc contour and actuator boss. |
| `psu` | Architectural power supply block with top circular turbine fan grille, AC inlet rocker switch, and modular cable port cluster | Proportion matches `specs.form_factor` (`ATX` standard depth vs compact `SFX` cube). Wattage stencil (`specs.wattage`W) and efficiency stripe (`80+ Bronze` copper vs `80+ Gold` warm amber/accent). |
| `case` | Mini architectural 3/4 or front-side elevation of the PC enclosure with front texture, side glass (`--art-glass`), and PSU bay line | Silhouette reflects the case archetype (mid-tower mesh, compact mATX, front-PSU mesh box AP201/A3-mATX, walnut-slat North/Terra, vertical monolith H1 V2/Tower 100). |
| `cooler` | Split cleanly by `specs.type` | `air`: copper heatpipes rising into stacked horizontal aluminum fin array + 120mm fan frame (renders wide dual-tower when name indicates dual-tower / `Peerless` / `Phantom` / `NH-D` / `AK620` or `height_mm >= 158` high-tier; single-tower otherwise). `aio`: top horizontal finned radiator (2 fans for 240/280, 3 fans for 360) with twin curved coolant tubes running to a circular cold-plate pump head. |

### 5.3 `assets/parts/` Local Photo Drop-In Slot and Seamless Fallback
- **Folder Location**: `assets/parts/` (strictly local relative paths; external `http://` or `https://` URLs are rejected to preserve offline zero-CDN compliance).
- **File Naming Convention**:
  - Canonical filename: `assets/parts/<component.id>.webp` (also accepts `.png` or `.jpg` when specified in `component.image` or `assets/parts/manifest.json`).
  - Example: `assets/parts/gpu-gigabyte-rtx-4070-super-windforce-oc.webp`, `assets/parts/case-fractal-design-north.webp`.
- **Zero-404 and Zero-CLS Loading Architecture**:
  1. `.part-visual` container always reserves exact box dimensions before paint so layout never shifts (`CLS = 0`):
     - Core Engine (Tier 01) and Build Showcase cards: `width: 96px; height: 64px` (`aspect-ratio: 3 / 2`).
     - Platform Rack (Tier 02), Foundation (Tier 03), and Catalog Drawer rows: `width: 72px; height: 48px` (`aspect-ratio: 3 / 2`).
     - Compact density (`[data-density="compact"]`): `width: 60px; height: 40px`.
  2. Base layer (`z-index: 1`) renders the bespoke offline SVG immediately on initial DOM creation.
  3. Local photo activation (zero console 404 flood when folder is empty):
     - At boot, `js/main.js` optionally checks `assets/parts/manifest.json` (a lightweight local JSON map of `{ "<component-id>": "assets/parts/<file>" }`; if missing, silently yields an empty map without error banners).
     - A component attempts to load a local photo **only** when either `component.image` is a valid local relative path starting with `assets/parts/` or `component.id` is present in the loaded `manifest.json`.
  4. Photo element attributes:
     - Explicit `width` and `height` matching container (`96`x`64` or `72`x`48`), `loading="lazy"`, `decoding="async"`, `alt="<brand> <name>"`.
     - CSS: `position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; padding: 4px; background-color: var(--art-bg); opacity: 0; transition: opacity var(--transition-fast); z-index: 2;`.
  5. **Seamless Fallback**:
     - On `load` (verified `img.naturalWidth > 0`): adds `.part-visual-photo--ready` (`opacity: 1`) and marks underlying SVG `aria-hidden="true"`.
     - On `error` (corrupt, missing, or unsupported image): immediately calls `img.remove()` so zero broken-image icon ever appears and the bespoke SVG remains crisp and uninterrupted.

---

## 6. 16-Game FPS Calculator Roster and UI Layout

### 6.1 Pure Logic Contract (`js/logic/fps.js`)
- Public exports and function signatures remain 100% compatible with `docs/CONTRACT.md`:
  - `FPS_RESOLUTIONS = ["1080p", "1440p", "4k"]`
  - `FPS_QUALITIES = ["low", "medium", "high", "ultra"]`
  - `FPS_GAMES` expanded from 8 to **16 games** (8 `esports` + 8 `aaa`).
  - `canCalculateFps(build, db)` and `estimateFps(build, db, options)` preserve exact return shape, smooth-minimum (`p = 4`) CPU/GPU combination, RAM factor, X3D 1% low bonus, VRAM penalty, and strict monotonicity (`1080p > 1440p > 4k`, `low > medium > high > ultra`, `1 <= low1Fps <= avgFps`).

### 6.2 Complete 16-Game Roster and 1080p High Baseline Profiles (RTX 4060 = 100, Ryzen 5 5600 = 100)
| # | Game ID | Display Title | Genre | Status | `gpuBase` | `cpuBase` | Benchmark Character |
|---|---|---|---|---|---:|---:|---|
| 1 | `valorant` | Valorant | `esports` | Existing | 480 | 330 | Ultra-high FPS, CPU-bound tactical shooter |
| 2 | `cs2` | Counter-Strike 2 | `esports` | Existing | 235 | 265 | Source 2 competitive shooter, balanced GPU/CPU |
| 3 | `fortnite` | Fortnite | `esports` | Existing | 148 | 195 | UE5 battle royale with dynamic geometry |
| 4 | `apex-legends` | Apex Legends | `esports` | Existing | 172 | 215 | Fast-paced battle royale |
| 5 | `rainbow-six-siege-x` | Rainbow Six Siege X | `esports` | New v3.0 | 265 | 290 | Tactical competitive shooter with upgraded lighting/destruction |
| 6 | `dota-2` | Dota 2 | `esports` | New v3.0 | 250 | 195 | CPU-sensitive Source 2 MOBA during teamfights |
| 7 | `overwatch-2` | Overwatch 2 | `esports` | New v3.0 | 270 | 280 | High-framerate arena hero shooter |
| 8 | `pubg` | PUBG: Battlegrounds | `esports` | New v3.0 | 158 | 175 | Open-map tactical battle royale, strong CPU sensitivity |
| 9 | `gta-v` | GTA V Enhanced | `aaa` | Existing | 115 | 160 | Open-world action with updated lighting |
| 10 | `rdr2` | Red Dead Redemption 2 | `aaa` | Existing | 84 | 155 | High-detail open world, GPU-heavy |
| 11 | `cyberpunk-2077` | Cyberpunk 2077 | `aaa` | Existing | 78 | 135 | Dense urban RPG, heavy GPU and CPU crowd load |
| 12 | `black-myth-wukong` | Black Myth: Wukong | `aaa` | Existing | 62 | 145 | Demanding UE5 action showcase |
| 13 | `forza-horizon-5` | Forza Horizon 5 | `aaa` | New v3.0 | 112 | 175 | Well-scaled open-world racing showcase |
| 14 | `elden-ring` | Elden Ring | `aaa` | New v3.0 | 92 | 148 | Open-world action RPG (uncapped hardware headroom estimate) |
| 15 | `monster-hunter-wilds` | Monster Hunter Wilds | `aaa` | New v3.0 | 60 | 118 | Heavy modern open-world engine taxing both GPU and CPU |
| 16 | `alan-wake-2` | Alan Wake 2 | `aaa` | New v3.0 | 54 | 142 | Heavy mesh-shader raster showcase, deeply GPU-bound |

### 6.3 FPS Calculator UI Layout (Desktop and Mobile `375x812`)
- **Masthead & Controls**: Preserves `.fps-masthead` (rebranded `APART CITY | BENCHMARK ESTIMATOR`), hardware summary chips (`CPU`, `GPU`/`iGPU`, `RAM`), resolution/quality pill groups, KPI hero average (`Rata-rata FPS (16 Game)` / `Average FPS (16 Games)`), tier & CPU/GPU balance card, and conditional `#fps-vram-warning`.
- **Genre Filter Control inside `.fps-games-head`**:
  - Segmented filter group (`role="group"`): `Semua (16)` / `All (16)`, `Esports (8)`, `AAA (8)`.
  - Filtering updates only the displayed game cards; the top hero KPI remains the 16-game overall average with explicit label so numbers never look artificially inflated.
- **Desktop Layout (`>= 900px`)**:
  - `.fps-games-list` switches to a balanced 2-column CSS grid (`grid-template-columns: repeat(2, minmax(0, 1fr))`, `gap: var(--space-3)`).
  - Keeps all 16 games readable in 8 crisp horizontal rows without excessive page scrolling.
- **Mobile Layout (`375x812`, `< 900px`)**:
  - Single-column stack (`grid-template-columns: minmax(0, 1fr)`).
  - Each `.fps-game-row` wraps `.fps-game-top` gracefully (`flex-wrap: wrap; gap: var(--space-2)`), keeping title + genre badge cleanly separated from `XXX FPS` and `1% Low: XXX` with zero truncation collisions and zero horizontal overflow.
  - All resolution, quality, and genre filter buttons enforce `min-height: 44px`.

---

## 7. Tier 04 Final Tier 3D Chassis Shapes and Airflow System (All 26 Cases)

### 7.1 Architectural Overview (`js/ui/pcModel3d.js`)
Upgrades the pure-CSS 3D PC viewer (`transform-style: preserve-3d`, zero WebGL/CDN) from a single fixed rectangular box to **Tier 04 Final Tier**:
- **8 Real-World Silhouette Archetypes** with accurate per-case relative dimensions (`--rig-w`, `--rig-h`, `--rig-d`), authentic front/side/top material textures (perforated mesh, tempered glass, brushed aluminum, walnut wood slats, 3-sided panoramic showcase glass, top carrying handle), exact PSU chamber positioning (bottom shroud, front-mounted vertical cage, spine-mounted SFX, or bottom plinth), and accurate fan mount layouts.
- **Dynamic Internal Hardware Placement**: Motherboard PCB scales by `ATX` / `mATX` / `ITX`, GPU length scales by `gpu.specs.length_mm` (rotating vertically inside `ARCH-ITX-SANDWICH` and `ARCH-ITX-VERTICAL` archetypes), RAM displays 1/2/4 sticks, CPU cooler switches between air tower and top/front AIO radiator + pump, storage mounts 1-3 drives, and PSU displays actual wattage in the case's real PSU zone.
- **Fallback Reference Silhouette**: If `build.case` is not yet selected, displays a neutral mid-tower wireframe (`ARCH-ATX-FLOW`) with a concise status badge (`Siluet Referensi Mid-Tower` / `Reference Mid-Tower Silhouette`).

### 7.2 Eight Tier 04 Silhouette Archetypes
| Archetype Code | Geometry & Visual Signature | PSU Chamber | Airflow Topology |
|---|---|---|---|
| `ARCH-ATX-FLOW` | Classic ATX mid-tower, full perforated mesh front (2-3 visible intake fans), tempered glass left panel | Full-length bottom PSU shroud | Front intake -> Rear + Top exhaust |
| `ARCH-ATX-WOOD` | Architectural ATX mid-tower with vertical walnut/oak wood slats (`--pc3d-wood-slat`) over recessed mesh front and warm top accent | Full-length bottom PSU shroud | Front intake (through slats) -> Rear + Top exhaust |
| `ARCH-ATX-PANORAMA` | Wide high-airflow sculpted ATX mid-tower with oversized 140mm/160mm front fans and wrap-around ventilated mesh bezel | Ventilated bottom PSU shroud | High-volume Front (+ optional Bottom) intake -> Rear + Top exhaust |
| `ARCH-MATX-TOWER` | Compact lower-height mATX mini-tower with mesh/patterned front and hinged/bolted side glass | Bottom PSU shroud / lower rear bay | Front intake -> Rear + Top exhaust |
| `ARCH-MATX-MESH-BOX` | Low-slung elongated all-mesh mATX box (`--pc3d-mesh-bg` across front, top, and sides) | Front-mounted vertical ATX/SFX PSU cage | Bottom + Side intake -> Top + Rear exhaust |
| `ARCH-ITX-CLASSIC` | Compact horizontal desktop SFF ITX brick (includes top carry handle on CH160; solid steel face + glass/mesh side on NR200P) | Front-mounted SFX/ATX PSU cage | Bottom/Front intake -> Top + Rear exhaust |
| `ARCH-ITX-SANDWICH` | Ultra-slim dual-chamber central-spine SFF ITX slab (walnut vertical accent strip on Terra; brushed aluminum top-AIO bay on A4-H2O) | Front-lower internal spine SFX bay | Dual-side perforated intake -> Top (or Bottom+Top) exhaust |
| `ARCH-ITX-VERTICAL` | Tall narrow vertical-footprint ITX tower (monolith tinted glass+mesh H1 V2; 3-sided panoramic glass showcase prism on The Tower 100) | Internal rear-top (H1 V2) or bottom square plinth (Tower 100) | Side/Bottom intake -> Rear/Top vertical chimney exhaust |

### 7.3 Complete 26-Case Tier 04 Mapping Table (Every Case in `data/components.json`)
| # | Exact Case ID | Brand & Model | Archetype | 3D Box (`W x H x D` px) | Supported FF / Max GPU / Max Cooler | Panel Materials & Signature Visual Cue | PSU Chamber Layout | Fan Mounts (Intake / Exhaust) | Airflow Path |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `case-deepcool-matrexx-30` | DeepCool MATREXX 30 | `ARCH-MATX-TOWER` | `196 x 216 x 110` | `mATX,ITX` / `250mm` / `151mm` | Honeycomb front mesh strip + solid frame; TG left side | Compact bottom rear bay | Intake: 1x120 Front; Exhaust: 1x120 Rear | Front -> Rear |
| 2 | `case-cooler-master-masterbox-q300l` | Cooler Master MasterBox Q300L | `ARCH-MATX-TOWER` | `204 x 214 x 122` | `mATX,ITX` / `360mm` / `159mm` | Perforated front & top with geometric patterned magnetic dust filter; clear left side | Open bottom PSU bay | Intake: 2x140 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 3 | `case-montech-air-100-argb` | Montech Air 100 ARGB | `ARCH-MATX-TOWER` | `210 x 226 x 116` | `mATX,ITX` / `330mm` / `161mm` | Super-fine magnetic full-mesh front; swivel-hinged TG left side | Bottom PSU shroud | Intake: 3x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 4 | `case-deepcool-ch160` | DeepCool CH160 | `ARCH-ITX-CLASSIC` | `192 x 162 x 114` | `ITX` / `305mm` / `172mm` | Top carry handle; full-mesh front/top/right; TG left side | Front vertical SFX/ATX cage | Intake: 1x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 5 | `case-cooler-master-nr200p` | Cooler Master MasterBox NR200P | `ARCH-ITX-CLASSIC` | `208 x 164 x 106` | `ITX` / `330mm` / `155mm` | Minimalist solid brushed steel front; vented top; TG/mesh left side | Front-upper SFX PSU cage | Intake: 2x120 Bottom; Exhaust: 2x120 Top, 1x92 Rear | Bottom -> Top + Rear |
| 6 | `case-nzxt-h5-flow` | NZXT H5 Flow | `ARCH-ATX-FLOW` | `224 x 252 x 124` | `ATX,mATX,ITX` / `365mm` / `165mm` | Clean perforated micro-hole front; angled bottom GPU fan duct; TG left side | Bottom PSU shroud with angled duct | Intake: 2x140 Front + 1x120 Angled Bottom; Exhaust: 1x120 Rear, 2x120 Top | Front + Angled Bottom -> Rear + Top |
| 7 | `case-montech-air-903-max` | Montech Air 903 Max | `ARCH-ATX-PANORAMA` | `238 x 266 x 128` | `ATX,mATX,ITX` / `400mm` / `180mm` | High-porosity metal mesh front with 3x140mm fans; TG left side | Ventilated bottom PSU shroud | Intake: 3x140 Front; Exhaust: 1x140 Rear, 3x120 Top | Front -> Rear + Top |
| 8 | `case-lian-li-lancool-216` | Lian Li Lancool 216 | `ARCH-ATX-PANORAMA` | `238 x 264 x 130` | `ATX,mATX,ITX` / `392mm` / `180mm` | Wrap-around front-to-top mesh + dual oversized 160mm front fans; TG + lower side mesh | Mesh-walled bottom PSU shroud | Intake: 2x160 Front; Exhaust: 1x140 Rear, 3x120 Top | Front -> Rear + Top |
| 9 | `case-fractal-design-terra` | Fractal Design Terra | `ARCH-ITX-SANDWICH` | `196 x 124 x 86` | `ITX` / `322mm` / `77mm` | Anodized aluminum chassis; vertical solid walnut front strip (`--pc3d-wood-slat`); gull-wing slotted side doors | Central-spine front-lower SFX bay | Intake: Dual Slotted Sides; Exhaust: 1x120 Bottom + Top Passive Chimney | Dual Side -> Bottom + Top |
| 10 | `case-lian-li-a4-h2o` | Lian Li A4-H2O | `ARCH-ITX-SANDWICH` | `194 x 146 x 84` | `ITX` / `322mm` / `55mm` | Clean brushed aluminum solid front; perforated mesh side panels; top 240mm AIO chamber | Central-spine front-lower SFX bay | Intake: Dual Mesh Sides; Exhaust: 2x120 Top AIO Rad | Dual Side -> Top Chimney |
| 11 | `case-nzxt-h1-v2` | NZXT H1 V2 | `ARCH-ITX-VERTICAL` | `118 x 258 x 118` | `ITX` / `324mm` / `60mm` | Vertical monolith; dark tinted TG front; dual perforated steel mesh side panels | Internal rear-upper SFX bay | Intake: Dual Perforated Sides; Exhaust: 1x92 Rear + Top Vent | Dual Side -> Rear + Top |
| 12 | `case-thermaltake-the-tower-100` | Thermaltake The Tower 100 | `ARCH-ITX-VERTICAL` | `146 x 268 x 146` | `ITX` / `330mm` / `190mm` | Iconic 3-sided panoramic TG showcase prism (front + left + right) over steel plinth | Bottom square PSU plinth | Intake: Bottom + Lower Side Vents; Exhaust: 1x120 Top, 1x120 Rear | Bottom -> Top + Rear Chimney |
| 13 | `case-cube-gaming-florens` | Cube Gaming Florens | `ARCH-MATX-TOWER` | `198 x 218 x 112` | `mATX,ITX` / `280mm` / `155mm` | Compact geometric mesh front bezel; TG left side | Bottom PSU shroud | Intake: 2x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 14 | `case-tecware-forge-m2` | Tecware Forge M2 | `ARCH-MATX-TOWER` | `204 x 224 x 116` | `mATX,ITX` / `300mm` / `165mm` | Full diamond-mesh airflow front; hinged TG side panel | Bottom PSU shroud | Intake: 2x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 15 | `case-tecware-nexus-air-m2` | Tecware Nexus Air M2 | `ARCH-MATX-TOWER` | `204 x 224 x 116` | `mATX,ITX` / `300mm` / `165mm` | Full fine-mesh front with vertical side chamfers; TG left side | Bottom PSU shroud | Intake: 2x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 16 | `case-deepcool-ch370` | DeepCool CH370 | `ARCH-MATX-TOWER` | `214 x 232 x 118` | `mATX,ITX` / `320mm` / `165mm` | Minimalist square-grid vented front; magnetic TG side + lower mesh PSU shroud strip | Ventilated bottom PSU shroud | Intake: 3x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 17 | `case-asus-prime-ap201` | ASUS Prime AP201 | `ARCH-MATX-MESH-BOX` | `244 x 186 x 114` | `mATX,ITX` / `338mm` / `170mm` | 33L industrial all-mesh enclosure (quasi-filter square perforations on front, top, and both sides) | Front vertical ATX PSU cage | Intake: 2x120 Bottom + Side Mesh; Exhaust: 3x120 Top, 1x120 Rear | Bottom/Side -> Top + Rear |
| 18 | `case-lian-li-a3-matx` | Lian Li A3-mATX | `ARCH-MATX-MESH-BOX` | `248 x 176 x 108` | `mATX,ITX` / `415mm` / `165mm` | Ultra-sleek 26.3L long mATX box; minimalist matte front; full steel mesh side and top panels | Adjustable front vertical ATX/SFX bracket | Intake: 3x120 Bottom + Side Mesh; Exhaust: 3x120 Top, 1x120 Rear | Bottom/Side -> Top + Rear |
| 19 | `case-fractal-design-pop-mini-air` | Fractal Design Pop Mini Air | `ARCH-MATX-TOWER` | `216 x 226 x 120` | `mATX,ITX` / `365mm` / `170mm` | Honeycomb steel mesh front + hidden magnetic lower front drawer; TG left panel | Bottom PSU shroud | Intake: 2x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 20 | `case-cube-gaming-varde` | Cube Gaming Varde | `ARCH-ATX-FLOW` | `216 x 244 x 118` | `ATX,mATX,ITX` / `320mm` / `160mm` | Compact ATX slotted-mesh front panel; TG left side | Bottom PSU shroud | Intake: 3x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 21 | `case-deepcool-cc560-v2` | DeepCool CC560 V2 | `ARCH-ATX-FLOW` | `226 x 254 x 120` | `ATX,mATX,ITX` / `370mm` / `163mm` | Angled geometric vented front with 3x120mm intake fans; full TG left side | Bottom PSU shroud | Intake: 3x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 22 | `case-corsair-4000d-airflow` | Corsair 4000D Airflow | `ARCH-ATX-FLOW` | `228 x 256 x 124` | `ATX,mATX,ITX` / `360mm` / `170mm` | Signature triangular-cutout perforated steel front panel; recessed side trim; tinted TG left side | Bottom PSU shroud | Intake: 3x120 Front; Exhaust: 1x120 Rear, 2x120 Top | Front -> Rear + Top |
| 23 | `case-fractal-design-north` | Fractal Design North | `ARCH-ATX-WOOD` | `228 x 258 x 122` | `ATX,mATX,ITX` / `355mm` / `170mm` | Vertical walnut/oak wood slats (`--pc3d-wood-slat`) over front air intake; warm brass-toned top accent; TG left side | Bottom PSU shroud | Intake: 2x140 Front; Exhaust: 1x120 Rear, 2x140 Top | Front (Wood Slats) -> Rear + Top |
| 24 | `case-phanteks-xt-pro-ultra` | Phanteks XT Pro Ultra | `ARCH-ATX-PANORAMA` | `238 x 264 x 128` | `ATX,mATX,ITX` / `415mm` / `184mm` | Full ultra-fine mesh front with 3x140mm fans; TG left side; ventilated PSU shroud | Ventilated bottom PSU shroud | Intake: 3x140 Front (+ Bottom mesh); Exhaust: 1x140 Rear, 3x120 Top | Front -> Rear + Top |
| 25 | `case-thermaltake-ceres-300-tg` | Thermaltake Ceres 300 TG ARGB | `ARCH-ATX-PANORAMA` | `234 x 262 x 128` | `ATX,mATX,ITX` / `370mm` / `185mm` | 55% perforated sculpted dual-zone mesh front + vented top; TG left side | Vented bottom PSU shroud | Intake: 2x140 Front; Exhaust: 1x140 Rear, 3x120 Top | Front -> Rear + Top |
| 26 | `case-nzxt-h7-flow` | NZXT H7 Flow | `ARCH-ATX-PANORAMA` | `240 x 272 x 128` | `ATX,mATX,ITX` / `400mm` / `185mm` | Spacious flagship minimalist perforated front and top panels; full unobstructed TG left side | Bottom PSU shroud with bottom intake path | Intake: 3x140 Front (+ Bottom intake); Exhaust: 1x140 Rear, 3x120 Top | Front + Bottom -> Rear + Top |

### 7.4 Toggleable Intake/Exhaust Airflow Visualization
- **Control**: `#btn-3d-toggle-airflow` (`type="button"`, `aria-pressed="false"` by default) placed beside `#btn-3d-toggle-glass` in `.pc3d-controls`.
  - ID label: `Aliran Udara` (active: `Sembunyikan Udara`)
  - EN label: `Airflow Paths` (active: `Hide Airflow`)
- **Visual Encoding**:
  - Cool intake streamlines rendered inside the 3D coordinate space using `--airflow-intake` stroke + directional chevron arrowheads entering the case's exact intake faces (Front, Bottom, Angled Bottom, or Dual Side depending on the selected case row above).
  - Warm exhaust streamlines rendered using `--airflow-exhaust` stroke + directional arrowheads exiting the case's exact exhaust faces (Rear and/or Top).
  - When active, a compact inline `.pc3d-airflow-legend` renders directly below `#pc3d-stage` pairing arrow direction icons with explicit text (`Masuk (Intake)` / `Cool Intake` in `--airflow-intake-text`, `Keluar (Exhaust)` / `Warm Exhaust` in `--airflow-exhaust-text`).
- **Chassis Metadata Pill**: Top-left of `.pc3d-head` displays the active case name, archetype tag, and `max_gpu_length_mm` / `max_cooler_height_mm` clearance summary so the 3D view doubles as a practical fit-check tool.

### 7.5 Keyboard and `prefers-reduced-motion` Rules
- **Keyboard Controls on `#pc3d-stage`** (`tabindex="0"`, `role="region"`, `aria-roledescription="interactive 3D chassis"`, `aria-describedby="pc3d-kbd-hint"`):
  - `ArrowLeft` / `ArrowRight`: rotate yaw (`rotY`) by `-15deg` / `+15deg`.
  - `ArrowUp` / `ArrowDown`: rotate pitch (`rotX`) by `+10deg` / `-10deg` (clamped `-42deg` to `+42deg`).
  - `g` / `G`: toggle side panel open/closed (`#btn-3d-toggle-glass`).
  - `a` / `A`: toggle intake/exhaust airflow overlay (`#btn-3d-toggle-airflow`).
  - `0` or `Home`: reset camera angle (`rotX: -14`, `rotY: -28`), close the side panel, and reset the airflow overlay to OFF.
- **Button Controls**: All `.pc3d-controls` buttons remain keyboard-reachable via `Tab` and sized `>= 44px` height on mobile.
- **`prefers-reduced-motion: reduce`**:
  - Camera preset clicks and side-panel hinge toggles snap instantaneously (`transition-duration: 0.01ms`).
  - Airflow directional dash animations (`@keyframes pc3d-flow-dash`) are disabled completely; airflow paths remain rendered as high-contrast static directional SVG arrows with crisp arrowheads so users with motion sensitivity receive full thermal information without moving animations.

---

## 8. Concrete Blueprint Checklist for `mockup/index.html`

Before any production files under `index.html`, `css/`, or `js/` are modified, Phase 2 delivers a standalone visual prototype at `mockup/index.html` for Designer critique and Owner approval. Every item below must be present and visually verifiable in `mockup/index.html`:

- [ ] **Zero External Dependencies**: Single standalone file (or strictly local relative assets) with zero CDN scripts, zero external fonts, zero `innerHTML`, zero `U+2014` em dashes, and zero decorative emoji.
- [ ] **aPart City Rebrand Header**: Clean typographic `aPart City` wordmark + `v3.0` tag inside `#app-header`, with the old CPU-chip icon and old CPU-chip favicon completely removed (replaced by minimal typographic `aP` monogram favicon).
- [ ] **Live Theme & 4-Accent Verification Switcher**: Interactive preview controls defaulting to **Warm Studio Light** (`data-theme="light"`, `data-accent="cyan"`), able to live-switch between **Warm Studio Light** and **Warm Obsidian Dark** and all 4 accents (`cyan`, `crimson`, `emerald`, `amber`) using the exact Section 3 token tables.
- [ ] **Separate `#active-build-window` Bar**: Positioned directly below `#app-header` and above `#app-main`, with a mockup state toggle allowing reviewers to inspect all 5 states (`Empty/Detached`, `Preset Loaded`, `Saved Build`, `Shared Link`, and `Edited/Unsaved`) plus `375x812` mobile wrap behavior.
- [ ] **All 3 Workbench Tiers + Bespoke Offline SVG Hardware Art**: Demonstrates Tier 01 (`CPU`, `GPU`), Tier 02 (`Motherboard`, `RAM`, `Storage`), and Tier 03 (`PSU`, `Case`, `Cooler`) with spec-driven native SVG hardware illustrations across all 8 categories, alongside an interactive toggle showing the `assets/parts/` local photo drop-in frame and seamless SVG fallback when a photo fails or is absent.
- [ ] **Sticky Summary Panel + 2D Cutaway Schematic**: Displays warm-toned PSU headroom bar, compatibility status tags (icon + text), Tokopedia/Shopee/Blibli buttons, and interactive SVG cutaway zones.
- [ ] **16-Game FPS Calculator Preview**: Interactive tab switch demonstrating all 16 games (`valorant`, `cs2`, `fortnite`, `apex-legends`, `rainbow-six-siege-x`, `dota-2`, `overwatch-2`, `pubg`, `gta-v`, `rdr2`, `cyberpunk-2077`, `black-myth-wukong`, `forza-horizon-5`, `elden-ring`, `monster-hunter-wilds`, `alan-wake-2`), resolution/quality toggles, `All (16)` / `Esports (8)` / `AAA (8)` genre filter, 2-column desktop grid, and 1-column mobile stack.
- [ ] **Tier 04 3D Chassis & Airflow Previewer**: Interactive CSS 3D stage with drag/keyboard orbit, side-panel toggle, toggleable intake/exhaust airflow overlay + legend, and a case selector demonstrating distinct real-world archetypes (including `case-fractal-design-north` walnut slats, `case-asus-prime-ap201` front-PSU mesh box, `case-fractal-design-terra` walnut sandwich ITX, and `case-thermaltake-the-tower-100` 3-sided showcase vertical prism).
- [ ] **Responsive & Contrast Verification Targets**: Clean render with zero horizontal overflow and `>= 44px` mobile tap targets at `1440x900`, `1080x900`, and `375x812` in both Warm Studio Light and Warm Obsidian Dark.

---

## 9. v3.1 Addendum: Make It Feel Alive

Following owner feedback requesting a calmer, pictures-first, easier-to-read interface with real case dimensions, live airflow feedback, and the restored v2.1 palette, all 7 items from the v3.1 refresh plan are shipped in production as the **aPart City v3.1** refresh. Where this section differs from Sections 1-8, Section 9 is the authoritative shipped specification.

### 9.1 Restored v2.1 Palette & Theme Defaults (`css/theme.css`, `js/ui/prefs.js`, `index.html`)
- **Default Theme**: Restored **v2.1 Dark** (`:root`, `[data-theme="dark"]`) + **Cyan** (`data-accent="cyan"`):
  - `index.html`: `<html lang="id" data-theme="dark" data-accent="cyan" data-density="comfortable">`
  - `js/ui/prefs.js`: `DEFAULT_PREFS.theme = 'dark'`, `DEFAULT_PREFS.accent = 'cyan'`, preserving `PREFS_KEY = 'pcbuilder_id_prefs_v1'` and anti-FOUC hydration.
  - **Warm Studio Light** and **Warm Obsidian Dark** tokens and labels are removed from production CSS, `settingsTab.js`, `i18n.js`, and `package.json`.
  - Settings (`#settings-root`) offers **Dark / Light** (`Gelap` / `Terang`) paired with all **4 WCAG 2.1 AA accents** (`cyan`, `crimson`, `emerald`, `amber`).
  - Favicon updated to a crisp dark-slate `aP` monogram tile (`#151A23` background, `#38BDF8` border, `#F3F6FA` letterforms).
- **Shipped Core Surface & New v3.1 Semantic Tokens**:

| Token Group | v2.1 Dark (`:root`, `[data-theme="dark"]`) | v2.1 Light (`[data-theme="light"]`) | Purpose |
|---|---|---|---|
| Surfaces (`--bg-page` / `--bg-surface` / `--bg-surface-elevated` / `--bg-slot-empty` / `--bg-surface-muted`) | `#0D1016` / `#151A23` / `#1C2330` / `#0B0E14` / `#11161F` | `#F4F6F9` / `#FFFFFF` / `#EDF1F6` / `#E8EDF4` / `#F1F5F9` | Page canvas, cards, elevated drawers/sheets, recessed empty slots, muted tiles |
| Primary / Secondary / Muted Text | `#F3F6FA` / `#A1AEBF` / `#8E9CB0` | `#0F172A` / `#475569` / `#4E5D70` | High-contrast readable typography across all surfaces |
| Header Decoration (`--header-dot` / `--header-trace` / `--header-trace-node`) | `rgba(161, 174, 191, 0.14)` / `rgba(148, 163, 184, 0.34)` / `var(--accent)` | `rgba(71, 85, 105, 0.16)` / `rgba(100, 116, 139, 0.34)` / `var(--accent)` | Faint header dot grid and single 1px bottom circuit trace line with end nodes |
| Active Bar Status Dots (`--status-saved-dot` / `--status-edited-dot`) | `#34D399` / `#FBBF24` | `#059669` / `#D97706` | Solid non-pulsing Saved/Edited status dots in `#active-build-window` |
| Airflow Rating Great (`--airflow-great` / `-soft` / `-text`) | `#22C55E` / `rgba(34, 197, 94, 0.16)` / `#86EFAC` | `#059669` / `rgba(5, 150, 105, 0.12)` / `#065F46` | Green moving airflow arrows & `Great` / `Bagus` badge |
| Airflow Rating Okay (`--airflow-okay` / `-soft` / `-text`) | `#F59E0B` / `rgba(245, 158, 11, 0.16)` / `#FDE08A` | `#D97706` / `rgba(217, 119, 6, 0.13)` / `#92400E` | Amber moving airflow arrows & `Okay` / `Cukup` badge |
| Airflow Rating Tight (`--airflow-tight` / `-soft` / `-text`) | `#F43F5E` / `rgba(244, 63, 94, 0.16)` / `#FDA4AF` | `#DC2626` / `rgba(220, 38, 38, 0.12)` / `#991B1B` | Red moving airflow arrows & `Tight` / `Sempit` badge |

- **Verified Contrast Gate**: Direct WCAG 2.1 relative-luminance verification across v2.1 Dark & Light x all 4 accents (312 solid and composited soft-badge pairs including airflow badges, active-bar pills, marketplace buttons, and accent CTAs) passes with `0` failures and a minimum ratio of `5.02:1` (light/amber `--text-inverse` on `--accent-cta`).

### 9.2 Pictures-First Live Build Hero, ~60% Copy Cut, Varied Tiers & Micro-Feedback
- **Unified Top Live-PC Hero (`.build-hero`)**:
  - Replaces `.workbench-masthead` in `js/ui/buildSheet.js` with one calm hero combining the interactive live PC cutaway (`createChassisPreview` with `variant: 'hero'` and `lastChangedCategory`), focal price readout (`.hero-price-value`), slot progress pill (`.hero-slots-pill`), compatibility status tag, and compact 1-click starter preset chips.
  - Parts visually appear and highlight inside the hero cutaway as the user picks components; clicking any zone opens that category's picker drawer, hover/focus shows `#chassis-hover-tooltip`, and `#btn-open-3d-viewer` opens the full-screen 3D overlay.
  - Removes the duplicate `createChassisPreview` instance from `.summary-column` in `js/main.js` so the sticky sidebar focuses purely on `#build-summary-panel`.
- **Pictures-First Hardware Visuals (`js/ui/partArt.js`, `js/ui/buildSheet.js`, `js/ui/pickerDrawer.js`)**:
  - `createPartVisual(component, options)` supports `size: 'xl'` (full-width 3:2 card banner, `min-height: 112px` on Tier 1 CPU & GPU), enlarged `size: 'lg'` (`120x80` on Tiers 2, 3, and 4), enlarged `size: 'md'` (`96x64` leading every Catalog Drawer row), and `empty: true` (`.part-visual--empty`) muted studio silhouettes so empty slots show crisp category artwork instead of blank text boxes.
  - Preserves `sanitizeLocalPartPhotoPath()`, `setPartPhotoManifest()`, `resolveLocalPartPhoto()`, `assets/parts/` local drop-in photos, and instant SVG fallback on load failure.
- **~60% Copy Cut & Human Phrasing (`js/ui/i18n.js`, `js/ui/buildSheet.js`, `js/ui/summaryPanel.js`)**:
  - Removed verbose boilerplate from the PC Builder view: `.brand-tagline`, `.masthead-kicker`, `.masthead-desc`, `.presets-hint`, `.tier-index`, `.tier-sub`, `.masthead-price-note`, `.sample-disclaimer`, and `.corner-frame` brackets on hero and slot cards.
  - Replaced robotic headings with concise human ID/EN phrases (281 balanced keys in `js/ui/i18n.js`): e.g. Tier 1 `"Pilih prosesor & kartu grafis"` / `"Pick your processor & graphics"`, Tier 2 `"Motherboard, RAM & penyimpanan"` / `"Board, memory & storage"`, Tier 3 `"Daya & pendingin"` / `"Power & cooling"`, Tier 4 `"Casing pilihanmu"` / `"Your Case"`, plus short category `pickPrompt` CTAs (`"Pick a processor"` / `"Pilih prosesor"`, etc.).
  - Preserves `prefs.showComponentDescriptions` in Settings so beginners can still toggle plain-language hardware explanations on demand.
- **Varied 4-Tier Visual Structure**:
  - **Tier 1 (`CPU` & `GPU`)**: 2-column featured showcase cards with full-width `xl` hardware banners.
  - **Tier 2 (`Motherboard`, `RAM`, `Storage`)**: Open borderless hairline rows (`border-bottom: 1px solid var(--border-subtle)`, zero outer card boxes) with `lg` visuals.
  - **Tier 3 (`PSU` & `Cooler`)**: 2-column desktop (`>= 720px`) / 1-column mobile compact soft-tinted tiles (`--bg-surface-muted`).
  - **Tier 4 (`Case`)**: Full-width bottom showcase card with embedded real-dimension 3D case stage and airflow rating.
- **Gentle One-Shot Micro-Feedback (Honors `prefers-reduced-motion: reduce`)**:
  - `js/main.js` tracks `lastChangedCategory`, `prevTotalIdr`, and `prevPsuLoadPct` across part selections and clears transient feedback state after render.
  - `.slot-snap-in` (~240ms subtle scale + soft accent ring), `.chassis-zone--just-added` (~320ms cutaway highlight), rAF-stepped `.telemetry-bar-fill` PSU meter fill (`js/ui/summaryPanel.js`), and 320ms ease-out total price count-up on `.hero-price-value` and `.summary-price-total`. All motion disables cleanly when `prefers-reduced-motion: reduce` is active; zero endless animations.

### 9.3 Full-Width Tier 04 Embedded 3D Case & Pure Airflow Engine (`js/logic/airflow.js`, `js/ui/pcModel3d.js`, `js/ui/buildSheet.js`, `data/components.json`)
- **Real Physical Case Specs (All 26 Cases in `data/components.json`)**:
  - Every one of the 26 cases adds positive integer exterior dimensions (`height_mm`, `width_mm`, `depth_mm`), `front_panel` (`"mesh" | "glass" | "solid"`), `fan_slots` (`{ front, top, rear }`), and `style` (`"mid-tower" | "cube" | "mini"`), while keeping all 303 catalog components and existing compatibility fields intact.
- **Pure DOM-Free Airflow Scoring (`js/logic/airflow.js`)**:
  - Exports `AIRFLOW_RATINGS = Object.freeze(["great", "okay", "tight"])`, `calculateCaseVolumeLiters(caseComp)`, and `estimateAirflow(build, db)` (accepting `{ components }` or `Component[]`).
  - Computes a deterministic `0..100` score from front panel score (`mesh: 42`, `glass: 24`, `solid: 16`), fan mount score (`min(34, totalFanSlots * 5 + (front >= 2 ? 4 : 0))`), exterior volume score (`>= 42L: 24`, `>= 30L: 19`, `>= 18L: 13`, else `7`), minus GPU length and air/AIO cooler clearance penalties.
  - Maps score to single-word rating: `>= 70` -> `"great"`, `>= 45` -> `"okay"`, `< 45` -> `"tight"`.
- **Full-Width Tier 04 Showcase & Embedded 3D Viewer**:
  - `js/ui/buildSheet.js` moves Case out of Tier 3 into full-width `section.hardware-tier.hardware-tier--case` (`id="tier-4-heading"`, `data-slot="case"`) containing `#slot-trigger-case`, `createPartVisual` (`lg`), real dimension / volume / front-panel / form-factor / GPU & cooler clearance chips, marketplace links, optional beginner edu box, and embedded `createPcModel3d({ build, db, componentsById, lang, embedded: true })`.
  - `js/ui/pcModel3d.js` scales `--rig-w` / `--rig-h` / `--rig-d` proportionally from `specs.depth_mm` / `height_mm` / `width_mm` via `resolveScaledBox()` (`~0.53 px/mm`, clamped `w: 116..268`, `h: 120..276`, `d: 82..156`, with clip-free internal clamping on compact ITX archetypes).
  - Applies `.pc3d-rig--airflow-rating-great|okay|tight` to color moving airflow arrows green / amber / red (`--airflow-great|okay|tight`), defaults airflow ON in embedded Tier 04 whenever a case is selected (preserved on Reset), renders a single-word `.airflow-rating-badge` (`Great` / `Okay` / `Tight` | `Bagus` / `Cukup` / `Sempit`) with accessible `aria-label`, uses non-primary `.btn-toggle-active` on the airflow button, and stops dash motion under `prefers-reduced-motion: reduce`.
  - Prefixes all 10 embedded 3D element IDs with `tier4-` (including `tier4-pc3d-glass-panel`, `tier4-pc3d-stage`, `tier4-pc3d-rig`, and `tier4-btn-3d-*`) so opening the full-screen `#model3d-root` overlay (`embedded: false`) never creates duplicate DOM IDs.

### 9.4 Polished `#active-build-window` Strip with Inline Pencil Rename (`js/ui/activeBuildBar.js`, `js/ui/dom.js`, `js/main.js`)
- Displays the active build name at prominent display scale (`clamp(1.125rem, 1.5vw, 1.25rem)`) directly beneath `#app-header` while keeping the `aPart City` wordmark completely separate in the header.
- Empty/unnamed builds display soft muted `"Untitled build"` / `"Rakitan baru"` (`isUnnamed: true`).
- Once at least 1 component is selected, shows a static non-pulsing colored dot (`--status-saved-dot` or `--status-edited-dot`) paired with a single-word label (`Saved` / `Edited` | `Tersimpan` / `Diubah`).
- Includes a `>= 44px` pencil trigger (`#btn-active-bar-rename`, icon `pencil` in `js/ui/dom.js`) that swaps into an inline rename form (`#active-build-rename-input`) where `Enter` commits (`handleRenameActiveBuild` in `js/main.js`, setting `isRenamed: true`) and `Escape` cancels cleanly while restoring focus.

### 9.5 Standout Controls, Subtle Decorations, Gentle Footer & Verification Sync
- **Standout Buttons & Single Primary CTA**:
  - `PC Builder` / `FPS Calculator` in `#app-header` render as one prominent `999px` pill switch (`.window-nav`) with icons (`wrench`, `fpsMeter`) and an accent-filled active segment.
  - **Settings** (`#btn-open-settings`) uses a clear gear icon + label secondary button (`.btn-settings`); **Save Build** in `js/ui/summaryPanel.js` is the single filled `btn-primary` CTA on the PC Builder view.
  - All interactive buttons enforce `min-height: 44px` on both desktop and mobile (`375x812` zero horizontal overflow) with crisp hover, press, and `focus-visible` states.
- **Restrained Framing Decorations (`css/base.css`, `css/components.css`, `js/ui/header.js`, `js/ui/sideRails.js`)**:
  - **Header**: faint `16px` radial dot grid (`--header-dot`) behind `.site-header` plus a single `1px` `.header-circuit-trace` line with subtle endpoint nodes along the bottom edge of `#app-header`.
  - **Left & Right Side Rails**: quiet `0.45`-opacity millimeter blueprint rulers (`000`..`400mm` ticks only, zero slogans, zero blobs, zero animations), hidden below `1280px` (`@media (min-width: 1280px)`), strictly `aria-hidden="true"` and `pointer-events: none`.
- **Gentle Single-Line Footer (`index.html`, `js/ui/header.js`, `js/ui/i18n.js`)**:
  - Replaces multi-column technical disclaimers with one centered welcoming line:
    - ID: `Harga dan FPS hanya perkiraan. Selamat merakit!`
    - EN: `Prices and FPS are estimates. Happy building!`
- **Cache Busting & Test Suite Sync (`index.html`, `tests/test.html`, `tests/logic.test.mjs`)**:
  - `index.html` loads `./css/base.css?v=3.2`, `./css/theme.css?v=3.2`, `./css/components.css?v=3.2`, and `./js/main.js?v=3.2`.
  - `tests/test.html` runs **Suites 1-8** (Suites 1-7 plus **Suite 8** verifying all 9 onboarding presets against `data/components.json` for 0 compatibility issues and valid PSU headroom, experience-to-Settings tuning, and first-visit vs returning/hash routing).

---

## 10. v3.2 Addendum: Welcome Stage, "Make it yourself" Animated Showcase, Whoosh/Blur Quick Questions Pop-Up, Build Safeguards & Purpose-Matched Quick Start

Resolved via the `/grill-me` design interviews and visual reference `Main.page.png`, updated with the latest v3.2 refinements (featured interactively in `mockup/index.html`):

### 10.1 Brand & Theme Continuity (R-01, R-21, R-25, R-31)
- **Brand Name**: Retains **`aPart City`** across the Welcome stage, Quick Questions pop-up, PC Builder, and FPS Calculator.
- **Connected Theme Palette**:
  - The Welcome Stage and Quick Questions consume the exact same semantic CSS tokens in `css/theme.css` (`data-theme="dark|light"` and `data-accent="cyan|crimson|emerald|amber"`).
  - **Dark Mode (Default)**: Deep slate canvas (`--bg-page: #0D1016`), elevated rounded hero stage card (`--welcome-card-bg: #121822`, `--welcome-card-border: #2A3548`) carrying a soft atmospheric wash along its top edge composed of `--accent-soft` (cyan by default) and warm hardware copper (`--welcome-glow-copper`).
  - **Light Mode**: Crisp airy canvas (`--bg-page: #F4F6F9`) and bright stage card (`--welcome-card-bg: #FFFFFF`, `--welcome-card-border: #CBD5E1`) with soft `--accent-soft` and copper top washes matching `Main.page.png`.
  - **Contrast & Dose Caps**: Text sits over high-contrast solid-backed regions (`>= 4.5:1` normal text, `>= 7.0:1` accent display word via `--accent-text` across all 8 theme x accent combinations). Zero `backdrop-filter` on `#app-header` or `.welcome-stage-card` (`R-10`; blur is reserved strictly for modal/drawer/onboarding pop-up backdrops), and zero pill eyebrow badges with pulsing dots above the H1 (`R-09`).

### 10.2 Single-Screen Welcome Stage, Entrance Motion & `"Make it yourself"` Continuous 4-Slide Showcase
- **Minimal Header Mode (`js/ui/header.js`)**:
  - When `activeWindow === 'welcome'`, `#app-header` displays the `aPart City` wordmark top-left and utility controls top-right (`ID | EN` switch, `Settings` gear button, plus a secondary `"Ke PC Builder"` / `"Go to PC Builder"` shortcut whenever onboarding was previously completed or the active build already contains parts).
  - `#active-build-window` is hidden (`empty`) while on `'welcome'`.
- **Main Page Entrance Animation**:
  - On Welcome mount (when `prefers-reduced-motion: no-preference`), hero children enter with a gentle staggered fade-lift (`@keyframes welcomeRiseIn`, `340ms cubic-bezier(0.22, 1, 0.36, 1)` with `0ms` / `60ms` / `120ms` / `180ms` delays across lead, headline, CTA row, and showcase stage).
- **Hero Composition (`js/ui/welcomeView.js`)**:
  1. Quiet plain-text lead line (no capsule border, no status dot):
     - ID: `Perakit PC interaktif & kalkulator FPS`
     - EN: `Interactive PC builder & FPS calculator`
  2. Centered display `<h1>` (`clamp(2.15rem, 5.4vw, 3.85rem)`), with the final word colored in `var(--accent-text)`:
     - ID: `Rakit PC ` + `<span class="welcome-accent-word">impianmu</span>`
     - EN: `Build the PC you ` + `<span class="welcome-accent-word">want</span>`
  3. Concise 1-line subtitle (`max-width: 52ch`, `--text-secondary`):
     - ID: `Pilih komponen yang pasti cocok, cek estimasi FPS di 16 game, dan pantau kisaran harga Tokopedia.`
     - EN: `Pick parts that fit together, preview FPS across 16 games, and check Tokopedia reference prices.`
  4. **Primary & Secondary Action Row (`.welcome-cta-row`)**:
     - Primary pill CTA (`#btn-welcome-start`, `min-height: 52px`, `border-radius: 999px`):
       - ID: `Mulai Rakit PC-mu` | EN: `Start Building Your PC`
       - **Transition**: Triggers the **Whoosh + Blurred Background Pop-Up** opening Question 1 over the blurred Welcome stage (see Section 10.3).
     - Secondary pill CTA (`#btn-welcome-continue` / `#btn-welcome-keep-build`, `min-height: 48px`, `border-radius: 999px`):
       - When `countBuildSelection(state.build).totalItems > 0`: displays **`"Pertahankan rakitanku"`** / **`"Keep my current build"`** (or with part count, e.g. `"Keep my current build (4 parts)"`) so users who reopened Welcome never feel forced to overwrite their active parts.
       - Otherwise (when returning with an empty build, or even on first visit as a direct bypass option): displays **`"Langsung ke PC Builder"`** / **`"Go Straight to PC Builder"`**.
       - **Transition**: Triggers a **simple clean fade-lift transition** (`@keyframes builderSimpleEnter`, `240ms cubic-bezier(0.22, 1, 0.36, 1)`) straight into the main `PC Builder` tab.
  5. **`1.5s` `"Make it yourself"` Splash Note + Button-Free Continuous 4-Slide Animated Showcase**:
     - **Initial `1500ms` Intro Hold**: When the Welcome page loads, the showcase stage first displays a large centered display statement **`"Make it yourself"`** (`font-family: var(--font-display)`, `clamp(1.75rem, 3.8vw, 2.75rem)`, `font-weight: 800`, subtle copper/accent framing) for **`1.5s` (`1500ms`)** before smoothly cross-fading/morphing into Slide 1.
     - **4 Animated Native SVG Slides** (`~3800ms` per slide, smooth slide/fade transition between slides + live SVG motion inside each slide):
       - **Slide 1 (`assemble`)**: ID `"Rakit PC sendiri"` / EN `"Build your own PC"` - bespoke SVG chassis cutaway where CPU, dual-fan GPU, and RAM sticks glide and snap into place.
       - **Slide 2 (`compat`)**: ID `"Semua komponen dicek cocok"` / EN `"Every part checked"` - bespoke SVG socket, DDR, mm clearance, and PSU watt rows with sequential check indicators.
       - **Slide 3 (`fps`)**: ID `"Lihat estimasi FPS duluan"` / EN `"See your FPS first"` - bespoke SVG benchmark gauge needle sweeping smoothly alongside animated 1080p / 1440p / 4K bars.
       - **Slide 4 (`price`)**: ID `"Referensi harga Tokopedia"` / EN `"Tokopedia reference prices"` - bespoke SVG component price tags, animated budget meter fill, and Tokopedia / Shopee / Blibli chips.
     - **Button-Free Controls**: The Previous (`<-`), Next (`->`), and `Pause` buttons are **removed**. Only the **4 clean progress-fill indicator dots** (`>= 44x44px` hit targets) appear below the slide; tapping a dot jumps directly to that slide while continuing the continuous loop.
     - **Recorded `R-37` Owner Override**: Owner explicitly chose (`2026-12-12`) to remove the `<-`, `->`, and `Pause` buttons and loop continuously with non-pausing dots after the `1.5s` `"Make it yourself"` intro, overriding `R-39`'s >5s pause-button requirement. `prefers-reduced-motion: reduce` is still strictly honored (skips continuous auto-cycling and shows Slide 1 calmly with manual dot selection). All timers (`setTimeout` for the `1.5s` intro + `setInterval` for the slide loop) are deterministically cleared on unmount.

### 10.3 Whoosh + Blurred-Background Pop-Up Quick Questions (`#onboarding-root` / Pop-Up Tab)
Instead of replacing the entire screen flatly, clicking **`"Start Building Your PC"`** (or clicking `"Retake Quick Questions"` in Settings, or clicking `"Change purpose / presets"` in the PC Builder Hero) opens the Quick Questions as a **centered Pop-Up Tab** over the **blurred underlying page**:

- **Blurred Background + Whoosh Entrance & Per-Question Whoosh Morph**:
  - **Backdrop (`.onboard-popup-backdrop`)**: Covers the viewport over the live Welcome stage (or live PC Builder when opened from Hero/Settings) with `background-color: var(--bg-backdrop)` and `backdrop-filter: blur(10px)` (`-webkit-backdrop-filter: blur(10px)`), fading in smoothly over `220ms`.
  - **Pop-Up Tab Entrance (`@keyframes onboardPopupWhoosh`)**: `290ms cubic-bezier(0.22, 1, 0.36, 1)` from `opacity: 0; transform: translateY(24px) scale(0.93); filter: blur(8px)` to `opacity: 1; transform: translateY(0) scale(1); filter: blur(0)`.
  - **Per-Question Whoosh Transition (`Step 1 -> Step 2 -> Step 3` and `Back`)**: Every time a question is answered (or `Back` is clicked), the outgoing question panel whooshes out (`130ms`: `opacity: 0; transform: translateX(-22px) scale(0.97); filter: blur(5px)`, reversed `+22px` on `Back`) and the incoming question panel whooshes in (`250ms cubic-bezier(0.22, 1, 0.36, 1)`: `from opacity: 0; transform: translateX(24px) scale(0.97); filter: blur(6px)` to `opacity: 1; transform: none; filter: blur(0)`).
  - Under `prefers-reduced-motion: reduce`, all blur/whoosh keyframes collapse to instant swaps (`0ms`).
  - Supports `Escape` to dismiss/skip safely, focus trap inside the pop-up dialog (`role="dialog"`, `aria-modal="true"`), and `>= 44x44px` Back and Skip/Close controls.
- **3 Steps Inside the Pop-Up Tab**:
  1. **Step 1 - Experience Level (`beginner` | `intermediate` | `expert`)**:
     - 3 large illustrated option cards (bespoke native SVG artwork); 1 tap stores the choice, applies `getExperiencePrefsPatch()`, and whooshes to Step 2:
       - **`beginner` (`Pemula` / `Beginner`)**: `{ showComponentDescriptions: true, showIgpuWarning: true, compatLock: 'strict', density: 'comfortable' }`.
       - **`intermediate` (`Menengah` / `Intermediate`)**: `{ showComponentDescriptions: false, showIgpuWarning: true, compatLock: 'strict', density: 'comfortable' }`.
       - **`expert` (`Mahir` / `Expert`)**: `{ showComponentDescriptions: false, density: 'compact' }`.
  2. **Step 2 - Main Purpose (`gaming` | `editing` | `work`)**:
     - 3 large illustrated option cards (`Gaming`, `Editing & Kreator` / `Editing & Creation`, `Kerja & Harian` / `Work & Study`); 1 tap stores `purpose` and whooshes to Step 3.
  3. **Step 3 - Curated Preset Recommendations (`ONBOARDING_PRESETS` in `js/ui/presets.js`)**:
     - Displays **3 verified 100%-compatible presets** (`Budget`, `Balanced`, `High-End`) for the selected purpose (9 total across `gaming`, `editing`, and `work`), plus purpose switcher pills (`Gaming` | `Editing` | `Work`) so users can switch purposes right inside Step 3.
     - `work-budget` and `work-balanced` use CPUs with integrated graphics (`has_igpu: true`, `gpu: null`).
     - Bottom action strip shows:
       - When `countBuildSelection(state.build).totalItems > 0`: a prominent **`"Pertahankan rakitanku saat ini"`** / **`"Keep my current build"`** button (`#btn-onboard-keep-build`) that saves the new Experience/Purpose choices and returns to PC Builder **without overwriting** the current parts, alongside `"Mulai dari Rakitan Kosong"` / `"Start from an Empty Build"` (`#btn-onboard-empty`).
       - When `totalItems === 0`: `"Mulai dari Rakitan Kosong"` / `"Start from an Empty Build"` (`#btn-onboard-empty`).

### 10.4 Safeguard 1: `"Keep my current build"` & Unsaved Overwrite Confirmation
- **Unsaved Build Detection (`hasUnsavedBuildChanges(build, activeBuildMeta)`)**:
  - Returns `true` whenever `countBuildSelection(build).totalItems > 0` AND (`activeBuildMeta.source !== 'saved'` OR `encodeBuild(build) !== activeBuildMeta.baselineEncoded`).
  - (If the build is completely empty, or matches an already-saved build with zero unpersisted edits, `hasUnsavedBuildChanges` is `false`.)
- **`"Keep my current build"` Option**:
  - Shown automatically on both the **Welcome Stage** (`#btn-welcome-keep-build`) and **Quick Questions** (`#btn-onboard-keep-build` in the pop-up footer / Step 3) whenever `totalItems > 0`. Clicking it marks `onboarding.completed = true`, preserves any updated Experience/Purpose settings (so the Hero Quick Start row updates to the new purpose!), closes the pop-up/welcome view, and keeps `state.build` and `state.activeBuildMeta` 100% intact.
- **Confirmation Before Overwriting an Unsaved Build**:
  - Whenever `hasUnsavedBuildChanges(state.build, state.activeBuildMeta)` is `true` and the user triggers a build-replacing action (clicking **"Use This Build"** on a preset in Step 3, clicking **"Start from an Empty Build"** in Step 3, OR clicking a preset chip in the **PC Builder Hero Quick Start row**), the app does **not** immediately wipe `state.build`.
  - Instead, it opens a focused confirmation dialog (`modal.type = 'confirm-overwrite'` in `#modal-root`, `z-index` above `#onboarding-root`) explaining that the current build has unsaved parts, with 3 clear `>= 44px` choices:
    1. **`"Ganti Rakitan"` / `"Replace Build"`** (confirms and applies the new preset or empty build).
    2. **`"Simpan Dulu"` / `"Save Current Build First"`** (opens the Save Build modal so they can save before switching).
    3. **`"Pertahankan Rakitan"` / `"Keep My Current Build"`** (cancels cleanly without losing anything).

### 10.5 Safeguard 2: Purpose-Matched Hero Quick Start Row + `"Change purpose / presets"` Chip (`js/ui/buildSheet.js`)
- Inside `createBuildHero()` (`.build-hero-presets`):
  - Reads the user's chosen `onboarding.purpose` (`'gaming'` | `'editing'` | `'work'`, falling back to `'gaming'` if onboarding was skipped before picking a purpose).
  - Heading displays the active purpose context: e.g. ID `"Mulai cepat: Gaming"` / EN `"Quick start: Gaming"` (or `Editing & Kreator` / `Kerja & Harian`).
  - Renders the **3 `ONBOARDING_PRESETS` matching that purpose** (`Budget`, `Balanced`, `High-End`) instead of the old static 4-preset list (while `STARTER_PRESETS` remains exported in `js/ui/presets.js` for backward compatibility). Clicking any of the 3 preset chips runs through the same unsaved-build overwrite check (`hasUnsavedBuildChanges`) before applying.
  - Appends a 4th distinct interactive chip **`"Ubah tujuan / preset"`** / **`"Change purpose / presets"`** (`#btn-hero-change-presets`, styled with a subtle accent/dashed border + `sliders` icon, `min-height: 44px`). Clicking it opens the **Quick Questions Pop-Up Tab directly at Step 3** (`startOnboardingFlow(3)`) over the blurred PC Builder background with the whoosh animation!

### 10.6 Returning Visitors, Deep Links & Re-Entry (`js/ui/onboarding.js`, `js/main.js`, `js/ui/settingsTab.js`)
- **First Visit**: `pcbuilder_id_onboarding_v1` is absent (`completed: false`) and URL has no `#build=...` payload -> opens `'welcome'`.
- **Returning Visitor**: `completed === true` -> opens `'builder'` directly (with their remembered `purpose` driving the 3 Hero Quick Start presets).
- **Shared `#build=...` Link**: Always opens `'builder'` directly so shared builds load immediately without friction.
- **Re-Entry Anytime**:
  - Clicking the `aPart City` wordmark button (`#btn-brand-welcome`) in `#app-header` returns to `'welcome'` (showing `"Keep my current build"` if parts are picked).
  - `#settings-root` (`js/ui/settingsTab.js`) includes **"Ulangi Pertanyaan Awal"** / **"Retake Quick Questions"** (`#btn-settings-retake-quiz`, which closes Settings and whooshes open the Step 1 Quick Questions Pop-Up over the blurred background) and **"Buka Halaman Sambutan"** / **"Open Welcome Page"** (`#btn-settings-open-welcome`).

---

## 11. v3.3 Addendum: Monitor Setup Tab, Indonesian Marketplace Pricing Calibration, Workstation GPUs & Anti-Slop Restraint

### 11.1 Dedicated Top-Level Monitor Setup Tab (`PC Builder | Monitor | FPS Calculator`)
- **3-Window Primary Header Switch (`js/ui/header.js`, `js/main.js`)**:
  - `.window-nav` now exposes three primary workspace windows: **PC Builder** (`#btn-win-builder`), **Monitor** (`#btn-win-monitor`), and **FPS Calculator** (`#btn-win-fps`).
  - Responsive wrapping (`border-radius: 18px` below `520px`, `999px` above) keeps all three `>= 44px` buttons comfortable and overflow-free at `375x812`.
- **Monitor Setup Architecture (`js/logic/constants.js`, `js/ui/monitorView.js`, `js/share/*`)**:
  - `CATEGORIES` remains the 8 core PC tower slots for 100% backward compatibility with `createEmptyBuild()` and `checkCompatibility()`. `PERIPHERAL_CATEGORIES = ['monitor']` and `SETUP_CATEGORIES = [...CATEGORIES, ...PERIPHERAL_CATEGORIES]` extend setup-wide features cleanly.
  - Picking a monitor attaches `build.monitor = '<mon-id>'`, joining total setup pricing (`calculateBuildPriceStats`), `#build=...;mon:<id>` share URLs (`js/share/buildCodec.js`), `localStorage` saved setups (`js/share/storage.js`), Saved Builds & Store Links (`js/ui/buildShowcase.js`), unsaved-change protection (`hasUnsavedBuildChanges`), and automatic FPS Calculator resolution syncing (`1080p` / `1440p` / `4k`).
  - `createMonitorView()` renders a 2-column setup hero (active monitor SVG/photo preview + total PC & Monitor setup price breakdown + informative GPU/purpose match strip from `resolveRecommendedMonitorProfile`), in-place search/brand/sort/chip filters (`all`, `gaming`, `oled`, `creator`, `1080p`, `1440p`, `4k`), and 22 curated monitors spanning 24"-24.5" 1080p 100Hz-380Hz IPS, 27"-34" 1440p/UWQHD 180Hz-360Hz IPS/WOLED/QD-OLED, and 27"-32" 4K IPS Black & 240Hz QD-OLED creator/gaming displays.

### 11.2 Indonesian Marketplace Pricing Calibration & Workstation Editing GPUs (`data/components.json`, `js/logic/fps.js`)
- **341 Curated Hardware Items (`303 -> 341`)**:
  - Added **8 professional workstation editing GPUs** (`specs.workstation: true`, `'Workstation'` quick-filter chip in the GPU drawer, bespoke enclosed blower + copper chamfer SVG shroud in `js/ui/partArt.js`, and benchmark mappings in `js/logic/fps.js`): Leadtek Quadro T1000 8GB, PNY Quadro RTX 4000 8GB, Leadtek Quadro RTX A2000 12GB, PNY Quadro RTX A4000 16GB, Leadtek NVIDIA RTX 2000 Ada 16GB, Leadtek NVIDIA RTX 4000 Ada 20GB (featured in `editing-high`), PNY NVIDIA RTX 4500 Ada 24GB, and AMD Radeon PRO W7800 32GB.
  - Added new enthusiast parts (`Ryzen 9 9900X3D`, `Ryzen 9 9950X3D`, DDR5 32GB-96GB kits, `WD Black SN850X 1TB`, `Kingston KC3000 2TB`, `Samsung 990 Pro 2TB`) and **22 monitors**.
- **Official Store Indonesian Marketplace Price Recalibration**:
  - Recalibrated `cpu`, `gpu`, `ram`, and `storage` `price_idr` values to Official Store / Box Resmi Indonesian online marketplace street averages (reflecting 2025-2026 NAND SSD and DDR4/DDR5 RAM pricing surges as well as current RTX 50-series / Radeon RX 9000 street pricing).
  - Kept `case`, `cooler`, `psu`, and `motherboard` prices untouched per owner specification.
  - Replaced `"Tokopedia-based"` / `"Tokopedia reference"` copy across Welcome Slide 4 and all bilingual UI strings with general **Indonesian online marketplace pricing** wording while keeping direct 1-click Tokopedia, Shopee, and Blibli search buttons on every part and monitor.

### 11.3 `/antislop-ui` Surface, Accent, Border & Copy Restraint (`css/components.css`, `js/ui/*`)
- **Solid Card Surfaces**: Removed decorative `radial-gradient` glow blobs from `.welcome-stage-card` and `.onboard-popup-sheet`; surfaces rely on crisp elevation tokens and `1px` borders.
- **Cyan Accent Restraint**: Reserved `--accent` / `--accent-cta` / `--accent-text` strictly for primary CTAs and active/selected/focused states; neutralized passive labels and badges (`.brand-version`, `.masthead-kicker`, `.preset-btn-tier`, resting `.preset-btn--change`, `.fps-hw-label`, `.fps-big-unit`, `.welcome-slide-count`, and resting `.onboard-choice-tag`).
- **Zero Dashed Lines**: Replaced every CSS `dashed` border and SVG `stroke-dasharray` across the entire codebase (including empty build slots, incompatible catalog rows, schematic zones, 3D reference rig faces, 3D rear fan/spine, and 3D airflow streamlines) with clean solid borders and solid directional streamlines.
- **Concise Copy Without Parenthetical Explanations**: Trimmed verbose subtitles and stripped `(...)` parenthetical explanations across `js/ui/i18n.js`, `js/logic/constants.js`, `js/logic/compatibility.js`, `js/ui/pcModel3d.js`, and `index.html`.
- **Cache Busting**: Bumped CSS/JS asset query parameters in `index.html` to `?v=3.3`.

---

## 12. v5.1 Addendum: Tactile Hardware Neumorphism 2.0, Smooth Studio Fluid Motion & Audit-001 Remediation

Owner-approved design refresh (replacing flat resting cards with Tactile Hardware Neumorphism 2.0 and Smooth Studio Fluid motion) verified first via `mockup/index.html` and ported cleanly across the full production application.

### 12.1 Recorded `R-37` Owner Creative Overrides
- **Tactile Hardware Neumorphism 2.0 (`R-12` override):** Soft dual light/dark sculpted shadows (`--neu-raised-sm`, `--neu-raised-md`, `--neu-raised-hover`, `--neu-raised-lg`, `--neu-inset-sm`, `--neu-inset-md`) paired with crisp `1px` machined hairline edges (`--border-subtle` / `--border-default`) are explicitly approved on resting hardware cards, recessed empty sockets, meters, inputs, buttons, and viewports across both Dark Graphite and Cool Studio Porcelain Light themes.
- **Smooth Studio Fluid Motion & Live 3D Airflow (`MOTION` / `R-19` override):** Smooth silk deceleration (`--ease-fluid: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-glide: cubic-bezier(0.4, 0, 0.2, 1)`, `300-440ms`, zero bounce) powers directional view slides, gliding pill thumbs, smooth overlay enter+exit animations, rolling price/wattage/FPS count-ups, one-time `IntersectionObserver` scroll reveals, and flowing 3D airflow streamlines + intake fan spin exclusively while the user has `Aliran Udara` toggled ON. `@media (prefers-reduced-motion: reduce)` strictly disables all non-essential motion and loops.

### 12.2 Dual-Theme Palette & WCAG 2.1 AA Contract (`css/theme.css`)
- **Dark Default (Cool Machined Graphite):** Lifted page `#171C26`, surface `#1B212D`, elevated `#202736`, recessed socket/input `#12161F`, subtle top highlight `rgba(255, 255, 255, 0.055)` and deep bottom shadow `rgba(6, 9, 14, 0.70)`.
- **Light Mode (Cool Studio Porcelain):** Page `#E7EDF5`, surface `#ECF1F8`, elevated `#F1F5FA`, recessed socket/input `#DDE5F0`, crisp white highlight `rgba(255, 255, 255, 0.92)` and cool slate shadow `rgba(156, 172, 194, 0.58)`.
- **All 4 Accents Preserved (`cyan`, `crimson`, `emerald`, `amber`)** with verified `>= 4.5:1` WCAG 2.1 AA contrast across every solid surface and alpha-composited fill (Light `--accent-text` tuned to `#075985` / `#9F1239` / `#065F46` / `#92400E`).
- **Dark-PCB SVG Screen Tokens (`audit-001 #1`):** Added `--art-screen-ink: #F1F5FA`, `--art-screen-accent: #7DD3FC`, and `--art-screen-copper: #FDBA74` in both themes so Monitor SVG readouts and Welcome Slide 2/4 text on dark `--art-pcb` exceed `10:1` contrast in both Dark and Light modes, enforced in `scripts/verify-repo.mjs`.

### 12.3 Functional Hardware Depth, Geometry & Chrome Restraint
- **Elevation Mapping:** Empty hardware slots, inputs, meter tracks, 2D/3D viewports, and part art frames sit **recessed** (`--neu-inset-sm/md`); filled Hero, Tier 1, Tier 3, Tier 4, Summary, and interactive buttons sit **softly raised** (`--neu-raised-sm/md`, pressing inset on `:active` / `[aria-pressed="true"]`); Tier 2 remains **open borderless hairline rows** to preserve the 4-tier visual cadence.
- **Precision Machined Soft Geometry:** `--radius-chip: 7px`, `--radius-control: 10px`, `--radius-slot: 16px`, `--radius-overlay: 22px`, pill (`999px`) primary nav trough and welcome CTAs.
- **Studio Chrome Cleanup (`audit-001 #10, #12, #15`):** Removed header dot grid, 3D square graph-paper backdrop, and residual `.corner-frame` L-brackets across FPS and 3D views; standardized overlay backdrop blur at `8px` everywhere (including `#onboarding-root`); framed `.webp` photos inside seamless inset studio mats (`--photo-mat-bg` + `object-fit: contain` + eager loading for above-the-fold heroes `audit-001 #9`).
- **Calm Marketplace & Catalog Restraint (`audit-001 #14, #20`):** Sculpted monochrome `Tokopedia`, `Shopee`, and `Blibli` buttons with subtle brand dot (soft tint on hover) remain on filled slots, Monitor hero/cards, and Saved Builds showcase, and are omitted from the slide-over Catalog Drawer (`pickerDrawer.js`), where rows use calm `btn-accent-outline` `Pilih` buttons.
- **Honest 3D Airflow (`audit-001 #4, #11`):** 3D intake arrows remain cool blue (`--airflow-intake`) and exhaust arrows remain warm orange (`--airflow-exhaust`) matching the legend, while the airflow score rating (`Bagus` / `Cukup` / `Ketat`) displays in its own dedicated status pill.

### 12.4 Responsive Chrome, Smooth Motion & Audit-001 Fixes
- **Compact Mobile & Mid-Desktop Header (`audit-001 #2, #3`):** Single-row desktop header from `1020px` up (zero orphaned Settings button on `1024px` laptops) and compact 2-row mobile header at `375x812` with persistent gliding pill thumb in `.window-nav`.
- **Non-Overlapping Toasts (`audit-001 #7`):** Anchored `#toast-root` bottom-center (`left: 50%; transform: translateX(-50%)`) with slide-up/slide-down animation and subtle progress drain bar so desktop toasts never obscure sticky Summary Panel controls.
- **3-Step Quick Questions Reset & Session Hygiene:** Opening the 3-step onboarding pop-up (`#onboarding-root`) at Step 1 resets session card highlights so Step 1 and Step 2 options start cleanly unselected in their original raised form rather than lingering highlighted from previous `localStorage` sessions; `:hover` is scoped to `@media (hover: hover)` and step focus clears cleanly between transitions.
- **Full Bundled `audit-001` Fixes:** Explicit `:focus-visible` outline on `.chassis-zone` (`#6`), lazy-load error panel with retry button (`#8`), Upgrade Advisor accurate same-core gaming/3D V-Cache rationale (`#5`), calm neutral Advisor/Compare deltas (`#13`), eliminated duplicate Welcome/Header/Hero/Monitor/FPS readouts (`#17`), non-identical Compare Builds default (`#18`), formatted Rupiah helper under custom budget inputs (`#19`), Monitor Hero alignment (`#21`), `v5.1` version strings (`#22`), Part Quick-Inspect pop-up (`#modal-root`), and `?v=5.1` cache-busting in `index.html`.

---

## 13. v5.2 Addendum: Welcome Storyboard Animation, Legacy 13-GPU Pack, Static Price Overlay & Clean-Room PC Previews

### 13.1 Welcome-First Entry & 4-Scene Colorful Storyboard Reel (`js/ui/onboarding.js`, `js/ui/welcomeView.js`, `css/welcome.css`)
- **Always Land on Welcome at `/`:** `resolveInitialWindow()` always opens `'welcome'` when visiting `/` with no `#build=...` share payload (even after `onboarding.completed === true`). Shared links (`#build=...`, `/b/:id`) and explicit workspace deep-links (`/builder`, `/monitors`, `/fps`) continue routing directly into their target workspace.
- **Editorial Headline & Immediate Playback:** Replaced generic `"Build a PC you want"` with ID `"Dari Sketsa ke Frame Rate Nyata."` / EN `"From Blueprint to Real Frame Rates."` and removed the `1.4s` `"Make it yourself"` splash delay so the showcase animates immediately on entry.
- **4-Scene Continuous Storyboard Reel (~19.2s loop, hardware-authentic `--story-*` palette tokens in `css/theme.css`):**
  1. **Scene 1 (`01 Rakit 3D`):** Isometric 3D PC enclosure built part-by-part (Motherboard -> CPU + RAM -> GPU -> PSU -> Glass + Airflow).
  2. **Scene 2 (`02 Cek Cocok`):** Animated slide-box compatibility checks (`AM5`, `DDR5-6000`, `GPU <= 360mm`, `PSU 750W`) and full-fill validation meter.
  3. **Scene 3 (`03 Hitung FPS`):** Live rAF rolling FPS numbers and bars across games against a `180Hz` display reference line.
  4. **Scene 4 (`04 Harga Toko`):** Live rAF rolling Indonesian Rupiah price tally paired with Tokopedia, Shopee, and Blibli pills.
  - Supports clickable chapter pills with live progress fill, pause-on-hover/focus, and static legible fallback under `@media (prefers-reduced-motion: reduce)`.

### 13.2 Clean-Room 2D & 3D PC Previews + Global Overlap Elimination (`js/ui/chassisPreview.js`, `js/ui/pcModel3d.js`, `js/ui/buildSheet.js`, `js/ui/partArt.js`)
- **2D PC Preview (`viewBox="0 0 380 272"`):** Removed the overlapping floating `#chassis-hover-tooltip` inside the SVG canvas and replaced it with a dedicated `.chassis-status-strip` cleanly beneath the SVG. Repositioned GPU label above fan circles, separated Motherboard/CPU/RAM/Storage/PSU/Case badge bay coordinates with zero collision, and stopped nested zone hover flicker (`e.stopPropagation()`).
- **3D Case Preview (`js/ui/pcModel3d.js`, `css/pc3d.css`):** Shortened PSU text with ellipsis clipping protection, pushed cooler offset clear of the Motherboard top badge, and capped GPU width clear of the front-right storage bay.
- **Global Chrome Cleanup:** Removed floating `.inspect-hint` pill over `xl` product photos (`partArt.js`), removed duplicate `< 1080px` `.build-hero-readout--mobile-only` (`buildSheet.js`, keeping `.mobile-summary-bar`), blurred drawer filter chips on pointer click (`pickerDrawer.js`), and added gliding `.trough-thumb` indicators on overlay segmented controls (`autoBuilderModal.js`, `upgradeAdvisorView.js`, `compareView.js`).

### 13.3 Legacy 13-GPU Pack (`GTX 700`, `GTX 900`, `RX 400`)
- Appended 13 classic GPUs to `data/parts-core.json` (`319 -> 332` core parts, `354` total with 22 monitors) tagged with `market_tier: "legacy"`, complete benchmark scores in `js/logic/fps.js`, and calm `"Legacy · Bekas"` / `"Legacy · Used"` badges.
- Legacy GPUs work seamlessly in Builder, FPS Calculator, Upgrade Advisor (as current GPU), and Compare Builds, while being automatically excluded from Auto-Builder new-rig recommendations (`autoBuilder.js`), Upgrade Advisor upgrade targets (`upgradeAdvisor.js`), and Best Value badges (`value.js`).

### 13.4 Zero-Backend Static Price Overlay, Live FX & Custom Store Price Override (`data/prices-live.json`, `js/data/pricingOverlay.js`, `scripts/sync-prices-sheet.mjs`)
- Added `data/prices-live.json` (`usd_idr_rate: 18380`, recalibrated late-2026 volatile RAM, SSD, and RTX 50 / RX 9070 prices) overlaid non-destructively in `catalogLoader.js`.
- Added 24h-cached browser USD/IDR FX refresh (`open.er-api.com`, silent offline fallback) used by `js/ui/format.js`.
- Added **"Harga Toko Kamu" / "Your Store Price"** input + Reset button inside the Part Quick-Inspect Pop-Up (`js/ui/modals.js`, persisted in `localStorage` `pcbuilder_id_custom_prices_v1`) with `"Harga Kustom"` / `"Custom Price"` tags across all slots and monitors.
- Added zero-dependency Google Sheet CSV sync (`scripts/sync-prices-sheet.mjs`), daily GitHub Actions workflow (`.github/workflows/sync-prices.yml`), and `docs/PRICING_SYNC.md`.
- Bumped all `index.html` asset query strings and `versionTag` strings to `v5.2`.

---

## 14. v5.3 Addendum: 2-Beat Welcome Choreography, Unified Living 3D Animation & Sitewide Low-Copy Diet

### 14.1 Two-Beat Welcome Opening & Universal Main Title (`js/ui/welcomeView.js`, `css/welcome.css`, `js/ui/i18n.js`)
- **Universal Non-Gaming-Only Headline:** Replaced `"Dari Sketsa ke Frame Rate Nyata."` with ID `"Dari Satu Ide Jadi PC Utuh."` / EN `"One Idea. One Complete Machine."` and a crisp 4-word line (`"Main, edit, kode, kerja."` / `"Play, create, code, work."`), removing the passive eyebrow label above `<h1>`.
- **Beat 1 (Initial 5 Seconds, Static & Calm):** Opens strictly on the bold universal headline, 4-word tagline, and primary CTAs directly on the open borderless page canvas (Google Material Design 3 / Zero-Chrome Open Canvas aesthetic: zero outer card box, zero loading line, zero watch preview button). Zero animation plays during Beat 1; scrolling (`wheel`) advances immediately.
- **Beat 2 (Title Fades Away -> Borderless Unified Animation + Synced Creative Words):** After 5 seconds, the main title fades smoothly upward while preserving the single `<h1>` in the accessibility tree (`R-39`), revealing one large continuous Living 3D PC + Floating Morphing Content directly on the open page canvas (zero outer wrapper box, zero dark frame wall, zero chapter boxes, zero pause or title buttons), paired with large kinetic creative phrases above and primary CTAs floating cleanly beneath.

### 14.2 Single Continuous Living 3D PC & Morphing Studio Panel (Zero AI-Slop)
- Replaced the 4-card slideshow with **one continuous 16-second loop** keeping a single large 3D isometric PC (`220px x 194px`) alive across all 4 phases (zero decorative `"LIVE"` dots, zero decorative `3px` colored left stripes):
  1. **Phase 0 (`Rakit 3D`):** Giant 3D PC centered full-stage while Motherboard (`B650 AM5`), CPU (`RYZEN`), dual `DDR5` sticks, triple-fan `RTX 5070`, `PSU 750W GOLD`, tempered glass, and airflow streams assemble part-by-part (`"Pasang part demi part."` / `"Snap every part in place."`).
  2. **Phase 1 (`Cocok`):** The assembled 3D PC glides smoothly left as a single Studio Panel expands beside it showing 4 clean compatibility verification tiles and emerald checkmarks (`"Semua soket pasti cocok."` / `"Every socket locks in."`).
  3. **Phase 2 (`Performa`):** The Studio Panel morphs smoothly into multi-purpose workloads covering gaming (`Valorant`, `Cyberpunk 2077`), `Render Video 4K`, and `Coding & Multitask` (`"Siap main, render, dan kerja."` / `"Built to play, render, and work."`).
  4. **Phase 3 (`Harga`):** The Studio Panel morphs into a live rolling Indonesian Rupiah total (`Rp 29.900.000`) with tinted `Tokopedia`, `Shopee`, and `Blibli` store pills (`"Harga toko terhitung seketika."` / `"Store totals, calculated live."`), looping cleanly with full Pause (`R-39`) and `prefers-reduced-motion` static fallback.

### 14.3 Sitewide Low-Copy Diet (~55% Shorter Descriptions)
- Tightened descriptions across Welcome, 3-Step Onboarding cards, Preset highlights, Monitor hints, 3D camera hints, Settings toggles, Modals, Advisor overlays, and opt-in beginner component guides in `js/ui/i18n.js` and `js/ui/presets.js` to concise 4-8 word single-line copy with full ID/EN parity and bumped all `index.html` asset references to `?v=5.3`.

---

## 15. v6.0 Addendum: Notebook Editorial 4-Band Homepage, Editorial Trio Fonts & Photorealistic 3D Studio Assets

### 15.1 Design Read & User-Approved Creative Direction (`R-37`, `R-23`)
- **Design Read:** Editorial hardware configurator homepage for PC builders, gamers, creators, and professionals, inspired by the calm, sculptural clarity of `https://notebook.google/` layered over aPart City's Graphite Dark & Cool Porcelain Light system (`ENERGY 2 / RHYTHM 3 / MOTION 2`).
- **Editorial Trio Typography (`index.html`, `css/theme.css`):**
  - `Plus Jakarta Sans` (400-800) for modern geometric editorial UI and display headings.
  - `Instrument Serif` (italic 400) for calm editorial contrast accents on the hero headline and section titles (`.welcome-serif-accent`).
  - `JetBrains Mono` (500-700) strictly for wattages, specs, FPS numerals, and live Rupiah prices (`R-06`).
  - Loaded via Google Fonts (`display=swap` + preconnect, allowed in `_headers` and `functions/_lib/securityHeaders.js` CSP) with graceful local system fallbacks offline.
- **6 Cohesive Photorealistic 3D Hardware Studio Renders (`assets/welcome/*.jpg`, 262 KB total):**
  - `hero-pc-rig.jpg` (`960x720`, `fetchpriority="high"`), `part-cpu.jpg`, `part-gpu.jpg`, `part-motherboard.jpg`, `part-ram-ssd.jpg`, `part-monitor.jpg` (`640x640`, `loading="lazy"` below the fold, explicit `width`/`height` for zero CLS `R-40`).

### 15.2 Full 4-Band Editorial Homepage Flow (`js/ui/welcomeView.js`, `css/welcome.css`)
1. **Band 1 (Rounded Atmospheric Editorial Hero):** Rounded `34px` studio hero canvas (`--welcome-hero-surface`) with whisper-soft top pastel aura tokens (`--welcome-hero-aura-1..3`). Opens with 5-second static Beat 1 title hold (`Plus Jakarta Sans` + `Instrument Serif` italic accent), then transitions smoothly into Beat 2 Photorealistic 3D Assembly (`hero-pc-rig.jpg` + 4 orbiting 3D hardware studio renders) and morphing telemetry panels.
2. **Band 2 (Curved Hardware Flow Diagram):** 3-column serene visual diagram linking 4 photorealistic part pills -> inline SVG cubic Bezier arcs -> central `aPart City` medallion -> 3 clickable destination cards (`13-Rule Fit Check`, `16-Game FPS Sync`, `Monitor & Store Links`).
3. **Band 3 (Interactive Feature Showcase Carousel):** Rounded ambient showcase card (`--welcome-card-tint-1..4`) flanked by 48px circular previous/next arrow buttons (with `ArrowLeft`/`ArrowRight` keyboard support) and expanding pill pagination dots highlighting Compatibility, Monitor & FPS, 3D Case & Airflow, and Indonesian Retail Pricing / Auto-Builder.
4. **Band 4 (4 Featured 1-Click Curated Starter Builds):** 2x2 asymmetric 12-column editorial grid (`7+5` / `5+7` desktop, 1-column mobile `375px`) displaying 4 real verified builds from `ONBOARDING_PRESETS` with live catalog-calculated IDR/USD totals, real wattages, photorealistic 3D visuals, and working 1-click load buttons with Safeguard 1 overwrite protection (zero fake testimonials `R-18`, zero invented numbers `R-17`).

### 15.3 Security Hardening Shipped Alongside `v6.0`
- Strict Cloudflare Pages `_headers` and `functions/_lib/securityHeaders.js` (`script-src 'self'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `sandbox` CSP on `/api/og/:id`), externalized `js/antiFouc.js`, callback replacers in `edgePreview.js`, streaming 4 KB body limit + Same-Origin CSRF guard + KV read-before-write deduplication in `functions/api/share.js`, CSSOM style/URL validation in `js/ui/dom.js`, and input/prototype caps across `buildCodec.js`, `storage.js`, `actions.js`, `modals.js`, `pricingOverlay.js`, and `scripts/sync-prices-sheet.mjs`.
