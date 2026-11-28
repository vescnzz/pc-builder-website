# Website PC Builder Indonesia (v1)

Aplikasi web berbahasa Indonesia untuk membantu pengguna merakit PC dengan pengecekan kompatibilitas otomatis, perkiraan konsumsi daya, rekomendasi kapasitas PSU, penyimpanan daftar rakitan lokal, serta berbagi rakitan lewat tautan (`#build=...`).

> **Catatan Data v1:** Seluruh data komponen di versi 1 berstatus `sample` (cakupan komponen modern **rilis 2016 ke atas**). Tampilan harga dinonaktifkan sementara (`price_idr: null`) agar tidak membingungkan pengguna dengan harga placeholder, dan tautan beli/afiliasi (`buy_url: null`) disiapkan untuk versi 2. Lihat [docs/DATA_GUIDE.md](./docs/DATA_GUIDE.md) untuk panduan memperluas atau mengimpor database komponen dari GitHub.

---

## Fitur Utama (v1.2)

- **Satu Jendela Panjang + Slide-Over Catalog Drawer:** Seluruh 8 kategori komponen (`CPU`, `Motherboard`, `RAM`, `GPU`, `Storage (hingga 3)`, `PSU`, `Casing`, `Cooler`) ditampilkan berurutan dalam satu halaman yang mudah di-scroll. Klik kotak komponen mana saja untuk membuka laci katalog (Slide-Over Drawer) dengan pencarian cepat, filter merek & spesifikasi, serta pilihan **Kunci Kompatibel Otomatis** vs **Mode Bebas / Ahli**.
- **Tema Custom Enthusiast Showcase & Personalisasi:** Dukungan **Dark / Light Mode**, **4 warna aksen** (*Cyan*, *Crimson*, *Emerald*, *Amber*), **kepadatan tampilan** (*Nyaman* / *Ringkas*), **toggle bahasa ID / EN**, **toggle tampilan harga** (default nonaktif / tersembunyi), serta **4 Starter Preset 1-klik** (*Esports 1080p*, *Gaming 1440p*, *Workstation*, *Mini-ITX Ringkas*).
- **Pengecekan Kompatibilitas Otomatis (10 Aturan):** Socket CPU-Motherboard, tipe RAM, jumlah slot & kapasitas maksimum RAM, form factor Motherboard-Casing, panjang GPU-Casing, dukungan socket Cooler-CPU, tinggi Air Cooler-Casing, jumlah slot M.2, kecukupan watt PSU (error & warning), serta peringatan CPU tanpa iGPU saat GPU belum dipilih.
- **Telemetri Estimasi Daya & Rekomendasi PSU:** Menampilkan perkiraan kasar konsumsi daya (TDP CPU + TGP GPU + sisa sistem), visualisasi headroom PSU, dan rekomendasi kapasitas PSU standar.
- **Simpan, Kelola & Bagikan Rakitan:**
  - Simpan, muat, ganti nama, duplikat, hapus, serta ekspor/impor JSON rakitan memakai `localStorage` (aman terhadap kegagalan penyimpanan).
  - Bagikan rakitan lewat hash URL (`#build=...`) tanpa backend dan tanpa query string.

---

## Tech Stack

- **HTML5, CSS3, dan JavaScript Vanilla (ES Modules)** — tanpa framework, tanpa bundler, tanpa library eksternal, tanpa CDN.
- **Data statis** di [`data/components.json`](./data/components.json) — tanpa backend, tanpa scraping, tanpa request API pihak ketiga.

---

## Cara Menjalankan Secara Lokal

Browser memblokir `fetch()` terhadap file JSON dan impor ES modules apabila file dibuka langsung lewat protokol `file://`. Jalankan aplikasi menggunakan static server lokal dari root folder proyek ini:

### Opsi 1 — Python 3 (Disarankan)
```bash
python3 -m http.server 8000
```
(Di Windows, jika perintahnya `python`: `python -m http.server 8000`)

Lalu buka di browser: `http://localhost:8000`

### Opsi 2 — Node.js
```bash
npx serve .
```
Atau dengan paket server statis lain yang tersedia di lingkungan Anda.

### Opsi 3 — PowerShell (Windows tanpa Python/Node)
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

Halaman tersebut menjalankan seluruh rangkaian pengujian logika kompatibilitas, estimasi daya, codec URL hash, dan penyimpanan lokal langsung di browser.

---

## Struktur Folder

```text
.
├── index.html
├── package.json
├── README.md
├── docs/
│   └── CONTRACT.md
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
│   │   └── power.js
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
3. Isi `buy_url` (untuk v2) dan ubah `data_status` dari `"sample"` ke status terverifikasi Anda.

---

## Di Luar Lingkup v1

Akun pengguna, backend/database server, tautan afiliasi aktif, scraping harga otomatis, perbandingan harga antar toko, dan kalkulator bottleneck.
