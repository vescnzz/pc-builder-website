# Local Component Photo Drop-In Slot (`assets/parts/`)

`aPart City` renders bespoke, spec-driven offline SVG hardware art immediately for every component across Build Slots, the Catalog Picker Drawer, and Saved Build Showcase cards. This folder provides an optional, strictly local photo drop-in layer that upgrades any component visual without breaking offline operation or causing layout shifts.

## File Naming Convention

Place local raster images in this folder using the exact component `id` from `data/parts-core.json` or `data/monitors.json`:

```text
assets/parts/<component.id>.webp
```

Supported file extensions:
- `.webp` (recommended canonical format for smallest size and crisp scaling)
- `.png`
- `.jpg`
- `.jpeg`

Examples:
- `assets/parts/gpu-gigabyte-rtx-4070-super-windforce-oc.webp`
- `assets/parts/case-fractal-design-north.webp`
- `assets/parts/cpu-amd-ryzen-5-5600.png`

Recommended aspect ratio is `3:2` (for example `192x128` or `384x256` at 2x DPI) with transparent or clean studio framing (`object-fit: contain`).

## Manifest Registration (`assets/parts/manifest.json`)

To prevent browser console `404` floods when this folder is empty or only partially populated, `js/main.js` loads `./assets/parts/manifest.json` once at boot and registers it via `setPartPhotoManifest()`.

Register dropped-in photos as a JSON object mapping `<component.id>` to its relative local path:

```json
{
  "gpu-gigabyte-rtx-4070-super-windforce-oc": "assets/parts/gpu-gigabyte-rtx-4070-super-windforce-oc.webp",
  "case-fractal-design-north": "assets/parts/case-fractal-design-north.webp"
}
```

Alternatively, a component record in `data/parts-core.json` or `data/monitors.json` may specify `"image": "assets/parts/<component.id>.webp"`. When both are present, a valid `component.image` path takes precedence over `manifest.json`.

As of `v4.3`, 15 flagship 3:2 studio `.webp` photos (`480x320`, `5.9-12.9 KB` each, `135.9 KB` total) are pre-installed and registered in `assets/parts/manifest.json`, verified automatically by `scripts/verify-repo.mjs` for zero 404s and strict `<= 45 KB` file budgets.

## Offline and Path Safety Rules

`js/ui/partArt.js` strictly validates every candidate image path before creating an `<img>` element:
- Allowed: safe relative local paths starting with `assets/parts/` (or `./assets/parts/`) ending in `.webp`, `.png`, `.jpg`, or `.jpeg`.
- Rejected: external `http://` or `https://` URLs, protocol-relative `//` URLs, `data:` or `javascript:` URIs, parent directory traversal (`..`), backslashes, query/hash parameters, and unsupported file extensions.

## Zero-CLS Framing and Seamless SVG Fallback

1. Every `.part-visual` container reserves exact `3:2` dimensions before first paint (`96x64` in Tier 01 Core Engine and Saved Build Showcase, `72x48` in Tier 02 Platform Rack, Tier 03 Foundation, and Catalog Drawer rows, `60x40` in compact density).
2. The bespoke native SVG renders immediately at `z-index: 1`.
3. When a registered local photo is present, an `<img class="part-visual-photo">` renders at `z-index: 2` with explicit `width`, `height`, `alt`, `loading="lazy"`, and `decoding="async"`.
4. On successful load (`img.naturalWidth > 0`), `.part-visual-photo--ready` fades the photo in smoothly and hides the underlying SVG from assistive technology (`aria-hidden="true"`).
5. On missing, corrupt, or unsupported files (`error` event), `img.remove()` executes immediately so zero broken-image icons appear and the bespoke SVG hardware art remains visible with zero layout shift.
