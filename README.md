# PartCraft (PC Builder & FPS Calculator v2.1)

Aplikasi web **PartCraft** (dukungan bahasa **ID / EN**) untuk membantu pengguna merakit PC dengan pengecekan kompatibilitas otomatis, perkiraan konsumsi daya & rekomendasi PSU, referensi harga pasar Tokopedia Indonesia (termasuk kalibrasi RAM & SSD terkini), visualisasi 3D PC interaktif, dan **Kalkulator Estimasi FPS** berbasis benchmark GPU/CPU.

> **Catatan Data:** Seluruh data 303 komponen di [`data/components.json`](./data/components.json) berstatus `sample` (rilis **2016 ke atas**) dengan estimasi harga referensi pasar Tokopedia Indonesia 2026 (non-scraping, non-afiliasi). Tautan beli langsung/afiliasi (`buy_url: null`) disiapkan untuk pembaruan berikutnya, sementara tombol pencarian live ke Tokopedia, Shopee, dan Blibli tersedia otomatis. Lihat [docs/DATA_GUIDE.md](./docs/DATA_GUIDE.md) untuk panduan memperluas database komponen.

---

## Fitur Utama (v2.1)

- **Dua Jendela Utama (`PC Builder` & `FPS Calculator`):**
  - **PC Builder:** Seluruh 8 kategori komponen (`CPU`, `Motherboard`, `RAM`, `GPU`, `Storage (hingga 3)`, `PSU`, `Casing`, `Cooler`) ditampilkan dalam 3-Tier Hardware Workbench dengan **303 komponen populer dunia (2016+)** meliputi 6 soket (`AM4`, `AM5`, `LGA1151`, `LGA1200`, `LGA1700`, `LGA1851`) dan 66 GPU (dari GTX 1050 Ti hingga RTX 5090 & RX 9070 XT).
  - **FPS Calculator:** Estimasi rata-rata FPS & `1% Low FPS` untuk **8 game populer** (*Valorant*, *Counter-Strike 2*, *Fortnite*, *Apex Legends*, *GTA V*, *Red Dead Redemption 2*, *Cyberpunk 2077*, *Black Myth: Wukong*) pada resolusi `1080p` / `1440p` / `4K` dan kualitas `Low` / `Medium` / `High` / `Ultra`, lengkap dengan indikator keseimbangan CPU/GPU serta peringatan VRAM `<= 8 GB`. Jika pengguna belum memilih komponen PC, peringatan bubble bertema merah akan muncul di pojok kanan bawah.
- **Tab Pengaturan Penuh (Ikon Gear) dengan Latar Buram:** Kontrol Tema Dark/Light, 4 warna aksen (*Cyan*, *Crimson*, *Emerald*, *Amber*), kepadatan tata letak, bahasa `ID / EN`, tampilan harga, **toggle peringatan CPU tanpa iGPU**, dan **toggle deskripsi pemula komponen** (default `OFF`).
- **Model 3D PC Interaktif & Saved Build Showcase:** Tombol **Model 3D** terpisah langsung di sebelah **Skema Casing Interior** (dan juga tersedia di **Build Showcase**) untuk memutar rig 3D pure CSS dan membuka/menutup panel kaca sampingnya, plus daftar lengkap tombol pencarian **Tokopedia, Shopee, dan Blibli**.
- **Skema Casing Interior Hover-Only & Notifikasi Bubble:** Diagram SVG interior bersih (deskripsi zona hanya muncul saat diarahkan kursor/fokus), 10 aturan pengecekan kompatibilitas otomatis, telemetri daya PSU, serta notifikasi **bubble pojok kanan bawah** yang muncul dan memudar otomatis tanpa banner di bawah header.
- **Simpan, Salin & Bagikan Rakitan:** Salin daftar belanja (WhatsApp/Teks), simpan/kelola banyak rakitan di `localStorage`, dan bagikan langsung lewat tautan `#build=...`.

---

## Tech Stack

- **HTML5, CSS3, dan JavaScript Vanilla (ES Modules):** tanpa framework, tanpa bundler, tanpa library eksternal, tanpa CDN.
- **Data statis** di [`data/components.json`](./data/components.json): tanpa backend, tanpa scraping, tanpa request API pihak ketiga.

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
$mime = @{ ".html"="text/html; charset=utf-8"; ".css"="text/css; charset=utf-8"; ".js"="application/javascript; charset=utf-8"; ".mjs"="application/javascript; charset=utf-8"; ".json"="application/json; charset=utf-8"; ".svg"="image/svg+xml" }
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

Halaman tersebut menjalankan rangkaian pengujian logika kompatibilitas, estimasi daya, estimasi FPS, codec URL hash, dan penyimpanan lokal langsung di browser.

---

## Struktur Folder

```text
.
├── index.html
├── package.json
├── README.md
├── docs/
│   ├── CONTRACT.md
│   └── DATA_GUIDE.md
├── data/
│   └── components.json
├── css/
│   ├── base.css
│   ├── theme.css
│   └── components.css
├── js/
│   ├── main.js
│   ├── logic/
│   │   ├── constants.js
│   │   ├── compatibility.js
│   │   ├── power.js
│   │   └── fps.js
│   ├── share/
│   │   ├── buildCodec.js
│   │   └── storage.js
│   └── ui/
│       └── *.js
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
3. Isi `buy_url` (jika memakai tautan toko/afiliasi langsung) dan ubah `data_status` dari `"sample"` ke status terverifikasi Anda.

---

## Catatan Arsitektur

Seluruh perhitungan berjalan 100% di sisi klien (statis) tanpa akun pengguna, tanpa backend/database server, tanpa scraping harga otomatis, dan tanpa pelacak eksternal.
