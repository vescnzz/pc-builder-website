# aPart City v3.3 - Agent Handoff & Shipped Summary

- **Last Updated:** 2026-12-12
- **Current Version:** **aPart City v3.3** (All 6 implementation steps completed on disk)
- **Workspace Folder:** `C:\Users\7dabd\Desktop\Projects antiGravity\aPart Craft Project\Website PC Builder`
- **Authoritative Spec:** `docs/DESIGN.md` (see **Section 11** for v3.3) and `docs/CONTRACT.md`
- **Public Handoff Copy:** `docs/HANDOFF.md` (kept in sync with `.agents/HANDOFF.md`)
- **GitHub Repository:** `https://github.com/vescnzz/pc-builder-website` (branch `main`, GitHub Pages `https://vescnzz.github.io/pc-builder-website/`)

---

## 1. What Shipped in v3.3

1. **Expanded 341-Item Catalog + 8 Workstation Editing GPUs (`data/components.json`, `js/logic/fps.js`, `js/ui/partArt.js`, `js/ui/presets.js`):**
   - Added 8 professional workstation GPUs (`specs.workstation: true`, `'Workstation'` quick-filter chip in the GPU drawer, bespoke blower + copper chamfer SVG shroud, and FPS scores): Leadtek Quadro T1000 8GB, PNY Quadro RTX 4000 8GB, Leadtek Quadro RTX A2000 12GB, PNY Quadro RTX A4000 16GB, Leadtek NVIDIA RTX 2000 Ada 16GB, Leadtek NVIDIA RTX 4000 Ada 20GB (featured in `editing-high`), PNY NVIDIA RTX 4500 Ada 24GB, and AMD Radeon PRO W7800 32GB.
   - Added new enthusiast CPUs (`Ryzen 9 9900X3D`, `Ryzen 9 9950X3D`), DDR5 32GB-96GB kits, NVMe Gen4 SSDs (`WD Black SN850X 1TB`, `Kingston KC3000 2TB`, `Samsung 990 Pro 2TB`), and 22 Monitors (`303 -> 341` total items).

2. **Indonesian Online Marketplace Price Calibration (`data/components.json`, `js/ui/stubData.js`):**
   - Recalibrated `cpu`, `gpu`, `ram`, and `storage` `price_idr` values to Official Store / Box Resmi Indonesian online marketplace street averages (reflecting 2025-2026 NAND SSD and DDR4/DDR5 RAM price surges and current GPU pricing).
   - Preserved `case`, `cooler`, `psu`, and `motherboard` prices untouched per owner instruction.

3. **Dedicated Top-Level `Monitor` Setup Tab (`js/ui/monitorView.js`, `js/ui/header.js`, `js/main.js`, `js/share/*`):**
   - Added 3-window primary navigation in `#app-header`: **`PC Builder | Monitor | FPS Calculator`**.
   - 22 curated monitors across Gaming High-Hz (`180Hz-380Hz`), WOLED / QD-OLED (`240Hz-360Hz`), and 4K IPS Black / ProArt Creator & USB-C Work displays.
   - Selected monitor joins total setup price, `#build=...;mon:<id>` share links, `localStorage` saved setups, Saved Builds & Store Links shopping list, unsaved-change protection, and automatic FPS Calculator resolution syncing (`1080p` / `1440p` / `4k`).

4. **Main Page & Workbench `/antislop-ui` Restraint (`css/components.css`, `js/ui/i18n.js`, `js/ui/welcomeView.js`, `index.html`):**
   - Replaced `"Tokopedia-based"` / `"Tokopedia reference"` wording with general **Indonesian online marketplace pricing** wording while keeping 1-click Tokopedia, Shopee, and Blibli store buttons.
   - Removed decorative `radial-gradient` glow washes from `.welcome-stage-card` and `.onboard-popup-sheet`.
   - Reserved Cyan accent strictly for primary CTAs and active/selected/focused states (neutralized passive tags, version badge, slide counter, and hardware labels).
   - Eliminated all `dashed` CSS borders and `stroke-dasharray` SVG lines across the entire UI in favor of clean solid borders and streamlines.
   - Trimmed verbose copy and removed `(...)` parenthetical explanations across ID & EN strings.
   - Bumped asset query strings in `index.html` to `?v=3.3` and added Suite 9 to `tests/test.html` (plus updated `tests/logic.test.mjs` and `tests/share.test.mjs`).

---

## 2. Mandatory Project Constraints (`antislop` Mode: `DURING`)

- Vanilla HTML5, CSS3, ES Modules only (zero frameworks, bundlers, external CDNs, WebGL, or live scraping).
- Zero `U+2014` em dashes and zero decorative emoji anywhere in UI copy, docs, comments, or tests.
- Zero raw hex colors outside `css/theme.css`; zero `innerHTML`; zero `dashed` borders.
- WCAG 2.1 AA contrast across Dark & Light x 4 accents; mobile `375x812` zero horizontal overflow; all tap targets `>= 44x44px`; `prefers-reduced-motion: reduce` honored.

---

## 3. Local Verification & Git Commands (Windows PowerShell)

Run from `C:\Users\7dabd\Desktop\Projects antiGravity\aPart Craft Project\Website PC Builder`:

```powershell
cd "C:\Users\7dabd\Desktop\Projects antiGravity\aPart Craft Project\Website PC Builder"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:8000/")
$listener.Start()
Write-Host "aPart City v3.3 server running at http://localhost:8000/"
$mime = @{ ".html"="text/html; charset=utf-8"; ".css"="text/css; charset=utf-8"; ".js"="application/javascript; charset=utf-8"; ".mjs"="application/javascript; charset=utf-8"; ".json"="application/json; charset=utf-8"; ".svg"="image/svg+xml"; ".png"="image/png"; ".webp"="image/webp"; ".jpg"="image/jpeg"; ".jpeg"="image/jpeg" }
$root = (Get-Location).Path
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrEmpty($rel)) { $rel = "index.html" }
    $file = Join-Path $root $rel
    $ctx.Response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate")
    $ctx.Response.Headers.Add("Pragma", "no-cache")
    if ((Test-Path $file -PathType Leaf) -and ([System.IO.Path]::GetFullPath($file).StartsWith($root))) {
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $ctx.Response.StatusCode = 404 }
    $ctx.Response.Close()
  }
} finally { $listener.Stop() }
```

- **Production App:** `http://localhost:8000/`
- **Browser Test Suite (Suites 1-9):** `http://localhost:8000/tests/test.html`
