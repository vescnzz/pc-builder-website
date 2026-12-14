# aPart City (PC Builder, Monitor Setup & FPS Calculator v5.0)

[![CI Quality Gates](https://github.com/vescnzz/pc-builder-website/actions/workflows/ci.yml/badge.svg)](https://github.com/vescnzz/pc-builder-website/actions/workflows/ci.yml) [![Deploy Static Site](https://github.com/vescnzz/pc-builder-website/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/vescnzz/pc-builder-website/actions/workflows/deploy-pages.yml)

Aplikasi web **aPart City** (dukungan bahasa **ID / EN** penuh termasuk pesan 13 aturan kompatibilitas) untuk membantu pengguna merakit PC dan memilih monitor secara statis dan offline, diawali **Halaman Sambutan + Intro 1,5 Detik `"Make it yourself"` + Slideshow SVG 4-Slide & Pop-Up Tab 3 Langkah Pertanyaan Cepat** dengan proteksi rakitan belum disimpan, dilanjutkan meja kerja **PC Builder** 4-Tier (**13 aturan kompatibilitas otomatis dwibahasa**, perkiraan konsumsi daya & PSU, skor nilai **Performa per Rupiah** di katalog CPU/GPU, **Smart PC Advisor Tools**, harga marketplace online Indonesia, **pictures-first Live Build Hero** dengan foto studio `.webp` flagship, **Tier 04 Embedded 3D Casing & Skor Airflow**), tab **Monitor Setup** (22 monitor dengan sinkronisasi resolusi), serta **Kalkulator Estimasi FPS 16 game**.

> **Catatan Data:** Seluruh **341 item** dipisah menjadi [`data/parts-core.json`](./data/parts-core.json) (319 komponen inti PC termasuk 8 GPU Workstation Quadro/RTX Ada/Radeon PRO dan 26 casing berspesifikasi fisik lengkap) dan [`data/monitors.json`](./data/monitors.json) (22 monitor, dimuat lazy on-demand via `js/data/catalogLoader.js`). Sebanyak **85 komponen populer & seluruh bagian preset** (73 komponen inti + 12 monitor) berstatus `data_status: "verified"` terhadap kisaran ritel Indonesia 2026 (`last_updated: "2026-12-14"`), dilengkapi **15 foto studio lokal `.webp`** (`5.9-12.9 KB` per foto, terdaftar di [`assets/parts/manifest.json`](./assets/parts/manifest.json)), sementara komponen lainnya berstatus `sample` dengan ilustrasi SVG spesifikasi offline. Tombol pencarian live ke Tokopedia, Shopee, dan Blibli tersedia otomatis. Lihat [docs/DATA_GUIDE.md](./docs/DATA_GUIDE.md), [assets/parts/README.md](./assets/parts/README.md), [docs/ROADMAP.md](./docs/ROADMAP.md), dan [docs/SKILLS_CURATION.md](./docs/SKILLS_CURATION.md).

---

## Fitur Utama (v5.0)

- **Cloudflare Social Edge Short Links & Kartu Preview OG (`functions/`, `js/share/edgePreview.js`, `js/share/edgeClient.js`, `wrangler.toml`):**
  - **Tautan Pendek `/b/:id` Tanpa Supabase (`functions/api/share.js`, `functions/b/[id].js`):** Saat dihosting di Cloudflare Pages (`$0` free tier) dengan KV `APART_BUILDS`, tombol **Salin Link** membuat tautan pendek deterministik (`/b/<id>`) yang terhidrasi otomatis dalam `0ms` saat dibuka.
  - **Kartu OpenGraph Dinamis `1200x630` (`functions/api/og/[id].js`):** Merender kartu preview SVG gelap editorial langsung di edge (nama rakitan, total IDR, CPU/GPU/RAM/Monitor, rata-rata FPS 1440p, daya PSU, status kompatibilitas) untuk WhatsApp, Discord, Telegram, dan X.
  - **Fallback Statis & Offline 100% Otomatis:** Di GitHub Pages, server statis lokal, atau saat offline, aplikasi langsung menggunakan `#build=...` tanpa satupun request `404`. Lihat panduan lengkap di [docs/CLOUDFLARE_EDGE.md](./docs/CLOUDFLARE_EDGE.md).

- **Katalog Terverifikasi 2026 & Foto Studio `.webp` Lokal (`data/parts-core.json`, `data/monitors.json`, `assets/parts/`):**
  - **85 komponen terverifikasi** (`73` komponen inti PC mencakup seluruh 13 preset + flagship GPU/casing dan `12` monitor dari 1080p hingga 4K QD-OLED) menggunakan kisaran harga ritel Indonesia 2026 yang diperbarui dan tanggal `last_updated` yang ditampilkan secara tenang di laci katalog, tab monitor, dan footer ringkasan.
  - **15 foto studio lokal `.webp` (`480x320`, 3:2, `<= 13 KB` per berkas, total `135.9 KB`)** untuk GPU flagship (`RX 6600`, `RTX 4060`, `RTX 4070 Super`, `RX 7800 XT`, `RTX 4080 Super`, `RTX 5080`, `RTX 5090`), casing ikonik (`Fractal North`, `Fractal Terra`, `Lian Li Lancool 216`, `NZXT H5 Flow`, `NR200P`), dan monitor unggulan (`Xiaomi G24i`, `MSI MAG 274QRF QD E2`, `ASUS ROG Swift PG32UCDM`) dengan zero-CLS & fallback SVG otomatis.
  - **Pesan Kompatibilitas Dwibahasa (`id` / `en`):** Seluruh 13 aturan `checkCompatibility()` dan `filterCompatibleOptions()` kini menyesuaikan bahasa antarmuka aktif.

- **Smart PC Advisor Tools Offline 0ms (`js/logic/autoBuilder.js`, `js/logic/upgradeAdvisor.js`, `js/logic/compare.js`):**
  - **Budget Auto-Builder (`js/ui/autoBuilderModal.js`):** Pilih chip budget cepat (`8 Jt` - `40 Jt`) atau nominal Rupiah kustom, tujuan (*Gaming*, *Editing*, *Kerja*), opsi *Sertakan Monitor* dan *Casing Ringkas SFF/Mini*, langsung merakit konfigurasi 100% kompatibel dengan alasan pemilihan setiap komponen serta estimasi FPS/daya/airflow. Dilindungi Safeguard 1 saat menerapkan ke PC Builder.
  - **Upgrade Advisor (`js/ui/upgradeAdvisorView.js`):** Menganalisis rakitan aktif atau tersimpan sesuai budget upgrade & resolusi target, mensimulasikan upgrade tunggal (GPU, CPU, RAM, NVMe) maupun **paket otomatis GPU + PSU** saat Aturan 9 membutuhkan daya lebih besar, menampilkan bar selisih FPS sebelum/sesudah, dan 1-klik **Terapkan Upgrade** dengan tombol **Urungkan (Undo)** di notifikasi toast.
  - **Side-by-Side Build Compare (`js/ui/compareView.js`):** Bandingkan rakitan aktif, build tersimpan, atau preset manapun secara berdampingan (harga, rata-rata FPS 16 game, konsumsi daya, skor aliran udara, kompatibilitas, dan diff per slot) dengan tata letak responsif 2 kolom desktop / kartu bertumpuk di mobile `375x812`.
  - Seluruh 3 tampilan Advisor dimuat secara lazy via dynamic `import()` (`js/ui/lazyLoader.js`) di `#advisor-root`.

- **Compatibility Engine v2 (13 Aturan) & Skor Nilai Performa per Rupiah (`js/logic/compatibility.js`, `js/logic/value.js`):**
  - Menambahkan 3 aturan kecocokan fisik & platform nyata: **Aturan 11 (`psu-case-form-factor`)** mencegah PSU ATX masuk casing SFX-only (seperti Fractal Terra, Lian Li A4-H2O, NZXT H1 V2), **Aturan 12 (`cooler-case-radiator`)** mengecek ukuran radiator AIO (`240` / `280` / `360 mm`) terhadap dukungan top/front casing, dan **Aturan 13 (`cpu-ram-memory-type`)** mengecek tipe memori CPU vs RAM bahkan sebelum motherboard dipilih.
  - Modul murni `js/logic/value.js` menghitung rasio **Performa per Rupiah** langsung dari skor benchmark `js/logic/fps.js` tanpa duplikasi rumus, menampilkan opsi urut **Nilai Terbaik / Best Value** dan lencana ringkas **Paling Worth It / Best Value** di drawer katalog CPU & GPU (otomatis tersembunyi saat harga dimatikan).

- **Arsitektur Modular, Data Split & Dynamic `import()` Lazy Loading (v3.4):**
  - **7 Stylesheet Modular:** `css/controls.css`, `css/builder.css`, `css/pc3d.css`, `css/overlays.css`, `css/fps.css`, `css/welcome.css`, dan `css/monitors.css` (seluruh warna tetap terpusat di `css/theme.css`).
  - **State, Router & Actions Terpisah:** `js/main.js` ramping (~118 baris bootstrap) dengan `js/state/store.js`, `js/state/router.js` (`#build=...` + dukungan path bersih `/builder`, `/monitors`, `/fps` yang kompatibel penuh dengan GitHub Pages & Cloudflare Pages), `js/state/actions.js`, `js/ui/renderController.js`, dan `js/data/catalogLoader.js`.
  - **Lazy Loading On-Demand (`js/ui/lazyLoader.js`):** Modul sekunder berat (`pcModel3d.js`, `model3dOverlay.js`, `monitorView.js`, `fpsView.js`, `buildShowcase.js`) dan `data/monitors.json` dimuat lewat dynamic `import()` dan `IntersectionObserver` saat dibutuhkan dengan skeleton aksesibel yang tenang.

- **Halaman Sambutan, Intro `"Make it yourself"` & Pop-Up Tab 3 Langkah Pertanyaan Cepat (`js/ui/welcomeView.js`, `js/ui/onboarding.js`, `js/ui/presets.js`):**
  - Kunjungan pertama menampilkan kartu panggung terhubung tema `css/theme.css` (Dark/Light x 4 aksen) dengan animasi masuk bertahap, intro 1,5 detik **`"Make it yourself"`**, lalu loop 4 slide SVG animasi (*Rakit PC sendiri*, *Semua komponen dicek cocok*, *Lihat estimasi FPS duluan*, *Referensi harga marketplace*) dengan 4 titik indikator progres (`>= 44x44px`, tanpa tombol panah/jeda sesuai override pemilik `R-37`; `prefers-reduced-motion: reduce` dihormati).
  - Mengklik **"Mulai Rakit PC-mu"** (atau **"Ulangi Pertanyaan Awal"** di Pengaturan / **"Ubah tujuan / preset"** di Hero PC Builder) membuka **Pop-Up Tab berlatar buram** (`#onboarding-root`, `backdrop-filter: blur(10px)`) dengan transisi whoosh per langkah: (1) Pengalaman (*Pemula* / *Menengah* / *Mahir*), (2) Tujuan Utama (*Gaming*, *Editing & Kreator*, *Kerja & Harian*), dan (3) **9 Preset Rakitan 100% Kompatibel** (`Budget` / `Balanced` / `High-End` per tujuan, termasuk CPU ber-iGPU untuk *Kerja & Harian*).
  - **Safeguard 1 & 2:** Tombol **"Pertahankan rakitanku"** tampil saat sudah ada part terpilih; aksi yang akan menimpa rakitan belum disimpan (`hasUnsavedBuildChanges`) memunculkan dialog konfirmasi 3 pilihan (*Pertahankan Rakitanku* / *Simpan Dulu* / *Ganti Rakitan*). Baris **Mulai cepat** di Hero PC Builder otomatis menampilkan 3 preset sesuai tujuan aktif ditambah chip **Ubah tujuan / preset** untuk membuka kembali Langkah 3.
  - Pengunjung kembali dan tautan `#build=...` langsung membuka `PC Builder`; klik wordmark `aPart City` membuka kembali Halaman Sambutan kapan saja.

- **Monitor Setup Tab & Kalibrasi Katalog (`js/ui/monitorView.js`, `data/monitors.json`):**
  - Jendela utama kedua (**Monitor**) menghadirkan **22 monitor** terkurasi (Gaming High-Hz, QD-OLED / WOLED, 4K Creator & Work) lengkap dengan filter cepat (`Semua`, `Gaming High-Hz`, `OLED`, `Editing & Kerja`, `1080p`, `1440p`, `4K`), pratinjau total biaya setup (PC + Monitor), pencocokan rekomendasi layar terhadap GPU/tujuan aktif, serta sinkronisasi resolusi langsung ke **FPS Calculator**.
  - Menambahkan **8 GPU Workstation** (NVIDIA Quadro, RTX Ada, AMD Radeon PRO) dan CPU X3D terbaru dengan dukungan penuh di kalkulator FPS dan codec tautan `#build=...;mon:<id>`.

- **Palet v2.1 Dark (Default) & Light + 4 Aksen WCAG AA:**
  - Default **v2.1 Dark** (`#0D1016` canvas / `#151A23` surface / `#1C2330` elevated) + **Cyan**, serta opsi **Light** (`#F4F6F9` / `#FFFFFF` / `#EDF1F6`) dan **4 aksen WCAG 2.1 AA** (*Cyan*, *Crimson*, *Emerald*, *Amber*), kepadatan (`comfortable` / `compact`), bahasa `ID / EN`, tampilan harga (`IDR` / `USD` / `Tersembunyi`), toggle peringatan CPU tanpa iGPU, dan toggle deskripsi pemula.

- **Header Tipografis, Navigasi 3 Jendela, Bar Rakitan Aktif & Footer Ringkas:**
  - Wordmark tipografis `aPart City v5.0` dengan favicon monogram gelap `aP`, dot-grid halus, garis circuit trace `1px`, dan rel blueprint milimeter di layar `>= 1280px` (`aria-hidden="true"`).
  - Navigasi 3 jendela utama (**PC Builder** | **Monitor** | **FPS Calculator**) dalam satu pill switch, tombol **Build Tersimpan**, tombol **Pengaturan**, serta bar terpisah `#active-build-window` dengan inline pencil rename (`Enter` simpan, `Escape` batal) dan indikator status solid (*Tersimpan* / *Diubah*).
  - Aset cache-busted `?v=5.0` (`css/base.css`, `css/theme.css`, 8 modul CSS domain termasuk `css/advisor.css`, dan `js/main.js?v=5.0`).

- **Live Build Hero Pictures-First, 4-Tier Workbench & Tier 04 3D Casing + Airflow (`js/logic/airflow.js`, `js/ui/pcModel3d.js`):**
  - **Live Build Hero** memadukan cutaway PC live (interaktif pada `>= 480px`, pratinjau bersih pada mobile `< 480px` agar seluruh target sentuh tetap `>= 44x44px`), harga total, progres slot, status kompatibilitas, dan baris Mulai cepat sesuai tujuan.
  - Ilustrasi SVG hardware offline berbasis spesifikasi (`js/ui/partArt.js`) plus slot foto lokal zero-CLS `assets/parts/`.
  - **Tier 04** menyematkan model 3D pure-CSS `preserve-3d` berskala mm nyata untuk seluruh **26 casing** (8 arketipe) dengan rating aliran udara murni `estimateAirflow()` (**Bagus / Cukup / Sempit** | **Great / Okay / Tight**), panel samping berengsel, dan kontrol drag/keyboard.

- **FPS Calculator (16 Game Populer):**
  - Estimasi rata-rata FPS & `1% Low FPS` untuk **8 Esports** (*Valorant*, *Counter-Strike 2*, *Fortnite*, *Apex Legends*, *Rainbow Six Siege X*, *Dota 2*, *Overwatch 2*, *PUBG: Battlegrounds*) dan **8 AAA** (*GTA V Enhanced*, *Red Dead Redemption 2*, *Cyberpunk 2077*, *Black Myth: Wukong*, *Forza Horizon 5*, *Elden Ring*, *Monster Hunter Wilds*, *Alan Wake 2*) pada `1080p` / `1440p` / `4K` dan `Low` / `Medium` / `High` / `Ultra`.

- **Simpan, Salin & Bagikan Setup:**
  - Daftar belanja ramah WhatsApp/teks, penyimpanan `localStorage` (`pcbuilder_id_saved_builds_v1`, `pcbuilder_id_prefs_v1`, `pcbuilder_id_onboarding_v1`), ekspor/impor JSON (`apart-city-builds.json`), dan tautan berbagi `#build=...` (termasuk monitor).

---

## Tech Stack

- **HTML5, CSS3, dan JavaScript Vanilla (ES Modules):** tanpa framework, tanpa bundler, tanpa library eksternal, tanpa WebGL, tanpa font eksternal, tanpa CDN, tanpa `innerHTML`, dan tanpa warna hex mentah di luar `css/theme.css`.
- **Data statis terpisah** di [`data/parts-core.json`](./data/parts-core.json), [`data/monitors.json`](./data/monitors.json), dan [`assets/parts/manifest.json`](./assets/parts/manifest.json): tanpa backend, tanpa scraping, tanpa request API pihak ketiga.

---

## Cara Menjalankan Secara Lokal

Browser memblokir `fetch()` terhadap file JSON dan impor ES modules apabila file dibuka langsung lewat protokol `file://`. Jalankan aplikasi menggunakan static server lokal dari root folder proyek ini:

### Opsi 1: Python 3
```bash
python3 -m http.server 8000
```

### Opsi 2: Node.js
```bash
npx serve .
```

### Opsi 3: PowerShell (Windows tanpa Python/Node)
```powershell
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:8000/")
$listener.Start()
Write-Host "aPart City v3.4 server running at http://localhost:8000/ (Ctrl+C to stop)"
$mime = @{ ".html"="text/html; charset=utf-8"; ".css"="text/css; charset=utf-8"; ".js"="application/javascript; charset=utf-8"; ".mjs"="application/javascript; charset=utf-8"; ".json"="application/json; charset=utf-8"; ".svg"="image/svg+xml"; ".webp"="image/webp"; ".png"="image/png"; ".jpg"="image/jpeg"; ".jpeg"="image/jpeg" }
$root = (Get-Location).Path
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrEmpty($rel)) { $rel = "index.html" }
    $file = Join-Path $root $rel
    $ctx.Response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate")
    if ((Test-Path $file -PathType Leaf) -and ([System.IO.Path]::GetFullPath($file).StartsWith($root))) {
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
    }
    $ctx.Response.Close()
  }
} finally { $listener.Stop() }
```

Lalu buka di browser: `http://localhost:8000`

---

## Cara Menjalankan Pengujian

### Menggunakan Node.js (Unit Tests + Automated Quality Gate)
```bash
npm test
npm run verify
# atau jalankan keduanya sekaligus:
npm run ci
```

GitHub Actions menjalankan kedua gerbang otomatis ini pada setiap push dan pull request ke `main` ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)), dan secara otomatis merakit bundle statis dengan cache-busting `?v=<git-sha>` ke GitHub Pages saat seluruh pemeriksaan lulus ([`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)).

### Pengujian Lengkap di Browser (Suites 1-12)
Jalankan static server lokal seperti di atas, lalu buka:
`http://localhost:8000/tests/test.html`

Halaman tersebut menjalankan **Suites 1-12** langsung di browser:
- **Suites 1-5:** konstanta & estimasi daya, aturan kompatibilitas & filter, codec URL hash & `localStorage`, integrasi `data/parts-core.json` (319 item) + `data/monitors.json` (22 monitor), serta kalkulator estimasi FPS 16 game.
- **Suite 6:** `DEFAULT_PREFS` (`dark` + `cyan` default), 5 state `#active-build-window`, sanitasi path foto `assets/parts/`, dan validitas `assets/parts/manifest.json`.
- **Suite 7:** modul `js/logic/airflow.js`, spesifikasi fisik seluruh 26 casing di katalog, serta state *Untitled build* dan inline rename pada `#active-build-window`.
- **Suite 8:** `js/ui/onboarding.js` (`hasUnsavedBuildChanges`, persistensi, patch preferensi, routing), 9 `ONBOARDING_PRESETS` (0 issue kompatibilitas & PSU aman), resolusi preset per tujuan, lokalisasi active bar, dan paritas kamus v3.2.
- **Suite 9:** 8 GPU Workstation & CPU X3D, kalibrasi harga marketplace v3.3, round-trip Monitor (`#build=...;mon:...`, `storage`, `hasUnsavedBuildChanges`, `resolveRecommendedMonitorProfile`), dan disiplin kamus UI bebas tanda kurung & em dash.
- **Suite 10:** arsitektur modular v3.4 (`createCatalogManager` on-demand + deduplikasi fetch, `js/state/router.js` clean SPA paths & `mon:` detection, `js/ui/lazyLoader.js` dynamic `import()`, serta paritas kunci ID/EN & 4 `STARTER_PRESETS`).
- **Suite 11:** Compatibility Rules 11-13 (`psu-case-form-factor`, `cooler-case-radiator`, `cpu-ram-memory-type`) dan modul nilai Performa per Rupiah `js/logic/value.js`.
- **Suite 12:** Smart PC Advisor (`generateBudgetBuild`, `recommendUpgrades` termasuk paket GPU+PSU & iGPU rig, dan `compareBuilds` diff 9 slot & 16 game).

---

## Struktur Folder

```text
.
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy-pages.yml
├── index.html
├── package.json
├── README.md
├── advisor-plan-v3.md
├── scripts/
│   ├── stamp-cache-bust.mjs
│   └── verify-repo.mjs
├── assets/
│   └── parts/
│       ├── manifest.json
│       └── README.md
├── css/
│   ├── base.css
│   ├── theme.css
│   ├── controls.css
│   ├── builder.css
│   ├── pc3d.css
│   ├── overlays.css
│   ├── fps.css
│   ├── welcome.css
│   ├── monitors.css
│   └── advisor.css
├── data/
│   ├── parts-core.json
│   └── monitors.json
├── docs/
│   ├── CONTRACT.md
│   ├── DATA_GUIDE.md
│   ├── DESIGN.md
│   ├── HANDOFF.md
│   ├── ROADMAP.md
│   └── SKILLS_CURATION.md
├── js/
│   ├── main.js
│   ├── data/
│   │   └── catalogLoader.js
│   ├── state/
│   │   ├── store.js
│   │   ├── router.js
│   │   └── actions.js
│   ├── logic/
│   │   ├── airflow.js
│   │   ├── autoBuilder.js
│   │   ├── compare.js
│   │   ├── constants.js
│   │   ├── compatibility.js
│   │   ├── power.js
│   │   ├── fps.js
│   │   ├── upgradeAdvisor.js
│   │   └── value.js
│   ├── share/
│   │   ├── buildCodec.js
│   │   └── storage.js
│   └── ui/
│       ├── activeBuildBar.js
│       ├── buildSheet.js
│       ├── buildShowcase.js
│       ├── chassisPreview.js
│       ├── dom.js
│       ├── effects.js
│       ├── format.js
│       ├── fpsView.js
│       ├── header.js
│       ├── i18n.js
│       ├── lazyLoader.js
│       ├── modals.js
│       ├── model3dOverlay.js
│       ├── monitorView.js
│       ├── onboarding.js
│       ├── partArt.js
│       ├── pcModel3d.js
│       ├── pickerDrawer.js
│       ├── prefs.js
│       ├── presets.js
│       ├── renderController.js
│       ├── settingsTab.js
│       ├── sideRails.js
│       ├── stubData.js
│       ├── summaryPanel.js
│       ├── toast.js
│       └── welcomeView.js
├── mockup/
│   └── index.html
└── tests/
    ├── advisor.test.mjs
    ├── logic.test.mjs
    ├── onboarding.test.mjs
    ├── share.test.mjs
    └── test.html
```

---

## Catatan Arsitektur & Roadmap

Seluruh perhitungan berjalan 100% di sisi klien (statis) tanpa akun pengguna, tanpa backend/database server, tanpa scraping harga otomatis, dan tanpa pelacak eksternal. Lihat [`docs/CONTRACT.md`](./docs/CONTRACT.md), [`docs/DESIGN.md`](./docs/DESIGN.md), dan [`docs/ROADMAP.md`](./docs/ROADMAP.md) untuk kontrak antarmuka, spesifikasi desain, dan rencana fase pengembangan berikutnya.
