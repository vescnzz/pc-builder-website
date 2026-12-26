# Live Market Pricing Sync Guide (aPart City v5.2)

aPart City keeps hardware specifications immutable inside `data/parts-core.json` and `data/monitors.json`, while volatile Indonesian street prices (RAM, NVMe SSD, GPU) and the USD/IDR exchange rate live in a lightweight static overlay file: `data/prices-live.json`.

This architecture requires zero backend servers, zero databases, zero monthly hosting fees, and keeps full offline resilience on Cloudflare Pages.

## 1. Three-Layer Price Precedence

When the app loads in the browser, `js/data/pricingOverlay.js` merges prices non-destructively in this exact order:

1. **User Custom Store Price (`localStorage`)**: Highest priority. Any user can open **Detail** on a part or monitor and enter the exact Tokopedia, Shopee, Blibli, or local store price they just saw (`Harga Toko Kamu` / `Your Store Price`). Clicking **Reset** restores the catalog/live price immediately.
2. **Static Live Overlay (`data/prices-live.json`)**: Overrides volatile `price_idr` entries and stores the fallback `usd_idr_rate` synced from your spreadsheet or automated daily GitHub Action.
3. **Base Hardware Catalog (`data/parts-core.json`, `data/monitors.json`)**: Default baseline specs and fallback prices when no overlay or custom price exists.

In addition, when a user visits online, `refreshLiveUsdIdrRate()` checks `open.er-api.com` once every 24 hours (cached in `localStorage`) so USD display mode stays accurate automatically, with silent fallback to `data/prices-live.json` if offline.

## 2. Setting Up Your Free Google Sheet

Create a Google Sheet with these exact header columns in Row 1:

| id | price_idr | trend | note |
|---|---|---|---|
| `ram-gskill-flare-x5-32gb-ddr5-6000` | `7950000` | `up` | `DDR5 32GB retail Dec 2026` |
| `sto-wd-sn580-1tb` | `2450000` | `up` | `NVMe 1TB retail surge` |
| `gpu-msi-rtx-5070-ventus-2x-12gb` | `16500000` | `up` | `Official Store ID` |
| `gpu-asus-dual-rtx-4060-8gb` | `5450000` | `stable` | `Street avg` |

Column rules:
- `id`: Exact component slug from `data/parts-core.json` or `data/monitors.json`. Unknown IDs are skipped safely.
- `price_idr`: Positive integer in Rupiah (formatting such as `Rp 7.950.000` or `7,950,000` is cleaned automatically).
- `trend`: Optional (`up`, `down`, or `stable`). Defaults to `stable`.
- `note`: Optional short note (max 120 characters).

## 3. Publishing the Sheet as CSV

1. In Google Sheets, click **File -> Share -> Publish to web**.
2. Choose the specific price sheet tab and select **Comma-separated values (.csv)**.
3. Click **Publish** and copy the generated `https://docs.google.com/spreadsheets/d/.../pub?output=csv` URL.

## 4. Automating Daily Updates via GitHub Actions

1. Open your GitHub repository **Settings -> Secrets and variables -> Actions**.
2. Click **New repository secret**:
   - Name: `PRICE_SHEET_CSV_URL`
   - Value: your published Google Sheet CSV URL.
3. `.github/workflows/sync-prices.yml` runs automatically every day at `09:00 WIB` (`02:00 UTC`), or anytime via the **Actions -> Sync Live Prices Overlay -> Run workflow** button.
4. The workflow updates `data/prices-live.json`, runs `node scripts/verify-repo.mjs` to ensure zero broken IDs or schema errors, and commits the updated JSON so Cloudflare Pages redeploys automatically within seconds.

## 5. Running Manually Locally

```bash
# Merge your Google Sheet CSV rows into data/prices-live.json + refresh USD/IDR rate:
node scripts/sync-prices-sheet.mjs --merge "https://docs.google.com/spreadsheets/d/.../pub?output=csv"

# Replace all overlay entries strictly with your Google Sheet rows:
node scripts/sync-prices-sheet.mjs "https://docs.google.com/spreadsheets/d/.../pub?output=csv"

# Refresh only the USD/IDR fallback rate without touching part prices:
node scripts/sync-prices-sheet.mjs --fx-only
```
