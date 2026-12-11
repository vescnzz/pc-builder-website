# aPart City v3.0: Local and GitHub Skills Curation Report

Post-build curation audit of the 5 locally installed skills in `.agents/skills/` and 6 verified GitHub skill repositories for **aPart City v3.0**. This report is read-only and non-destructive: no files under `.agents/skills/` or production/test directories were modified, moved, or deleted.

---

## 1. Project Architecture and Windows Host Baseline (Measured)

Every skill verdict below is evaluated against the actual aPart City v3.0 codebase and Windows host constraints measured directly from the workspace:

- **Application Stack (`docs/CONTRACT.md`, `docs/DESIGN.md`)**:
  - Vanilla HTML5, CSS3, and ES modules (`28` JS files under `js/`, `3` CSS files under `css/`, `3` test files under `tests/`, `303` components including `26` cases in `data/components.json`).
  - Zero frameworks (no React/TSX/Tailwind), zero bundlers, zero external CDN/fonts, zero WebGL, zero `innerHTML`, zero raw hex literals outside `css/theme.css`, zero `U+2014` em dashes, and zero decorative emoji.
  - Bilingual UI (`id` default with full `en` parity in `js/ui/i18n.js`), WCAG 2.1 AA across Warm Studio Light (default) and Warm Obsidian Dark x 4 accents, `>= 44px` mobile tap targets at `375x812`, and `prefers-reduced-motion: reduce`.
  - Tracked technical documentation already covers architecture and design rules (`docs/DESIGN.md`: `551` lines; `docs/CONTRACT.md`: `487` lines; `docs/DATA_GUIDE.md`: updated with link to this report).
- **Windows Host Environment (Probed via PowerShell)**:
  - **Available**: Git (`C:\Program Files\Git\cmd\git.exe`), Windows PowerShell (`powershell.exe`), Microsoft Edge (`msedge.exe`), Google Chrome (`chrome.exe`).
  - **Not Installed**: Node.js (`node`, `npm`, `npx` missing), PowerShell Core (`pwsh` missing), Python 3 (`python` / `python3` resolve only to the Microsoft Store execution alias stub exiting with code `9009`; `py` missing).
  - **Local Verification Path**: PowerShell `HttpListener` static server (`http://localhost:8000/`) + browser-native test runner (`http://localhost:8000/tests/test.html`, Suites 1-6) in host Edge/Chrome, plus `node --test tests/` on hosts where Node.js is installed.
- **Git Tracking Boundary**: `.gitignore` ignores `.agents/` (`# Konfigurasi & skill AI lokal (hapus baris ini jika ingin ikut di-push)`), so `.agents/skills/` stays local on the owner's checkout while `docs/SKILLS_CURATION.md` is git-tracked.

> **Evidence Scope Note (C-5)**: Because `.agents/` is gitignored, `.agents/skills/` is not replicated inside the isolated worker worktree (`Test-Path '.agents/skills'` returned `False`; only `.agents/HANDOFF.md` at `10,096` bytes exists in the worktree `.agents/` directory, and sandbox rules prohibit reading paths outside the worktree). In accordance with Evidence Over Claims, per-skill file counts and `SKILL.md` line counts are marked `Verify on host checkout` rather than estimated. Use the PowerShell command in Section 2.1 on the source checkout to print exact local file/line counts in one pass.

---

## 2. Audit of Installed Local Skills (`.agents/skills/`)

| Local Skill | Upstream / `VERSION` | File & `SKILL.md` Line Counts | Runtime Dependencies & Helper Scripts | Vanilla HTML/CSS/ESM Fit | Windows Host Fit | Verdict |
|---|---|---|---|---|---|---|
| `antislop` | `miqdadbadjuber/anti-slop` / `VERSION` `3.2.32` (context-verified) | Verify on host checkout (not in gitignored worktree) | None (pure Markdown core rules) | **High** - Enforces C-5 Evidence Over Claims, zero `U+2014`, zero decorative emoji, and concise technical copy aligned with `docs/CONTRACT.md`. | **High** - Works offline with zero Node/Python dependencies. | **Keep** |
| `antislop-ui` | `miqdadbadjuber/anti-slop` / No `VERSION` noted | Verify on host checkout (not in gitignored worktree) | None (pure Markdown UI rules) | **High** - Directly backs `docs/DESIGN.md` Section 2 (DURING dials `ENERGY: 2`, `RHYTHM: 3`, `MOTION: 2`, R-31 surface table, blur/shadow/glow caps, badge caps). | **High** - Works offline with zero Node/Python dependencies. | **Keep** |
| `frontend-ui-engineering` | Local installed skill / No `VERSION` noted | Verify on host checkout (not in gitignored worktree) | None (pure Markdown reference) | **Mixed** - Strong WCAG 2.1 AA, ARIA, keyboard focus, and responsive layout patterns, but code examples assume React/TSX/Tailwind which conflict with vanilla `el()`, zero-bundler CSS tokens, and no-framework rules. | **High** - Pure Markdown, works offline. | **Keep with Scoping** |
| `ui-ux-pro-max` | `nextlevelbuilder/ui-ux-pro-max-skill` / No `VERSION` noted | Verify on host checkout (not in gitignored worktree) | `scripts/search.py` requires **Python 3**; static `references/*.md` and data files need no runtime | **Low-Medium** - Static references can inspire broad redesigns, but palette/font suggestions risk colliding with locked Warm Studio Light / Warm Obsidian Dark tokens and zero-CDN system fonts. | **Partial (Script Blocked)** - `scripts/search.py` fails on host without Python 3 (`exit 9009` stub). | **Defer / Archive** |
| `webapp-testing` | `anthropics/skills` (`skills/webapp-testing`) / No `VERSION` noted | Verify on host checkout (not in gitignored worktree) | `scripts/with_server.py` requires **Python 3 + Playwright** | **Low (Current Workflow)** - Browser E2E automation is useful only when Python + Playwright are available; current verification uses PowerShell `HttpListener` + `tests/test.html`. | **Blocked** - Neither Python 3 nor Playwright is installed on the host. | **Defer / Archive** |

### 2.1 Reproducible Host Measurement Command (Source Checkout)

Run this read-only PowerShell command from the owner's source checkout root to record exact file counts, `SKILL.md` line counts, `VERSION` values, and helper script paths for all 5 installed local skills:

```powershell
Get-ChildItem '.agents/skills' -Directory | Sort-Object Name | ForEach-Object {
  $files = Get-ChildItem $_.FullName -Recurse -File
  $skillMd = Join-Path $_.FullName 'SKILL.md'
  $verPath = Join-Path $_.FullName 'VERSION'
  $scripts = @($files | Where-Object { $_.Extension -in '.py','.js','.mjs','.sh','.ps1' } | ForEach-Object { $_.Name }) -join ', '
  [PSCustomObject]@{
    Skill        = $_.Name
    Files        = $files.Count
    SkillMdLines = if (Test-Path $skillMd) { (Get-Content $skillMd).Count } else { 0 }
    Version      = if (Test-Path $verPath) { (Get-Content $verPath -Raw).Trim() } else { '-' }
    Scripts      = if ($scripts) { $scripts } else { 'none' }
  }
} | Format-Table -AutoSize
```

### 2.2 Detailed Scoping Notes for Retained Local Skills

- **`antislop` + `antislop-ui` (Keep)**: Primary writing, evidence, and UI-restraint guardrails for all v3.x work. Zero overlap with each other; both match `docs/DESIGN.md` and `docs/CONTRACT.md`.
- **`frontend-ui-engineering` (Keep with Scoping)**: Restrict usage strictly to WCAG 2.1 AA contrast, semantic landmarks, dialog/drawer focus trapping, ARIA states, and responsive tap-target principles. Explicitly disregard React hooks, JSX/TSX syntax, and Tailwind utility classes when authoring `js/ui/*.js` or `css/*.css`.
- **`ui-ux-pro-max` (Defer / Archive)**: Defer active use during v3.x maintenance because `scripts/search.py` cannot run without Python 3 and `docs/DESIGN.md` already defines the locked design system. Keep archived (not permanently deleted) if you want static `references/*.md` available for a future v4.0 visual overhaul.
- **`webapp-testing` (Defer / Archive)**: Defer until Python 3 and Playwright are installed on the host machine. Until then, keep `tests/test.html` (Suites 1-6) served via PowerShell `HttpListener` as the primary browser verification harness.

---

## 3. Evaluation of Verified GitHub Skill Repositories

Only facts verified against the repository listings provided in project context are cited below (no unverified star counts, download totals, or release dates).

| Repository | Exact URL | Relevant Skill Path(s) & Focus | Overlap / Conflict Analysis | Verdict | Offline / No-Node Manual Copy Notes |
|---|---|---|---|---|---|
| `miqdadbadjuber/anti-slop` | `https://github.com/miqdadbadjuber/anti-slop` | `antislop` (installed), `antislop-ui` (installed), plus `antislop-code` (removes obvious/redundant AI comments without changing logic) and `antislop-copywriting` (filters generic marketing prose, hollow CTAs, em dashes). Pure Markdown, zero runtime dependencies. | Same rule family as installed `antislop` + `antislop-ui`; zero conflict. `antislop-code` directly helps keep the 28 vanilla ES modules concise; `antislop-copywriting` helps keep bilingual `id`/`en` copy and docs crisp. | **Add** (`antislop-code`; optional `antislop-copywriting`) | `git clone` (or download ZIP) to a temp folder, then copy `antislop-code/` (and optionally `antislop-copywriting/`) into `.agents/skills/`. Zero Node/Python required. |
| `vercel-labs/agent-skills` | `https://github.com/vercel-labs/agent-skills` | `skills/web-design-guidelines/SKILL.md` - Audits HTML/CSS/UI against 100+ Web Interface Guidelines (ARIA, focus states, forms, typography, `prefers-reduced-motion`, responsive layout) outputting concise `file:line` findings. Pure Markdown. | Complements `antislop-ui` (structured accessibility/UI checklist vs aesthetic restraint). Partially supersedes the a11y portion of `frontend-ui-engineering` without React/Tailwind baggage. | **Add** | Copy `skills/web-design-guidelines/` into `.agents/skills/web-design-guidelines/` via `git clone`/ZIP, **and vendor its referenced guidelines rulebook locally** inside that skill folder so audits run 100% offline instead of fetching over the network. |
| `anthropics/skills` | `https://github.com/anthropics/skills` | `skills/frontend-design/SKILL.md` (studio-level aesthetic direction avoiding generic AI aesthetics) and `skills/webapp-testing/SKILL.md` (Python 3 + Playwright, already installed locally). | `frontend-design` overlaps heavily with `docs/DESIGN.md` + `antislop` + `antislop-ui` if stacked concurrently on v3.x maintenance. `webapp-testing` duplicates the already-installed local copy and remains blocked without Python 3 + Playwright. | **Optional** (`frontend-design` for future major redesigns only) | Do not activate during routine v3.x edits. For a future v4.0 concept phase, manually copy `skills/frontend-design/` from `git clone`/ZIP (pure Markdown, zero Node/Python). |
| `nextlevelbuilder/ui-ux-pro-max-skill` | `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` | Upstream of locally installed `ui-ux-pro-max` (searchable local design intelligence via `scripts/search.py` + static `references/`). | Duplicate of locally installed `ui-ux-pro-max`. Interactive search requires Python 3 (not installed), and generated styles can conflict with aPart City's locked theme tokens and zero-CDN system fonts. | **Optional** (Upstream sync only if Python 3 is installed later) | Already present locally; no install needed now. If re-enabled later after installing Python 3, refresh via `git clone`/ZIP and verify `python --version`. |
| `pbakaus/impeccable` | `https://github.com/pbakaus/impeccable` | Design vocabulary and critique workflow (`/shape`, `/critique`, `/audit`, `/polish`, OKLCH tokens, contrast checks). | High overlap with installed `antislop` + `antislop-ui`. Stacking two opinionated design critique systems creates conflicting rules and token formats (OKLCH workflows vs aPart City's verified `css/theme.css` hex tokens). | **Skip** (Watchlist only) | Avoid installing alongside `antislop-ui`. Revisit only if replacing `antislop-ui` entirely on a future project. |
| `obra/superpowers` | `https://github.com/obra/superpowers` | Process and workflow orchestration (brainstorming, implementation plans, strict TDD, subagent loops). | Direct redundancy and friction against this repository's active `Plan > Mockup > Build` workflow and `docs/CONTRACT.md` ownership/review gates. | **Skip** | Do not install for this repository. |

---

## 4. Recommended Minimal Skill Stack for aPart City v3.x

Keep the active local stack lean (4-5 non-overlapping, zero-dependency Markdown skills) so agent prompts stay focused and free of conflicting framework assumptions:

1. **`antislop`** *(Local - Keep)*: Core factual discipline (C-5), zero `U+2014`, zero decorative emoji, concise handoffs.
2. **`antislop-ui`** *(Local - Keep)*: Visual restraint, DURING dials, R-31 surface purposes, blur/shadow/glow caps.
3. **`web-design-guidelines`** *(From `vercel-labs/agent-skills` - Add, with vendored offline rulebook)*: Concise `file:line` HTML/CSS/ARIA/focus/motion audit before releases.
4. **`antislop-code`** *(From `miqdadbadjuber/anti-slop` - Add; pair optionally with `antislop-copywriting`)*: Keeps vanilla JS comments signal-dense without altering logic.
5. **`apart-city-vanilla-guard`** *(Optional custom project skill - see Section 6)*: Single compact checklist encoding aPart City v3.x's exact contract invariants.

**Scoped / Standby**:
- **`frontend-ui-engineering`**: Keep scoped strictly to WCAG/ARIA principles (or archive once `web-design-guidelines` is vendored locally).
- **`ui-ux-pro-max` & `webapp-testing`**: Move to an offline archive folder until Python 3 (+ Playwright for E2E) is installed or a v4.0 redesign begins.

---

## 5. Non-Destructive Owner-Approved Cleanup Checklist

All 5 local skills under `.agents/skills/` remain untouched by this report. When ready, the owner can apply these reversible steps directly on the Windows source checkout:

- [ ] **1. Snapshot current local skill metrics**: Run the read-only PowerShell inventory command in Section 2.1 on the source checkout and confirm all 5 folders (`antislop`, `antislop-ui`, `frontend-ui-engineering`, `ui-ux-pro-max`, `webapp-testing`).
- [ ] **2. Archive (do not delete) deferred skills**: Create `.agents/skills-archive/` and move `ui-ux-pro-max` and `webapp-testing` there so they stop loading into active prompts while staying 100% recoverable:
  ```powershell
  New-Item -ItemType Directory -Force '.agents/skills-archive' | Out-Null
  Move-Item '.agents/skills/ui-ux-pro-max' '.agents/skills-archive/ui-ux-pro-max'
  Move-Item '.agents/skills/webapp-testing' '.agents/skills-archive/webapp-testing'
  ```
- [ ] **3. Add recommended zero-dependency GitHub skills (no Node/npx needed)**:
  - Clone `https://github.com/miqdadbadjuber/anti-slop` to a temporary directory and copy `antislop-code/` (and optionally `antislop-copywriting/`) into `.agents/skills/`.
  - Clone `https://github.com/vercel-labs/agent-skills` to a temporary directory, copy `skills/web-design-guidelines/` into `.agents/skills/web-design-guidelines/`, and save a local offline copy of its referenced Web Interface Guidelines rulebook inside that folder.
- [ ] **4. Scope or archive `frontend-ui-engineering`**: Either keep it strictly as an on-demand WCAG/ARIA reference (never copying React/TSX/Tailwind snippets) or move it to `.agents/skills-archive/` once `web-design-guidelines` is in place.
- [ ] **5. Keep `.agents/` gitignored**: Leave `.agents/` in `.gitignore` so personal skill folders stay out of public commits. If you later create `apart-city-vanilla-guard`, keep it in `.agents/skills/apart-city-vanilla-guard/` (local) or track only its template in `docs/`.

---

## 6. Blueprint: Optional Project Skill (`apart-city-vanilla-guard`)

If you want a single zero-dependency skill tailored specifically to aPart City v3.x (catching repo-specific regressions without Python or Node), create `.agents/skills/apart-city-vanilla-guard/SKILL.md` using the compact blueprint below:

```markdown
---
name: apart-city-vanilla-guard
description: Enforce aPart City v3.x vanilla HTML5/CSS3/ES module architecture, visual token discipline, pure logic boundaries, and offline safety gates.
---

# apart-city-vanilla-guard

Apply on every edit to `index.html`, `css/`, `js/`, `data/`, `assets/parts/`, `tests/`, or `docs/` in aPart City v3.x.

## Hard Invariants (Fail Closed)
1. **Zero Frameworks / Zero External Assets**: Vanilla HTML5, CSS3, and ES modules only. No React/Tailwind/bundlers/WebGL/CDN/external fonts (`<link>` or `@import` to remote hosts).
2. **Safe Native DOM Only**: Zero `.innerHTML` anywhere in `js/` or `tests/test.html`. Build all HTML/SVG nodes via `el()`, `document.createElementNS()`, and `textContent`.
3. **Token-Only Styling**: Zero raw hex literals outside `css/theme.css`. All rules in `css/base.css`, `css/components.css`, `js/ui/partArt.js`, and `js/ui/pcModel3d.js` consume semantic CSS variables (`var(--...)`).
4. **Theme, Contrast & Motion**: Preserve Warm Studio Light default (`data-theme="light"`) + Warm Obsidian Dark (`data-theme="dark"`) across all 4 WCAG 2.1 AA accents (`cyan`, `crimson`, `emerald`, `amber`), zero `backdrop-filter` on `#app-header` or `#active-build-window`, `>= 44px` mobile tap targets at `375x812`, and `prefers-reduced-motion: reduce`.
5. **Pure Logic & Preserved Persistence**: Keep `js/logic/*` and `js/share/*` 100% DOM-free (`document.`/`window.` forbidden). Preserve `pcbuilder_id_prefs_v1`, `pcbuilder_id_saved_builds_v1`, `#build=<encoded>` hash format, and `apart-city-builds.json` export name.
6. **Offline Photo & Data Safety**: Reject remote/unsafe photo paths (`http://`, `https://`, `//`, `data:`, `..`) in `js/ui/partArt.js` (`sanitizeLocalPartPhotoPath`); keep valid `data/components.json` IDs (`^[a-z0-9-]+$`) and `assets/parts/manifest.json`.
7. **Feature & Parity Coverage**: Keep 100% `id`/`en` key parity in `js/ui/i18n.js`, 16-game FPS monotonicity (including `rainbow-six-siege-x`), and 26-case Tier 04 3D coverage in `js/ui/pcModel3d.js`.
8. **Brand & Copy Cleanliness**: Preserve exact `aPart City` casing; zero `U+2014` em dashes; zero decorative emoji; zero legacy brand remnants.

## Verification Steps (Windows / No-Node Safe)
- Run static PowerShell audit (zero `U+2014`, zero `innerHTML`, zero raw hex outside `css/theme.css`, balanced CSS braces, 100% resolved ESM imports, icons, CSS tokens, and `id`/`en` i18n keys).
- Serve locally via PowerShell `HttpListener` and run `http://localhost:8000/tests/test.html` (Suites 1-6) in Microsoft Edge/Chrome.
- If Node.js is available on the host, also run `node --test tests/`.
```

---

## 7. Portable Website Craft Skill (`skills/crafted-website-ux-ui/`)

To capture the proven website UX, UI, and anti-AI-slop lessons from this project in a form reusable across any future website or web app, this repository tracks a standalone, zero-dependency, 100% project-agnostic skill package under `skills/crafted-website-ux-ui/`.

Because `.agents/` remains gitignored (leaving `.gitignore` and all existing folders in `.agents/skills/` untouched), storing the skill in git-tracked `skills/` keeps it cleanly versioned and portable while letting you activate or remove it reversibly at any time.

### 7.1 Package Structure (Progressive Disclosure)

| File | Role | Dependencies |
|---|---|---|
| [`skills/crafted-website-ux-ui/SKILL.md`](../skills/crafted-website-ux-ui/SKILL.md) | Concise operational guide (`<= 240` lines) covering craft-over-color anti-AI-slop rules, UX comfort, ~50-60% boilerplate copy reduction, pictures-first empty/filled states, single responsive live hero, separated workspace bar with inline rename, varied container cadence, `>= 44px` controls with one primary CTA per view, restrained framing, one-shot micro-feedback honoring `prefers-reduced-motion`, WCAG 2.1 AA contrast (including alpha-composited badges), and `375px` mobile verification. | None (pure Markdown) |
| [`skills/crafted-website-ux-ui/references/anti-slop-audit-checklist.md`](../skills/crafted-website-ux-ui/references/anti-slop-audit-checklist.md) | On-demand reference containing structured `Tell / Why / Fix` anti-slop diagnostic tables, a one-purpose-per-surface architecture template, effect dose-cap rules (blur, shadow, glow, motion, badges, framing), and a 6-part pre-delivery audit gate. | None (pure Markdown) |

### 7.2 Reversible Activation Commands (Windows PowerShell)

Choose **one** of the three options below from the repository root. None of these commands modify `.gitignore` or touch existing skills inside `.agents/skills/`.

#### Option A: Register Locally via `.agents/skills.json` (Recommended, Zero Duplication)
Points workspace skill discovery directly at the git-tracked `skills/` folder (one-level scan):

- **Activate**:
  ```powershell
  New-Item -ItemType Directory -Force '.agents' | Out-Null
  $cfgPath = '.agents/skills.json'
  if (Test-Path $cfgPath) {
    $cfg = Get-Content -Raw $cfgPath | ConvertFrom-Json
    $entries = @($cfg.entries | Where-Object { $null -ne $_ })
    if (-not ($entries | Where-Object { $_.path -eq 'skills' })) {
      $entries += [PSCustomObject]@{ path = 'skills' }
      $cfg | Add-Member -Force -NotePropertyName entries -NotePropertyValue $entries
      $cfg | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 $cfgPath
    }
  } else {
    '{"entries":[{"path":"skills"}]}' | Set-Content -Encoding UTF8 $cfgPath
  }
  ```
- **Deactivate (Rollback)**:
  ```powershell
  $cfgPath = '.agents/skills.json'
  if (Test-Path $cfgPath) {
    $cfg = Get-Content -Raw $cfgPath | ConvertFrom-Json
    $remaining = @($cfg.entries | Where-Object { $null -ne $_ -and $_.path -ne 'skills' })
    if ($remaining.Count -eq 0 -and -not $cfg.inherits) {
      Remove-Item -Force $cfgPath
    } else {
      $cfg | Add-Member -Force -NotePropertyName entries -NotePropertyValue $remaining
      $cfg | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 $cfgPath
    }
  }
  ```

#### Option B: Copy Locally into `.agents/skills/crafted-website-ux-ui/` (Workspace-Local, Gitignored)
Installs an isolated copy inside this repository's local `.agents/skills/` folder:

- **Activate**:
  ```powershell
  New-Item -ItemType Directory -Force '.agents/skills' | Out-Null
  Copy-Item -Recurse -Force 'skills/crafted-website-ux-ui' '.agents/skills/crafted-website-ux-ui'
  ```
- **Deactivate (Rollback)**:
  ```powershell
  Remove-Item -Recurse -Force '.agents/skills/crafted-website-ux-ui'
  ```

#### Option C: Install Globally in `~/.gemini/config/skills/` (Available Across All Projects)
Makes `crafted-website-ux-ui` discoverable across every project on your Windows machine:

- **Activate**:
  ```powershell
  $globalSkills = Join-Path $HOME '.gemini\config\skills'
  New-Item -ItemType Directory -Force $globalSkills | Out-Null
  Copy-Item -Recurse -Force 'skills/crafted-website-ux-ui' (Join-Path $globalSkills 'crafted-website-ux-ui')
  ```
- **Deactivate (Rollback)**:
  ```powershell
  Remove-Item -Recurse -Force (Join-Path $HOME '.gemini\config\skills\crafted-website-ux-ui')
  ```

#### Verify Activation (Read-Only)
```powershell
@(
  'skills/crafted-website-ux-ui/SKILL.md',
  'skills/crafted-website-ux-ui/references/anti-slop-audit-checklist.md',
  '.agents/skills.json',
  '.agents/skills/crafted-website-ux-ui/SKILL.md',
  (Join-Path $HOME '.gemini\config\skills\crafted-website-ux-ui\SKILL.md')
) | ForEach-Object { [PSCustomObject]@{ Path = $_; Exists = (Test-Path $_) } } | Format-Table -AutoSize
```

---

## 8. Cross-References

- [`skills/crafted-website-ux-ui/SKILL.md`](../skills/crafted-website-ux-ui/SKILL.md) (Portable, project-agnostic website UX, UI, and non-AI-slop skill)
- [`skills/crafted-website-ux-ui/references/anti-slop-audit-checklist.md`](../skills/crafted-website-ux-ui/references/anti-slop-audit-checklist.md) (Tell / Why / Fix tables, surface template, effect dose caps, and pre-delivery audit gate)
- [`docs/DATA_GUIDE.md`](./DATA_GUIDE.md) (Section 5: Indonesian summary and link to this curation report)
- [`docs/CONTRACT.md`](./CONTRACT.md) (Module ownership, global rules, and UI/logic contract)
- [`docs/DESIGN.md`](./DESIGN.md) (Visual tokens, Antislop DURING dials, R-31 table, 16-game FPS, and Tier 04 3D specs)
- [`assets/parts/README.md`](../assets/parts/README.md) (Offline local component photo drop-in rules)
