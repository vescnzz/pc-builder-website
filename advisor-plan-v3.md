# aPart City: Advisor Plan "Make It Feel Alive"

> [!NOTE]
> **Current state I found:** Another agent already started a v3.0 ("aPart City") on top of PartCraft v2.1. It is **not committed yet** (24 changed files + `activeBuildBar.js`, `partArt.js`, `assets/parts/`, `mockup/`, `docs/DESIGN.md`). I plan to build on top of that work instead of throwing it away.

---

## Why it reads as "AI slop" right now

| Symptom | Why people feel it |
|---|---|
| Near-black page + glowing blue accent + thin-border cards everywhere | It looks like the default dashboard every AI generator makes |
| ALL CAPS kickers and subtitles on every block ("APART CITY WORKBENCH \| CURATED HARDWARE CATALOG", "TIER 01 CORE ENGINE") | Lots of words, nobody reads them, feels robotic |
| Parts shown as text rows | No pictures means nothing to look at and nothing to love |
| Every section has the same weight | No focal point, so the eye does not know where to go |
| Long disclaimer footer | Feels like a legal notice, not a friendly tool |

**The fix is mostly not the color.** It is pictures, fewer words, one hero moment, and small moments of feedback.

---

## Reference sites worth opening (what to borrow)

| Site | Borrow this |
|---|---|
| NZXT BLD (nzxt.com) | Big product pictures, one simple choice at a time, price always visible |
| Fractal Design and Lian Li product pages | Large case renders with airflow arrows: exactly what item 1 needs |
| Framework Marketplace (frame.work) | Friendly short copy, illustrated parts, calm layout |
| Apple product configurator | Big product, option chips, almost no text |
| Nothing (nothing.tech) | Bold type and simple dot-grid decoration with restrained color: good for item 7 |
| PCPartPicker | Clear compatibility badges (green, amber, red) |

These come from what I already know. I have not browsed them in this session.

---

## Recommendations per request

### 1. Case gets its own Final Tier with a real 3D model and airflow
- New full-width **TIER 04: Your Case** at the bottom. PSU and Cooler stay in Tier 3.
- **A different 3D shape for every case**, built from real data instead of one generic box:
  - `@data` adds real specs to all 26 cases from manufacturer spec sheets: height/width/depth in mm, front panel (`mesh` / `glass` / `solid`), fan slots (front/top/rear), style (`mid-tower` / `cube` / `mini`).
  - The 3D model scales to those dimensions, so a Q300L looks small and a Lian Li O11 looks wide.
- **Airflow score** from a new pure logic module (`js/logic/airflow.js`), based on front panel type, fan slots, volume, and how tight the GPU and cooler fit.
  - Shown as moving arrows inside the model: green for good, amber for restricted, red for choked.
  - One word label only: **Great**, **Okay**, or **Tight**.
- Honest limit: CSS 3D is stylized, not photo-real. If you want real photos, you can drop them into `assets/parts/` (the folder already exists).

### 2. Build name strip under the website name
- A separate thin window right under the header: **large build name**, a small status dot (**Saved** / **Edited**), and a pencil to rename.
- The website name stays in the header. The build name never mixes into it.
- When nothing is loaded it shows **"Untitled build"** softly.
- The previous agent's `activeBuildBar.js` already does part of this, so I will polish it rather than rebuild.

### 3. Make it alive (the main change)
- **Pictures first:** every part slot and picker row shows part artwork at a visible size (the new `partArt.js` already draws SVG art per category; make it the hero of each card).
- **Cut about 60% of the words:** remove kickers and tier subtitles, swap labels for short human phrases like "Pick a processor" instead of "TIER 01 CORE ENGINE".
- **One hero moment at the top:** the PC model fills in as you add parts (GPU appears when you pick a GPU, and so on).
- **Small feedback moments:** a part "snaps in" when chosen, the PSU meter fills, the total price counts up. Short and gentle, and off when the user prefers reduced motion.
- **Break the card grid:** not every block needs a border; vary sizes so the eye has a path.

### 4. Colors back to the old version
- Restore the v2.1 palette in `css/theme.css` (dark `#0D1016` / `#151A23`, light `#F4F6F9`, and the 4 accents Cyan, Crimson, Emerald, Amber). Remove Warm Obsidian.

> [!WARNING]
> **Conflict to decide:** the old v2.1 palette **is** the black and blue theme you described as AI slop in point 3. My advice: restore it as you asked, and let pictures, fewer words, and layout fix the slop feeling. Or restore it with a bolder default accent. See the question below.

### 5. Gentle footer
Replace the disclaimer with one line:
- ID: **"Harga dan FPS hanya perkiraan. Selamat merakit!"**
- EN: **"Prices and FPS are estimates. Happy building!"**

### 6. Important buttons stand out
- **PC Builder / FPS Calculator** become one large pill switch with icons; the active one is filled with the accent color.
- **Settings** gets a clear gear button with a label, and **Save build** becomes the single filled primary button per view.
- Every button is at least 44px tall, with a clear hover and press state.

### 7. Simple decoration (top, left, right)
- **Top:** a faint dot grid behind the header and one thin circuit trace line under it.
- **Left and right:** quiet blueprint rulers with millimeter ticks, low opacity, hidden on screens smaller than 1280px.
- No floating blobs and no endless animations.

---

## How I suggest we work

```mermaid
flowchart LR
  A["Visual mockup (1 HTML page)"] --> B["You approve or adjust"]
  B --> C["Implement items 1-7"]
  C --> D["Verify: tests, contrast, mobile"]
  D --> E["Commit and push to GitHub"]
```

| Item | Effort |
|---|---|
| 4, 5 (colors, footer) | Small |
| 2, 6, 7 (name strip, buttons, decoration) | Medium |
| 3 (alive redesign) | Large |
| 1 (per-case 3D + airflow + new case data) | Large |
