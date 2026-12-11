# aPart City (PC Builder & FPS Calculator v3.1)

Aplikasi web **aPart City** (dukungan bahasa **ID / EN**) untuk membantu pengguna merakit PC secara statis dan offline dengan pengecekan 10 aturan kompatibilitas otomatis, perkiraan konsumsi daya & rekomendasi PSU, referensi harga pasar Tokopedia Indonesia, tampilan **pictures-first Live Build Hero** dengan ilustrasi hardware SVG offline + slot drop-in foto lokal, **Tier 04 Embedded 3D Casing & Skor Airflow (`js/logic/airflow.js`)** berbasis dimensi mm nyata untuk seluruh 26 casing, serta **Kalkulator Estimasi FPS 16 game** (termasuk **Rainbow Six Siege X**).

> **Catatan Data:** Seluruh data 303 komponen di [`data/components.json`](./data/components.json) berstatus `sample` (rilis **2016 ke atas**, dengan seluruh 26 casing dilengkapi spesifikasi fisik `height_mm`, `width_mm`, `depth_mm`, `front_panel`, `fan_slots`, dan `style`) serta estimasi harga referensi pasar Tokopedia Indonesia 2026 (non-scraping, non-afiliasi). Tautan beli langsung/afiliasi (`buy_url: null`) disiapkan untuk pembaruan berikutnya, sementara tombol pencarian live ke Tokopedia, Shopee, dan Blibli tersedia otomatis. Lihat [docs/DATA_GUIDE.md](./docs/DATA_GUIDE.md) untuk panduan memperluas database komponen, [assets/parts/README.md](./assets/parts/README.md) untuk panduan drop-in foto lokal, dan [docs/SKILLS_CURATION.md](./docs/SKILLS_CURATION.md) untuk kurasi skill proyek.

---

## Fitur Utama (v3.1 "Make It Feel Alive")

- **Palet v2.1 Dark (Default) & Light + 4 Aksen WCAG AA:** Tampilan default menggunakan palet **v2.1 Dark** (`data-theme="dark"`, `#0D1016` canvas / `#151A23` surface / `#1C2330` elevated) dengan aksen **Cyan** (`data-accent="cyan"`), serta opsi **v2.1 Light** (`data-theme="light"`, `#F4F6F9` canvas / `#FFFFFF` surface / `#EDF1F6` elevated) dan **4 warna aksen WCAG 2.1 AA** (*Cyan*, *Crimson*, *Emerald*, *Amber*) yang dapat diganti di Tab Pengaturan (`#settings-root`). Palet Warm Obsidian dihapus sepenuhnya. Turut tersedia kepadatan tata letak (`comfortable` / `compact`), bahasa `ID / EN` (281 kunci terjemahan seimbang), tampilan harga (`IDR` / `USD` / `Tersembunyi`), toggle peringatan CPU tanpa iGPU, dan toggle deskripsi pemula komponen.
- **Header Tipografis, Kontrol Tegas `>= 44px`, Dekorasi Halus & Footer 1 Baris:**
  - Wordmark tipografis bersih `aPart City` tanpa ikon CPU-chip lama, dilengkapi favicon monogram gelap `aP`, dot-grid samar di belakang header, satu garis tipis `1px` circuit trace di tepi bawah `#app-header`, serta rel penggaris blueprint milimeter (`000`..`400mm`) beropasitas rendah di margin kiri/kanan pada layar `>= 1280px` (`aria-hidden="true"`, non-interaktif).
  - Navigasi **PC Builder / FPS Calculator** berbentuk satu pill switch besar berikon dengan tab aktif terisi warna aksen; tombol **Pengaturan** menampilkan ikon gear + label yang jelas; **Simpan Build** di panel ringkasan menjadi satu-satunya tombol utama terisi (`btn-primary`) pada tampilan PC Builder; dan seluruh tombol memenuhi tinggi minimum `>= 44px` di desktop maupun mobile (`375x812` tanpa horizontal overflow).
  - Footer satu baris yang ramah: *"Harga dan FPS hanya perkiraan. Selamat merakit!"* (EN: *"Prices and FPS are estimates. Happy building!"*), dengan cache-busting aset `?v=3.1` (`css/base.css?v=3.1`, `css/theme.css?v=3.1`, `css/components.css?v=3.1`, `js/main.js?v=3.1`).
- **Bar Status Rakitan Aktif Terpisah (`#active-build-window`) dengan Inline Rename:** Bar ramping di bawah header (tetap tampil di `PC Builder` maupun `FPS Calculator`) menampilkan nama rakitan berukuran besar (atau *"Rakitan baru"* / *"Untitled build"* lembut saat kosong), titik status solid non-pulsing + label 1 kata (*Tersimpan* / *Diubah* | *Saved* / *Edited*), tombol pensil `>= 44px` (`#btn-active-bar-rename`) untuk ganti nama inline (`Enter` simpan, `Escape` batal), progres slot (`X/8`), dan tombol cepat Simpan/Kelola.
- **Live Build Hero Pictures-First, Teks Ringkas (~60% Lebih Singkat) & Umpan Balik Halus:**
  - Satu **Live Build Hero** (`.build-hero`) di bagian atas PC Builder memadukan skema cutaway PC interaktif yang terisi langsung saat komponen dipilih, estimasi harga total, pill progres slot, status kompatibilitas, dan 4 Starter Presets 1-klik (tanpa duplikasi cutaway di sidebar ringkasan).
  - Setiap slot terisi maupun kosong dan setiap baris Catalog Drawer diawali visual hardware yang jelas (`xl` banner penuh pada Tier 1 CPU & GPU, `lg` `120x80` pada Tier 2-4, `md` `96x64` di drawer, serta siluet studio lembut untuk slot kosong) melalui `js/ui/partArt.js` dan slot foto lokal `assets/parts/`.
  - Tata letak 4 tier bervariasi untuk memecah kebosanan grid kartu: **Tier 1** kartu showcase 2 kolom (`CPU` & `GPU`), **Tier 2** daftar baris terbuka bergaris tipis (`Motherboard`, `RAM`, `Storage` hingga 3 unit), **Tier 3** ubin 2 kolom lembut (`PSU` & `Cooler`), dan **Tier 4** showcase casing lebar penuh.
  - Umpan balik mikro satu kali (*one-shot*): snap-in kartu (`.slot-snap-in`), sorotan zona hero cutaway, pengisian meteran PSU halus, dan hitung-naik harga total, seluruhnya menghormati `prefers-reduced-motion: reduce`.
- **Tier 04 Casing Lebar Penuh, 3D Proporsional & Rating Airflow (`js/logic/airflow.js`):**
  - Bagian bawah **Tier 04** (*Casing pilihanmu* / *Your Case*) menyematkan viewer 3D pure-CSS `preserve-3d` langsung di dalam kartu casing (selain overlay layar penuh `#model3d-root` dengan prefiks ID `tier4-` agar bebas duplikasi ID).
  - Seluruh **26 casing** di `data/components.json` memiliki dimensi eksterior milimeter nyata (`height_mm`, `width_mm`, `depth_mm`), jenis panel depan (`mesh` / `glass` / `solid`), slot kipas (`front` / `top` / `rear`), dan gaya (`mid-tower` / `cube` / `mini`), sehingga skala 3D (`resolveScaledBox`) membedakan casing ringkas hingga mid-tower besar secara proporsional pada 8 arketipe visual.
  - Modul murni DOM-free `js/logic/airflow.js` (`calculateCaseVolumeLiters`, `estimateAirflow`, `AIRFLOW_RATINGS`) menghitung skor `0..100` dari panel depan, jumlah kipas, volume liter, serta ruang bebas GPU & cooler, lalu mewarnai panah aliran udara 3D yang bergerak (hijau/kuning/merah) disertai lencana 1 kata: **Bagus / Cukup / Sempit** (**Great / Okay / Tight**). Mendukung drag pointer, keyboard (`Arrow`, `G`, `A`, `0`/`Home`), panel samping berengsel, dan `prefers-reduced-motion`.
- **FPS Calculator (16 Game Populer):** Estimasi rata-rata FPS & `1% Low FPS` untuk **16 game** dengan filter genre tersegmentasi (`Semua (16)`, `Esports (8)`, `AAA (8)`):
  - **8 Esports:** *Valorant*, *Counter-Strike 2*, *Fortnite*, *Apex Legends*, *Rainbow Six Siege X*, *Dota 2*, *Overwatch 2*, *PUBG: Battlegrounds*.
  - **8 AAA:** *GTA V Enhanced*, *Red Dead Redemption 2*, *Cyberpunk 2077*, *Black Myth: Wukong*, *Forza Horizon 5*, *Elden Ring*, *Monster Hunter Wilds*, *Alan Wake 2*.
  - Mendukung resolusi `1080p` / `1440p` / `4K`, kualitas `Low` / `Medium` / `High` / `Ultra`, indikator keseimbangan CPU/GPU, peringatan VRAM `<= 8 GB`, serta grid 2 kolom desktop (`>= 900px`) / 1 kolom mobile (`>= 44px` target sentuh).
- **Simpan, Salin & Bagikan Rakitan:** Salin daftar belanja (WhatsApp/Teks), simpan/kelola banyak rakitan di `localStorage` (kunci lama `pcbuilder_id_saved_builds_v1` & `pcbuilder_id_prefs_v1` tetap dipertahankan), ekspor/impor JSON (`apart-city-builds.json`), dan bagikan langsung lewat tautan `#build=...`.

---

## Tech Stack

- **HTML5, CSS3, dan JavaScript Vanilla (ES Modules):** tanpa framework, tanpa bundler, tanpa library eksternal, tanpa WebGL, tanpa font eksternal, tanpa CDN, tanpa `innerHTML`, dan tanpa warna hex mentah di luar `css/theme.css`.
- **Data statis** di [`data/components.json`](./data/components.json) dan [`assets/parts/manifest.json`](./assets/parts/manifest.json): tanpa backend, tanpa scraping, tanpa request API pihak ketiga.

---

## Cara Menjalankan Secara Lokal

Browser memblokir `fetch()` terhadap file JSON dan impor ES modules apabila file dibuka langsung lewat protokol `file://`. Jalankan aplikasi menggunakan static server lokal dari root folder proyek ini:

### Opsi 1: Python 3 (Disarankan)
```bash
python3 -m http.server 8000
```
(Di Windows, jika perintahnya `python`: `python -m http.server 8000`)

Lalu buka di browser: `http://localhost:8000`

### Opsi 2: Node.js
```bash
npx serve .
```
Atau dengan paket server statis lain yang tersedia di lingkungan Anda.

### Opsi 3: PowerShell (Windows tanpa Python/Node)
Jika Python maupun Node belum terpasang di Windows, Anda dapat menjalankan server statis lokal sederhana lewat PowerShell dari folder proyek:
```powershell
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:8000/")
$listener.Start()
Write-Host "Server berjalan di http://localhost:8000/ (Tekan Ctrl+C untuk berhenti)"
$mime = @{ ".html"="text/html; charset=utf-8"; ".css"="text/css; charset=utf-8"; ".js"="application/javascript; charset=utf-8"; ".mjs"="application/javascript; charset=utf-8"; ".json"="application/json; charset=utf-8"; ".svg"="image/svg+xml"; ".webp"="image/webp"; ".png"="image/png"; ".jpg"="image/jpeg"; ".jpeg"="image/jpeg" }
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $rel = $ctx.Request.Url.AbsolutePath.TrimStart('/')
    if ([string]::IsNullOrEmpty($rel)) { $rel = "index.html" }
    $file = Join-Path (Get-Location) $rel
    if (Test-Path $file -PathType Leaf) {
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

---

## Cara Menjalankan Pengujian

### Menggunakan Node.js (Utama)
```bash
node --test tests/
```
atau:
```bash
npm test
```

### Cadangan di Browser (Jika Node.js Tidak Tersedia)
Jalankan static server lokal seperti di atas, lalu buka:
`http://localhost:8000/tests/test.html`

Halaman tersebut menjalankan **Suites 1-7** langsung di browser:
- **Suites 1-5:** konstanta & estimasi daya, 10 aturan kompatibilitas & filter, codec URL hash & `localStorage`, integrasi `data/components.json` (303 komponen), serta kalkulator estimasi FPS 16 game (termasuk *Rainbow Six Siege X*).
- **Suite 6:** `DEFAULT_PREFS` (`dark` + `cyan` default dengan `light` valid), 5 state `#active-build-window`, sanitasi path foto `assets/parts/`, dan validitas `assets/parts/manifest.json`.
- **Suite 7:** modul `js/logic/airflow.js` (`calculateCaseVolumeLiters`, `estimateAirflow`, `AIRFLOW_RATINGS`), spesifikasi fisik seluruh 26 casing (`height_mm`, `width_mm`, `depth_mm`, `front_panel`, `fan_slots`, `style`) di `data/components.json`, serta state *Untitled build* (`isUnnamed`), status `saved`/`edited`, dan inline rename (`isRenamed`) pada `#active-build-window`.

> **Catatan Lingkungan Sandbox Verifikasi:** Audit otomatis v3.1 pada sandbox Windows memverifikasi kontrak statis penuh, impor ESM, keseimbangan leksikal JS, paritas i18n (281 kunci ID/EN), token CSS, kontras WCAG 2.1 AA (v2.1 Dark `#0D1016` & Light `#F4F6F9` x 4 aksen, 312 pasangan lulus dengan rasio minimum `5.02:1`), serta seluruh 303 komponen dan 26 spesifikasi casing lewat PowerShell. Node.js tidak terpasang di sandbox dan eksekusi headless browser tidak tersedia di sandbox, sehingga pengujian runtime `node --test tests/` dan pemeriksaan visual browser langsung dijalankan di lingkungan lokal pengembang melalui static server di atas.

---

## Struktur Folder

```text
.
├── index.html
├── package.json
├── README.md
├── advisor-plan-v3.md
├── assets/
│   └── parts/
│       ├── manifest.json
│       └── README.md
├── css/
│   ├── base.css
│   ├── theme.css
│   └── components.css
├── data/
│   └── components.json
├── docs/
│   ├── CONTRACT.md
│   ├── DATA_GUIDE.md
│   ├── DESIGN.md
│   └── SKILLS_CURATION.md
├── js/
│   ├── main.js
│   ├── logic/
│   │   ├── airflow.js
│   │   ├── constants.js
│   │   ├── compatibility.js
│   │   ├── power.js
│   │   └── fps.js
│   ├── share/
│   │   ├── buildCodec.js
│   │   └── storage.js
│   └── ui/
│       ├── activeBuildBar.js
│       ├── buildSheet.js
│       ├── buildShowcase.js
│       ├── chassisPreview.js
│       ├── dom.js
│       ├── format.js
│       ├── fpsView.js
│       ├── header.js
│       ├── i18n.js
│       ├── modals.js
│       ├── model3dOverlay.js
│       ├── partArt.js
│       ├── pcModel3d.js
│       ├── pickerDrawer.js
│       ├── prefs.js
│       ├── presets.js
│       ├── settingsTab.js
│       ├── sideRails.js
│       ├── stubData.js
│       ├── summaryPanel.js
│       └── toast.js
├── mockup/
│   └── index.html
└── tests/
    ├── logic.test.mjs
    ├── share.test.mjs
    └── test.html
```

---

## Mengedit & Memverifikasi Data Komponen

Semua data komponen disimpan dalam format JSON yang mudah diedit manual di `data/components.json`. Sebelum rilis publik:
1. Verifikasi spesifikasi fisik tiap komponen (socket, tipe RAM, panjang GPU dalam mm, tinggi cooler dalam mm, slot M.2, TDP/TGP).
2. Perbarui `price_idr` sesuai harga pasar Indonesia terkini.
3. Opsional: letakkan foto lokal di `assets/parts/<component.id>.webp` lalu daftarkan di `assets/parts/manifest.json` (lihat [`assets/parts/README.md`](./assets/parts/README.md)).
4. Isi `buy_url` (jika memakai tautan toko/afiliasi langsung) dan ubah `data_status` dari `"sample"` ke status terverifikasi Anda.

---

## Catatan Arsitektur

Seluruh perhitungan berjalan 100% di sisi klien (statis) tanpa akun pengguna, tanpa backend/database server, tanpa scraping harga otomatis, dan tanpa pelacak eksternal. Lihat [`docs/CONTRACT.md`](./docs/CONTRACT.md) dan [`docs/DESIGN.md`](./docs/DESIGN.md) untuk kontrak antarmuka dan spesifikasi desain lengkap.
