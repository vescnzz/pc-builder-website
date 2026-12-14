# Cloudflare Pages & Edge Short Links Guide (aPart City v5.0)

aPart City stays 100% static and works out of the box on GitHub Pages or any local web server using `#build=...` share links. When hosted on **Cloudflare Pages** (`$0` free tier), the included `functions/` directory automatically upgrades sharing to:

- Clean short URLs: `https://apartcity.com/b/<id>` (or `https://<project>.pages.dev/b/<id>`)
- Dynamic OpenGraph & Twitter preview cards (`1200x630` SVG at `/api/og/<id>`) for WhatsApp, Discord, Telegram, and X
- Instant `0ms` client hydration via embedded JSON payload (no extra fetch needed on `/b/:id`)
- Clean SPA History API paths (`/builder`, `/monitors`, `/fps`, `/compare`) with zero 404s on refresh
- Automatic offline & GitHub Pages fallback back to `#build=...` with zero 404 console errors

---

## 1. Architecture Overview (Zero Supabase)

| File | Route | Responsibility |
|---|---|---|
| `functions/api/share.js` | `POST /api/share`, `GET /api/share?id=:id` | Validates canonical build payload via `js/share/buildCodec.js` + live catalog, hashes deterministic 8-char ID, stores `{ id, encoded, name, createdAt }` in Cloudflare KV (`APART_BUILDS`) for 365 days. |
| `functions/b/[id].js` | `GET /b/:id` | Looks up `build:<id>` in KV, runs pure `js/logic/*` engines (`compatibility.js`, `power.js`, `fps.js`, `airflow.js`) at the edge, injects dynamic `<meta property="og:*">` tags + `<script id="apart-shared-build">` into `index.html`. |
| `functions/api/og/[id].js` | `GET /api/og/:id` | Renders a crisp `1200x630` dark-editorial SVG preview card (build title, total IDR, CPU/GPU/RAM/Monitor, 1440p High FPS, power, compatibility badge) with immutable edge caching. |
| `functions/[[path]].js` | `/`, `/builder`, `/monitors`, `/fps`, `/compare` | Serves `index.html` with `<meta name="apart-routing" content="history">` (and `<meta name="apart-edge-share" content="enabled">` once `APART_BUILDS` KV is bound), passing static files straight through. |

---

## 2. One-Time Cloudflare Pages Setup ($0 Free Tier)

1. Sign in to the **Cloudflare Dashboard** and open **Workers & Pages -> Create -> Pages -> Connect to Git**.
2. Select repository `vescnzz/pc-builder-website` (branch `main`).
3. Build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `.`
4. Create a free KV namespace:
   - Go to **Storage & Databases -> KV -> Create a namespace** named `APART_BUILDS`.
5. Bind KV to your Pages project:
   - Open your Pages project -> **Settings -> Functions -> KV namespace bindings -> Add binding**.
   - **Variable name:** `APART_BUILDS`
   - **KV namespace:** `APART_BUILDS`
   - Save and trigger a fresh deployment.
6. *(Optional)* Attach a custom domain such as `apartcity.com` under **Custom domains** so your entire app and short links live on one domain.

---

## 3. Local Edge Testing with Wrangler

```bash
npx wrangler pages dev . --kv APART_BUILDS
```

Then test:
- `http://localhost:8788/builder` -> Copy Link creates a short `http://localhost:8788/b/<id>` URL
- Open `http://localhost:8788/b/<id>` -> hydrates immediately into PC Builder with matching parts and name
- Open `http://localhost:8788/api/og/<id>` -> displays the `1200x630` OpenGraph SVG preview card

---

## 4. Graceful Fallback Guarantee

- **On GitHub Pages or static localhost:** `<meta name="apart-edge-share" content="enabled">` is not present, so the client never sends a request to `/api/share` (zero 404 console noise) and copies `#build=...` immediately.
- **On Cloudflare Pages when offline or KV is unbound:** `requestShortShareUrl()` times out cleanly or skips, falling back silently to `#build=...` so Copy Link always succeeds.
