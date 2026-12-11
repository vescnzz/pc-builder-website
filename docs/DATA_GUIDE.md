# Panduan Sumber Database Komponen PC & Cara Impor ke `data/components.json` (aPart City v3.0)

Dokumen ini memandu Anda menemukan, memfilter (khusus komponen modern **rilis 2016 ke atas**), dan mengimpor database komponen PC ke dalam [data/components.json](../data/components.json) tanpa merusak mesin kompatibilitas, estimasi FPS 16 game, ilustrasi SVG offline, maupun model 3D Tier 04 pada **aPart City v3.0**.

Saat ini katalog bawaan memuat **303 komponen modern** pada 8 kategori (`65 CPU`, `36 Motherboard`, `28 RAM`, `66 GPU`, `28 Storage`, `28 PSU`, `26 Case`, `26 Cooler`) dengan 6 soket (`AM4`, `AM5`, `LGA1151`, `LGA1200`, `LGA1700`, `LGA1851`).

---

## 1. Sumber Database Komponen PC Terbaik di Internet (Open-Source)

| Sumber | Lokasi | Kelebihan | Catatan Lisensi & Kelengkapan |
|---|---|---|---|
| **BuildCores Open DB** *(Paling Lengkap untuk Kompatibilitas)* | `https://github.com/buildcores/buildcores-open-db` | Terstruktur per folder (`/open-db/CPU/`, `/Motherboard/`, `/RAM/`, `/GPU/`, `/Storage/`, `/PSU/`, `/PCCase/`, `/CPUCooler/`) dengan JSON Schema resmi di `/schemas/`. Memuat dimensi fisik (`max_gpu_length_mm`, `max_cooler_height_mm`, `m2_slots`, `sockets_supported`). | Lisensi kustom/campuran. Cek file `LICENSE` & `docs/` sebelum pemakaian komersial penuh. |
| **PC Part Dataset (`docyx`)** | `https://github.com/docyx/pc-part-dataset` | Format 1 file JSON per kategori di `data/json/` (`cpu.json`, `motherboard.json`, `memory.json`, `video-card.json`, `internal-hard-drive.json`, `power-supply.json`, `case.json`, `cpu-cooler.json`) - sangat mudah diproses dengan skrip. | **MIT License**. Namun beberapa field fisik detail (seperti soket CPU, TGP GPU, tinggi cooler, slot M.2) tidak lengkap di semua baris sehingga perlu pengayaan/filter. |
| **PCPartPicker Parts Dataset (Hugging Face)** | `https://huggingface.co/datasets/Doshiba/pcpartpicker-parts-dataset` | Dataset datar siap olah berisi ribuan komponen dengan objek `specs`. | Cocok untuk analisis/eksplorasi; verifikasi ulang akurasi dimensi fisik sebelum produksi. |
| **Referensi Verifikasi Resmi (Manual)** | Intel ARK (`ark.intel.com`), AMD Specs (`amd.com`), TechPowerUp GPU/CPU Database (`techpowerup.com`) | Akurasi tinggi untuk mengecek TDP/TGP, panjang kartu grafis (mm), dan dukungan soket resmi. | Gunakan untuk verifikasi manual komponen populer di pasar Indonesia, bukan untuk scraping otomatis. |

---

## 2. Aturan Filter Komponen Modern (>2016)

Agar katalog tetap relevan dan tidak penuh komponen usang (>10 tahun lalu), terapkan filter berikut saat mengimpor data baru:

- **CPU & Motherboard:** Fokus pada platform modern sejak 2016/2017 ke atas:
  - AMD: **AM4** (Ryzen 1000-5000), **AM5** (Ryzen 7000-9000)
  - Intel: **LGA1151** (Gen 8-9), **LGA1200** (Gen 10-11), **LGA1700** (Gen 12-14), dan **LGA1851** (Core Ultra 200S)
  - Abaikan soket lawas seperti AM3+, FM2+, LGA1150, LGA1155, LGA775.
- **RAM:** Hanya **DDR4** dan **DDR5** (abaikan DDR2/DDR3).
- **GPU:** Mulai era NVIDIA GTX 10/16 & RTX 20/30/40/50, AMD RX 500/5000/6000/7000/9000, dan Intel Arc A/B-series.
- **Storage:** NVMe M.2 (Gen3/Gen4/Gen5), SATA SSD 2.5", dan HDD 3.5" berkapasitas modern (`>= 256 GB`).
- **PSU:** Sertifikasi minimal `80+` (White/Bronze/Gold/Platinum), kapasitas `450W-1200W` (`ATX`/`SFX`).
- **Casing & Cooler:** Pastikan data clearance fisik tersedia (`max_gpu_length_mm`, `max_cooler_height_mm`, `form_factors_supported`, `sockets_supported`, `height_mm`).

---

## 3. Pemetaan Field ke Schema `data/components.json`

Setiap item di array `"components"` wajib memiliki struktur berikut (detail penuh di [docs/CONTRACT.md](./CONTRACT.md)):

```json
{
  "id": "cpu-amd-ryzen-5-7500f",
  "category": "cpu",
  "brand": "AMD",
  "name": "Ryzen 5 7500F",
  "price_idr": null,
  "buy_url": null,
  "image": null,
  "data_status": "sample",
  "specs": {
    "socket": "AM5",
    "cores": 6,
    "threads": 12,
    "tdp_w": 65,
    "has_igpu": false,
    "memory_types": ["DDR5"]
  }
}
```

### Checklist Pemetaan Field Wajib per Kategori
- **`cpu`**: `socket`, `cores`, `threads`, `tdp_w`, `has_igpu` (boolean), `memory_types` (array `["DDR4"]` / `["DDR5"]` / keduanya)
- **`motherboard`**: `socket`, `chipset`, `form_factor` (`"ATX" | "mATX" | "ITX"`), `memory_type` (`"DDR4" | "DDR5"`), `memory_slots`, `max_memory_gb`, `m2_slots`
- **`ram`**: `type` (`"DDR4" | "DDR5"`), `capacity_gb` (total kit), `modules` (jumlah keping), `speed_mhz`
- **`gpu`**: `chipset`, `vram_gb`, `tgp_w`, `length_mm`
- **`storage`**: `type` (`"NVMe" | "SATA SSD" | "HDD"`), `interface` (`"M.2" | "SATA"`), `capacity_gb`
- **`psu`**: `wattage`, `efficiency`, `form_factor` (`"ATX" | "SFX"`)
- **`case`**: `form_factors_supported` (array), `max_gpu_length_mm`, `max_cooler_height_mm`
- **`cooler`**: `type` (`"air" | "aio"`), `sockets_supported` (array), `height_mm` (angka mm untuk `"air"`, `null` untuk `"aio"`)

### Integrasi Visual, Foto Lokal, 3D & FPS (v3.0)
- **Foto Komponen Lokal (`assets/parts/`):** Secara default `image` tetap `null` dan `aPart City` merender ilustrasi SVG offline dari `js/ui/partArt.js`. Untuk menambahkan foto lokal tanpa request eksternal, simpan berkas `assets/parts/<component.id>.webp` (atau `.png`/`.jpg`/`.jpeg`) lalu daftarkan di [`assets/parts/manifest.json`](../assets/parts/manifest.json) atau isi path relatif `assets/parts/<component.id>.webp` pada `image` (panduan lengkap di [`assets/parts/README.md`](../assets/parts/README.md)). Path eksternal (`http://`, `https://`, `//`, `data:`) dan traversal (`..`) selalu ditolak.
- **Casing Baru & Tier 04 3D:** Jika menambah `case` baru di luar 26 casing bawaan, tambahkan juga profil geometri dan aliran udaranya di `TIER04_CASE_PROFILES` (`js/ui/pcModel3d.js`) serta pemetaan siluet di `CASE_SILHOUETTE_MAP` (`js/ui/partArt.js`).
- **CPU/GPU Baru & Kalkulator FPS 16 Game:** Tambahkan entri skor benchmark di `js/logic/fps.js` agar perhitungan 16 game (termasuk *Rainbow Six Siege X*) tetap akurat.

---

## 4. Langkah Cepat Menambah / Mengimpor Data

1. **Unduh repositori referensi** (misalnya ZIP dari `https://github.com/buildcores/buildcores-open-db` atau `https://github.com/docyx/pc-part-dataset`).
2. **Konversi & filter** ke format `data/components.json`:
   - Pastikan `id` memakai format lowercase kebab-case unik (`^[a-z0-9-]+$`) dan **jangan mengubah `id` lama** agar tautan `#build=...` serta rakitan tersimpan (`pcbuilder_id_saved_builds_v1`) tidak rusak.
   - Biarkan `buy_url: null` sampai tautan afiliasi terverifikasi siap diaktifkan, dan gunakan path lokal `assets/parts/...` hanya jika berkas fotonya tersedia secara lokal.
   - Ubah `data_status` dari `"sample"` ke `"verified"` hanya untuk item yang spesifikasinya sudah Anda cek ulang.
3. **Validasi otomatis setelah mengedit `data/components.json`:**
   - Jalankan static server lokal, lalu buka `http://localhost:8000/tests/test.html` - bagian **4. Validasi Integrasi `data/components.json`** dan **6. Modul v3.0 aPart City** akan otomatis mengecek JSON, duplikasi ID, kelengkapan field, tipe data, dan validitas `assets/parts/manifest.json`.
   - Atau jalankan validasi cepat lewat PowerShell:
     ```powershell
     $d = Get-Content data/components.json -Raw | ConvertFrom-Json
     "Total: $($d.components.Count)"
     $d.components | Group-Object category | Format-Table Name, Count -AutoSize
     $dups = $d.components | Group-Object id | Where-Object Count -gt 1
     if ($dups) { "DUPLIKAT ID:"; $dups.Name } else { "Semua ID unik!" }
     ```

---

## 5. Referensi Skills Lokal & GitHub untuk Pengembangan Website Lanjutan

Audit lengkap untuk seluruh 5 skill lokal (`.agents/skills/`) dan evaluasi 6 repositori skill GitHub terverifikasi, termasuk tumpukan minimal yang direkomendasikan untuk **aPart City v3.x**, daftar pembersihan non-destruktif, serta cetak biru skill proyek tanpa dependensi (`apart-city-vanilla-guard`), tersedia di [**docs/SKILLS_CURATION.md**](./SKILLS_CURATION.md).

Ringkasan cepat repositori skill GitHub yang relevan untuk pengembangan lanjutan (semuanya pure Markdown dan dapat disalin manual secara offline tanpa Node.js atau Python):

1. **Anti-Slop Suite (`miqdadbadjuber/anti-slop`)** - `https://github.com/miqdadbadjuber/anti-slop`  
   Menyediakan `antislop` dan `antislop-ui` (aktif di proyek ini), plus `antislop-code` (membersihkan komentar kode AI yang redundan tanpa mengubah logika) dan `antislop-copywriting` (menjaga salinan teks bersih tanpa em dash atau frasa generik).
2. **Vercel Web Design Guidelines Skill (`vercel-labs/agent-skills`)** - `https://github.com/vercel-labs/agent-skills` (`skills/web-design-guidelines/SKILL.md`)  
   Audit UI web modern 100+ aturan (`file:line` findings): aksesibilitas WCAG/ARIA, `tabular-nums`, navigasi keyboard/focus trap, performa rendering, dan `prefers-reduced-motion`. Simpan salinan rulebook secara lokal bila dipakai offline.
3. **Anthropic Frontend Design Skill (`anthropics/skills`, Opsional untuk Redesign Besar)** - `https://github.com/anthropics/skills` (`skills/frontend-design/SKILL.md`)  
   Cocok disimpan untuk fase perancangan ulang visual besar di masa depan (misalnya v4.0), bukan ditumpuk bersamaan dengan `docs/DESIGN.md` + `antislop-ui` pada pemeliharaan rutin v3.x.

