# Kontrak Antarmuka - aPart City (v3.0)

Dokumen ini adalah sumber kebenaran tunggal untuk seluruh modul proyek **aPart City v3.0**. Semua worker wajib mengikuti kontrak ini. Perubahan kontrak hanya boleh dilakukan lewat Koordinator.

---

## 1. Struktur File & Kepemilikan

| Pemilik | File | Aturan Khusus |
|---|---|---|
| **Koordinator** | `README.md`, `package.json`, `docs/CONTRACT.md`, `docs/DATA_GUIDE.md`, `docs/DESIGN.md`, `index.html`, `tests/test.html`, `.agents/HANDOFF.md` | Menjaga kontrak, spesifikasi desain v3.0, dokumentasi, dan integrasi lintas modul. |
| **@data** | `data/components.json`, `assets/parts/manifest.json`, `assets/parts/README.md` | JSON valid, mudah diedit manual, semua item katalog berstatus `data_status: "sample"`, manifest foto lokal aman (hanya path relatif `assets/parts/`). |
| **@logic** | `js/logic/constants.js`, `js/logic/compatibility.js`, `js/logic/power.js`, `js/logic/fps.js`, `js/logic/airflow.js`, `tests/logic.test.mjs` | **Fungsi murni tanpa akses DOM/window/document.** Harus bisa berjalan di Node (`node --test`). |
| **@share** | `js/share/buildCodec.js`, `js/share/storage.js`, `tests/share.test.mjs` | **Fungsi murni tanpa akses DOM/window/document.** Semua akses `localStorage` dibungkus `try/catch`. |
| **@ui** | `css/base.css`, `css/theme.css`, `css/components.css`, `js/main.js`, `js/ui/*.js` (termasuk `activeBuildBar.js`, `partArt.js`, `pcModel3d.js`, `model3dOverlay.js`, `fpsView.js`) | Hanya memanggil fungsi dari `js/logic` & `js/share`. **Dilarang menduplikasi aturan kompatibilitas di UI.** Zero `innerHTML`, zero raw hex di luar `css/theme.css`. |

### Aturan Global (WAJIB)
- Vanilla HTML5, CSS3, dan JavaScript (ES modules). Tanpa framework, bundler, library eksternal, WebGL, font eksternal, atau CDN.
- Tanpa backend, tanpa scraping, tanpa request jaringan ke API/situs pihak ketiga.
- Bahasa default antarmuka adalah Bahasa Indonesia (`id`) dengan paritas penuh Bahasa Inggris (`en`) di `js/ui/i18n.js`.
- Tanpa karakter em dash (`U+2014`) dan tanpa emoji dekoratif di kode, teks UI, pengujian, maupun dokumentasi.

---

## 2. Schema Data (`data/components.json`)

### 2.1 Bentuk Root JSON

```json
{
  "schema_version": 1,
  "currency": "IDR",
  "note": "Semua data v1 berstatus sample dengan harga placeholder untuk pengujian. Verifikasi spesifikasi dan harga sebelum rilis produksi.",
  "components": [
    {
      "id": "cpu-amd-ryzen-5-5600",
      "category": "cpu",
      "brand": "AMD",
      "name": "Ryzen 5 5600",
      "price_idr": 1850000,
      "buy_url": null,
      "image": null,
      "data_status": "sample",
      "specs": {
        "socket": "AM4",
        "cores": 6,
        "threads": 12,
        "tdp_w": 65,
        "has_igpu": false,
        "memory_types": ["DDR4"]
      }
    }
  ]
}
```

### 2.2 Field Wajib Setiap Komponen

| Field | Tipe | Ketentuan |
|---|---|---|
| `id` | `string` | Slug unik & stabil, hanya huruf kecil, angka, dan tanda hubung (`^[a-z0-9-]+$`). Disarankan diawali kode kategori (`cpu-`, `mb-`, `ram-`, `gpu-`, `sto-`, `psu-`, `case-`, `cool-`). |
| `category` | `string` | Salah satu dari: `"cpu"`, `"motherboard"`, `"ram"`, `"gpu"`, `"storage"`, `"psu"`, `"case"`, `"cooler"`. |
| `brand` | `string` | Nama merek, mis. `"AMD"`, `"Intel"`, `"MSI"`, `"ASUS"`. |
| `name` | `string` | Nama model tanpa duplikasi merek berlebihan. |
| `price_idr` | `number \| null` | Bilangan bulat Rupiah (`>= 0`) sebagai estimasi harga referensi pasar Indonesia (kisaran Tokopedia/Shopee/retail lokal) di v1.3, atau `null` bila belum tersedia. Selalu diberi label estimasi referensi disertai tautan cek harga langsung ke marketplace Indonesia (tanpa scraping/API eksternal). |
| `buy_url` | `null` | Wajib `null` di v1 (disiapkan untuk string URL afiliasi di v2). |
| `image` | `null` | Wajib `null` di v1 (disiapkan untuk path gambar lokal di v2). |
| `data_status` | `"sample"` | Wajib `"sample"` untuk semua item di v1. |
| `specs` | `object` | Objek spesifikasi sesuai kategori di bawah. |

### 2.3 Field `specs` per Kategori

- **`cpu`**:
  - `socket`: `string` (mis. `"AM4"`, `"AM5"`, `"LGA1700"`)
  - `cores`: `number` (integer `> 0`)
  - `threads`: `number` (integer `> 0`)
  - `tdp_w`: `number` (`> 0`, watt)
  - `has_igpu`: `boolean`
  - `memory_types`: `string[]` (mis. `["DDR4"]`, `["DDR5"]`, `["DDR4", "DDR5"]`)
- **`motherboard`**:
  - `socket`: `string` (`"AM4"`, `"AM5"`, `"LGA1700"`)
  - `chipset`: `string` (mis. `"A520"`, `"B550"`, `"B650"`, `"H610"`, `"B760"`)
  - `form_factor`: `"ATX" | "mATX" | "ITX"`
  - `memory_type`: `"DDR4" | "DDR5"`
  - `memory_slots`: `number` (integer `>= 1`, mis. `2` atau `4`)
  - `max_memory_gb`: `number` (integer `> 0`, mis. `64`, `128`, `192`)
  - `m2_slots`: `number` (integer `>= 0`, mis. `1`, `2`, `3`)
- **`ram`**:
  - `type`: `"DDR4" | "DDR5"`
  - `capacity_gb`: `number` (total kapasitas kit, mis. `16`, `32`, `64`, `128`)
  - `modules`: `number` (jumlah keping dalam kit, mis. `1`, `2`, `4`)
  - `speed_mhz`: `number` (mis. `3200`, `3600`, `5200`, `5600`, `6000`)
- **`gpu`**:
  - `chipset`: `string` (mis. `"RTX 4060"`, `"RX 6600"`, `"RTX 4070 Super"`)
  - `vram_gb`: `number` (mis. `8`, `12`, `16`)
  - `tgp_w`: `number` (watt, mis. `115`, `132`, `220`)
  - `length_mm`: `number` (panjang fisik dalam mm, mis. `240`, `300`, `336`)
- **`storage`**:
  - `type`: `"NVMe" | "SATA SSD" | "HDD"`
  - `interface`: `"M.2" | "SATA"`
  - `capacity_gb`: `number` (mis. `500`, `1000`, `2000`)
- **`psu`**:
  - `wattage`: `number` (mis. `450`, `550`, `650`, `750`, `850`, `1000`)
  - `efficiency`: `string` (mis. `"80+ Bronze"`, `"80+ Gold"`)
  - `form_factor`: `string` (mis. `"ATX"`, `"SFX"`)
- **`case`**:
  - `form_factors_supported`: `string[]` (kombinasi dari `"ATX"`, `"mATX"`, `"ITX"`)
  - `max_gpu_length_mm`: `number` (dalam mm)
  - `max_cooler_height_mm`: `number` (dalam mm)
  - `height_mm`: `number` (integer positif dalam mm, tinggi eksterior casing)
  - `width_mm`: `number` (integer positif dalam mm, lebar eksterior casing)
  - `depth_mm`: `number` (integer positif dalam mm, kedalaman eksterior casing)
  - `front_panel`: `"mesh" | "glass" | "solid"`
  - `fan_slots`: `{ front: number, top: number, rear: number }` (bilangan bulat non-negatif jumlah dudukan kipas 120/140mm per sisi)
  - `style`: `"mid-tower" | "cube" | "mini"`
- **`cooler`**:
  - `type`: `"air" | "aio"`
  - `sockets_supported`: `string[]` (mis. `["AM4", "AM5", "LGA1700"]`)
  - `height_mm`: `number | null` (angka dalam mm untuk `"air"`, `null` untuk `"aio"`)

### 2.4 Cakupan Data Sampel (`@data`)
- Minimal 24 sampai 35+ komponen modern (**rilis 2016 ke atas**, tanpa komponen lawas >10 tahun) per kategori (total sekitar 200–250+ item), relevan dengan pasar PC di Indonesia.
- Wajib mempertahankan stabilitas ID yang sudah ada dan mencakup kombinasi yang dapat menguji **semua 10 aturan kompatibilitas**:
  - Beragam socket modern (`AM4`, `AM5`, `LGA1200`, `LGA1700`) dan tipe RAM (`DDR4`, `DDR5`).
  - Minimal 1 motherboard dengan `memory_slots: 2` dan `max_memory_gb: 64`, serta minimal 1 kit RAM dengan `modules: 4` dan minimal 1 kit RAM berkapasitas `> 64` (mis. `128 GB`) atau kombinasi serupa.
  - Motherboard `ATX`, `mATX`, `ITX` dan casing yang tidak mendukung `ATX` (mis. hanya `["mATX", "ITX"]` atau `["ITX"]`).
  - Minimal 1 GPU panjang (mis. `>= 320 mm`) dan 1 casing ringkas (`max_gpu_length_mm < 320`).
  - Minimal 1 cooler dengan `sockets_supported` terbatas (tidak mendukung salah satu socket yang ada di data CPU).
  - Minimal 1 air cooler tinggi (mis. `>= 162 mm`) dan 1 casing dengan `max_cooler_height_mm < 162`, serta minimal 1 cooler `aio` (`height_mm: null`).
  - Minimal 1 motherboard dengan `m2_slots: 1` serta beberapa storage `M.2` dan `SATA`.
  - PSU mulai dari `450W` sampai `850W`/`1000W` agar kondisi error (`< estimated_w`) maupun warning (`< recommended_psu_w`) bisa diuji.
  - CPU dengan `has_igpu: false` maupun `has_igpu: true`.

---

## 3. Bentuk Objek `Build` dan `db`

### 3.1 Objek `Build`

```js
{
  cpu: null,         // string (id komponen) | null
  motherboard: null, // string | null
  ram: null,         // string | null
  gpu: null,         // string | null
  storage: [],       // string[] (0 sampai MAX_STORAGE_ITEMS = 3; id boleh berulang jika memakai 2 SSD identik)
  psu: null,         // string | null
  case: null,        // string | null
  cooler: null       // string | null
}
```

### 3.2 Parameter `db`
Fungsi publik di `js/logic` dan `js/share` menerima `db` berupa hasil parse langsung `data/components.json`:
```js
{ schema_version: 1, currency: "IDR", components: Component[] }
```
Untuk ketahanan, implementasi internal di `js/logic` dan `js/share` juga disarankan menerima array `Component[]` secara langsung (`Array.isArray(db) ? db : (db?.components ?? [])`).

---

## 4. Kontrak Modul `js/logic/` (`@logic`)

Semua file di `js/logic/` adalah ES module murni (tanpa akses `window`, `document`, atau `localStorage`).

### 4.1 `js/logic/constants.js`

Ekspor wajib:
```js
export const CATEGORIES = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "storage",
  "psu",
  "case",
  "cooler"
];

export const WIZARD_ORDER = [...CATEGORIES];

export const MAX_STORAGE_ITEMS = 3;

export const BASE_SYSTEM_WATTS = 100;
export const PSU_HEADROOM_MULTIPLIER = 1.4;
export const STANDARD_PSU_WATTAGES = [450, 550, 650, 750, 850, 1000, 1200];

export const CATEGORY_META = {
  cpu: {
    label: "Prosesor (CPU)",
    shortLabel: "CPU",
    multiple: false,
    requiredForBoot: true,
    guideDescription: "Otak utama komputer yang menentukan performa kerja, gaming, dan jenis motherboard yang bisa dipakai."
  },
  // ... seluruh 8 kategori dalam Bahasa Indonesia yang ramah pemula
};

export function createEmptyBuild() {
  return {
    cpu: null,
    motherboard: null,
    ram: null,
    gpu: null,
    storage: [],
    psu: null,
    case: null,
    cooler: null
  };
}
```

### 4.2 `js/logic/power.js`

```js
/**
 * Memperkirakan konsumsi daya kasar sistem dan merekomendasikan kapasitas PSU.
 *
 * - Jika belum ada komponen sama sekali di build:
 *   { estimated_w: 0, recommended_psu_w: 0, breakdown: { cpu_w: 0, gpu_w: 0, base_system_w: 0 } }
 * - Jika minimal 1 komponen terpilih:
 *   cpu_w = cpu ? cpu.specs.tdp_w : 0
 *   gpu_w = gpu ? gpu.specs.tgp_w : 0
 *   base_system_w = BASE_SYSTEM_WATTS (100)
 *   estimated_w = cpu_w + gpu_w + base_system_w
 *   recommended_psu_w = nilai terkecil di STANDARD_PSU_WATTAGES yang >= estimated_w * PSU_HEADROOM_MULTIPLIER
 *                       (jika melebihi nilai terbesar di array, bulatkan ke atas kelipatan 100W)
 *
 * @param {Build} build
 * @param {ComponentDB | Component[]} db
 * @returns {{
 *   estimated_w: number,
 *   recommended_psu_w: number,
 *   breakdown: { cpu_w: number, gpu_w: number, base_system_w: number }
 * }}
 */
export function estimatePower(build, db);
```

### 4.3 `js/logic/compatibility.js`

#### `checkCompatibility(build, db)`
```js
/**
 * Mengecek 10 aturan kompatibilitas.
 * Hanya mengecek pasangan yang kedua sisinya sudah dipilih (kecuali aturan 10 untuk CPU tanpa iGPU saat GPU belum dipilih).
 * Bagian yang belum dipilih tidak boleh menimbulkan error.
 *
 * @param {Build} build
 * @param {ComponentDB | Component[]} db
 * @returns {{
 *   issues: Array<{
 *     id: string,
 *     severity: "error" | "warning",
 *     parts: string[],
 *     message: string
 *   }>
 * }}
 */
export function checkCompatibility(build, db);
```

Daftar 10 aturan & ID issue kanonis:
1. **`cpu-motherboard-socket`** (`error`): `cpu.specs.socket !== motherboard.specs.socket`. `parts: [cpu.id, motherboard.id]`.
2. **`ram-motherboard-type`** (`error`): `ram.specs.type !== motherboard.specs.memory_type`. `parts: [ram.id, motherboard.id]`.
3. **`ram-motherboard-slots`** (`error`) & **`ram-motherboard-capacity`** (`error`):
   - `ram.specs.modules > motherboard.specs.memory_slots`
   - `ram.specs.capacity_gb > motherboard.specs.max_memory_gb`
   - `parts: [ram.id, motherboard.id]`.
4. **`motherboard-case-form-factor`** (`error`): `!caseComp.specs.form_factors_supported.includes(motherboard.specs.form_factor)`. `parts: [motherboard.id, caseComp.id]`.
5. **`gpu-case-length`** (`error`): `gpu.specs.length_mm > caseComp.specs.max_gpu_length_mm`. `parts: [gpu.id, caseComp.id]`.
6. **`cooler-cpu-socket`** (`error`): `!cooler.specs.sockets_supported.includes(cpu.specs.socket)`. `parts: [cooler.id, cpu.id]`.
7. **`cooler-case-height`** (`error`): hanya jika `cooler.specs.type === "air"` dan `typeof cooler.specs.height_mm === "number"` dan `cooler.specs.height_mm > caseComp.specs.max_cooler_height_mm`. `parts: [cooler.id, caseComp.id]`.
8. **`storage-motherboard-m2`** (`error`): jumlah item di `build.storage` dengan `specs.interface === "M.2"` melebihi `motherboard.specs.m2_slots`. `parts: [motherboard.id, ...m2StorageIds]`.
9. **`psu-wattage-insufficient`** (`error`) / **`psu-wattage-low-headroom`** (`warning`):
   - Cek hanya jika `psu` terpilih dan `estimated_w > 0`.
   - Jika `psu.specs.wattage < estimated_w` -> `severity: "error"`.
   - Else jika `psu.specs.wattage < recommended_psu_w` -> `severity: "warning"`.
   - `parts`: `[psu.id, ...(cpu ? [cpu.id] : []), ...(gpu ? [gpu.id] : [])]`.
10. **`cpu-no-igpu-no-gpu`** (`warning`): jika `cpu` terpilih, `cpu.specs.has_igpu === false`, dan `!gpu`. `parts: [cpu.id]`. Pesan menjelaskan bahwa PC belum punya output tampilan video tanpa kartu grafis (GPU).

Semua `message` harus dalam Bahasa Indonesia sederhana yang mudah dimengerti pemula dan menyebut nilai/detail relevan (mis. socket, ukuran mm, jumlah slot, watt).

#### `filterCompatibleOptions(category, build, db, options?)`
```js
/**
 * Mengembalikan seluruh komponen pada kategori tertentu beserta status kompatibilitasnya
 * terhadap pilihan yang sudah ada di `build`.
 *
 * - Untuk kategori tunggal: mensimulasikan `{ ...build, [category]: component.id }`.
 * - Untuk "storage":
 *   - Jika `options?.replaceIndex` diberikan (0..build.storage.length-1), mensimulasikan penggantian item pada indeks tersebut.
 *   - Jika tidak dan `build.storage.length >= MAX_STORAGE_ITEMS`, menandai `compatible: false` dengan alasan maksimal 3 penyimpanan.
 *   - Jika tidak, mensimulasikan penambahan `[...build.storage, component.id]`.
 * - Hanya issue dengan `severity === "error"` yang melibatkan `component.id` (atau melanggar batas slot) yang membuat `compatible: false`.
 * - Issue dengan `severity === "warning"` yang melibatkan `component.id` TIDAK membuat `compatible: false`, namun boleh dikembalikan di `warnings: string[]`.
 *
 * @param {string} category
 * @param {Build} build
 * @param {ComponentDB | Component[]} db
 * @param {{ replaceIndex?: number }} [options]
 * @returns {Array<{
 *   component: Component,
 *   compatible: boolean,
 *   reasons: string[],
 *   warnings: string[]
 * }>}
 */
export function filterCompatibleOptions(category, build, db, options);
```

### 4.4 `js/logic/fps.js` (Kalkulator Estimasi FPS - Modul Murni)

```js
export const FPS_RESOLUTIONS = ["1080p", "1440p", "4k"];
export const FPS_QUALITIES = ["low", "medium", "high", "ultra"];
export const FPS_GAMES = [
  // 16 game populer (8 esports + 8 aaa):
  // Esports (8): valorant, cs2, fortnite, apex-legends, rainbow-six-siege-x, dota-2, overwatch-2, pubg
  // AAA (8): gta-v, rdr2, cyberpunk-2077, black-myth-wukong, forza-horizon-5, elden-ring, monster-hunter-wilds, alan-wake-2
];

/**
 * Mengecek apakah build sudah memiliki minimal CPU + grafis (GPU atau CPU dengan iGPU)
 * untuk menghitung estimasi FPS.
 * @param {Build} build
 * @param {ComponentDB | Component[]} db
 * @returns {{ ready: boolean, reason: string | null, mode: "gpu" | "igpu" | null }}
 */
export function canCalculateFps(build, db);

/**
 * Memperkirakan FPS gaming berdasarkan hierarki benchmark relatif GPU & CPU (TechPowerUp / Tom's Hardware).
 * @param {Build} build
 * @param {ComponentDB | Component[]} db
 * @param {{ resolution?: "1080p" | "1440p" | "4k", quality?: "low" | "medium" | "high" | "ultra" }} [options]
 * @returns {{
 *   ready: boolean,
 *   reason: string | null,
 *   mode: "gpu" | "igpu" | null,
 *   cpuName: string | null,
 *   gpuName: string | null,
 *   ramSummary: string | null,
 *   resolution: string,
 *   quality: string,
 *   gpuScore: number,
 *   cpuScore: number,
 *   averageFps: number,
 *   tierId: "competitive" | "ultra-smooth" | "smooth" | "playable" | "upgrade",
 *   bottleneck: "balanced" | "gpu-bound" | "cpu-bound",
 *   vramWarning: boolean,
 *   games: Array<{
 *     id: string,
 *     title: string,
 *     genre: "esports" | "aaa",
 *     avgFps: number,
 *     low1Fps: number,
 *     rating: "competitive" | "ultra-smooth" | "smooth" | "playable" | "upgrade"
 *   }>
 * }}
 */
export function estimateFps(build, db, options);
```

### 4.5 `js/logic/airflow.js` (Estimasi Aliran Udara Casing - Modul Murni)

```js
export const AIRFLOW_RATINGS = Object.freeze(["great", "okay", "tight"]);

/**
 * Menghitung volume eksterior casing dalam liter (dibulatkan 1 desimal) dari
 * (height_mm * width_mm * depth_mm) / 1_000_000.
 * Mengembalikan null bila dimensi tidak lengkap atau tidak positif.
 * @param {Component | null | undefined} caseComp
 * @returns {number | null}
 */
export function calculateCaseVolumeLiters(caseComp);

/**
 * Menghitung estimasi skor aliran udara (0..100) dan rating ("great" | "okay" | "tight")
 * dari tipe front_panel, jumlah fan_slots, volume casing, serta margin ruang bebas GPU dan cooler.
 *
 * - Bila casing belum dipilih atau tidak valid:
 *   {
 *     hasCase: false, score: null, rating: null, frontPanel: null, fanSlots: null,
 *     totalFanSlots: 0, volumeLiters: null, gpuMarginMm: null, coolerMarginMm: null,
 *     factors: { panelScore: 0, fanScore: 0, volumeScore: 0, clearancePenalty: 0 }
 *   }
 * - Rumus skor (0..100):
 *   - panelScore: "mesh" = 42, "glass" = 24, "solid" = 16
 *   - fanScore: min(34, totalFanSlots * 5 + (front >= 2 ? 4 : 0))
 *   - volumeScore: >=42L -> 24, >=30L -> 19, >=18L -> 13, lainnya -> 7
 *   - clearancePenalty:
 *     - GPU (max_gpu_length_mm - gpu.specs.length_mm): <0 -> +18, <20 -> +12, <40 -> +6, else 0
 *     - Air cooler (max_cooler_height_mm - cooler.specs.height_mm): <0 -> +14, <8 -> +9, <16 -> +4, else 0
 *     - AIO cooler: coolerMarginMm = null, +6 bila fanSlots.top < 2 && fanSlots.front < 2
 *   - score = clamp(round(panelScore + fanScore + volumeScore - clearancePenalty), 0, 100)
 *   - rating: score >= 70 -> "great", score >= 45 -> "okay", lainnya -> "tight"
 *
 * @param {Build} build
 * @param {ComponentDB | Component[]} db
 * @returns {{
 *   hasCase: boolean,
 *   score: number | null,
 *   rating: "great" | "okay" | "tight" | null,
 *   frontPanel: "mesh" | "glass" | "solid" | null,
 *   fanSlots: { front: number, top: number, rear: number } | null,
 *   totalFanSlots: number,
 *   volumeLiters: number | null,
 *   gpuMarginMm: number | null,
 *   coolerMarginMm: number | null,
 *   factors: { panelScore: number, fanScore: number, volumeScore: number, clearancePenalty: number }
 * }}
 */
export function estimateAirflow(build, db);
```

---

## 5. Kontrak Modul `js/share/` (`@share`)

Semua file di `js/share/` adalah ES module murni (tanpa akses DOM).

### 5.1 `js/share/buildCodec.js`

Format hash URL: `#build=<encoded>` (tanpa query string `?`, hanya berisi id komponen).
Contoh payload terenkode (ringkas, deterministik, URL-safe):
`cpu:cpu-amd-ryzen-5-5600;mb:mb-msi-b550m-pro-vdh;sto:sto-wd-sn580-1tb,sto-seagate-1tb`

Ekspor wajib:
```js
/**
 * Mengubah objek build menjadi string kode ringkas yang hanya berisi id komponen.
 * Mengembalikan "" jika build kosong.
 * @param {Build} build
 * @returns {string}
 */
export function encodeBuild(build);

/**
 * Mengubah string kode (atau hash "#build=..." / URL penuh dengan "#build=...")
 * kembali menjadi objek Build yang valid berdasarkan `db`.
 * - ID tidak dikenal, kategori tidak cocok, atau string rusak diabaikan tanpa error/crash.
 * - Storage dibatasi maksimal 3 item valid.
 * @param {string} input
 * @param {ComponentDB | Component[]} db
 * @returns {Build}
 */
export function decodeBuild(input, db);

/**
 * Menghasilkan string hash siap pakai, mis. "#build=..." atau "" jika build kosong.
 * @param {Build} build
 * @returns {string}
 */
export function buildToHash(build);

/**
 * Mengekstrak bagian payload dari window.location.hash (atau string hash apapun).
 * Mengembalikan "" jika bukan format #build=...
 * @param {string} hash
 * @returns {string}
 */
export function extractBuildFromHash(hash);
```

### 5.2 `js/share/storage.js`

Menggunakan `globalThis.localStorage` secara aman di dalam `try/catch`. Semua fungsi menerima parameter opsional `storageOverride` di posisi terakhir untuk memudahkan pengujian unit di Node.

Ekspor wajib:
```js
export const STORAGE_KEY = "pcbuilder_id_saved_builds_v1";

/**
 * Menyimpan build bernama ke localStorage. Nama kosong ditolak dengan ok: false.
 * Jika nama sudah ada, entri lama diperbarui.
 * @param {string} name
 * @param {Build} build
 * @param {Storage} [storageOverride]
 * @returns {{ ok: boolean, error: string | null, builds: Array<{ name: string, build: Build, updatedAt: string }> }}
 */
export function saveBuild(name, build, storageOverride);

/**
 * Memuat daftar build tersimpan. Mengembalikan [] jika kosong, rusak, atau storage gagal diakses.
 * @param {Storage} [storageOverride]
 * @returns {Array<{ name: string, build: Build, updatedAt: string }>}
 */
export function loadBuilds(storageOverride);

/**
 * Menghapus build berdasarkan nama.
 * @param {string} name
 * @param {Storage} [storageOverride]
 * @returns {{ ok: boolean, error: string | null, builds: Array<{ name: string, build: Build, updatedAt: string }> }}
 */
export function deleteBuild(name, storageOverride);
```

---

## 6. Kontrak UI & Shell HTML (`index.html` & `@ui` - aPart City v3.0)

### 6.1 Mount Points di `index.html`
`index.html` menggunakan default `<html lang="id" data-theme="light" data-accent="cyan" data-density="comfortable">`, favicon monogram minimal `aP` (ikon lama CPU-chip dihapus), skrip inline anti-FOUC (`pcbuilder_id_prefs_v1`), serta memuat aset cache-busted v3.0:
- `./css/base.css?v=3.0`
- `./css/theme.css?v=3.0`
- `./css/components.css?v=3.0`
- `<script type="module" src="./js/main.js?v=3.0"></script>`

Elemen landmark yang tersedia di `index.html`:
- `.side-rail--left` & `.side-rail--right` (`<aside aria-hidden="true">`) - Rel dekoratif hardware di margin kiri/kanan pada layar desktop lebar (`>= 1440px`, non-interaktif, tanpa overflow).
- `#app-header` (`<header>`) - Header atas dengan wordmark tipografis `aPart City` + `v3.0` (tanpa ikon CPU-chip lama), navigasi 2 jendela (`PC Builder` | `FPS Calculator`), tombol bahasa `ID|EN`, tombol **Build Tersimpan**, dan tombol **Tab Pengaturan (Ikon Gear)**.
- `#active-build-window` (`<section>`) - **Bar Status Rakitan Aktif** terpisah tepat di bawah `#app-header` dan di atas `#app-banner` (dikelola `js/ui/activeBuildBar.js`), menampilkan asal rakitan (`empty` / `preset` / `saved` / `shared` / `custom`), nama rakitan aktif, indikator perubahan belum disimpan (`dirty`), progres slot, serta tombol cepat Simpan/Kelola pada kedua jendela utama.
- `#app-banner` (`<div>`) - Kosong pada operasi normal; hanya menampilkan pemberitahuan fallback kritis bila `data/components.json` gagal dimuat.
- `#app-main` (`<main>`) - Menampung jendela aktif: **PC Builder** (layout 2 kolom desktop / bertumpuk mobile berisi 3-Tier Hardware Workbench 8 slot + panel ringkasan, telemetri daya, dan skema casing interaktif hover/fokus) atau **FPS Calculator** 16 game (8 Esports termasuk `rainbow-six-siege-x` + 8 AAA) dengan filter genre (`All (16)` / `Esports (8)` / `AAA (8)`).
- `#app-footer` (`<footer>`) - Catatan perkiraan kasar daya, harga referensi Tokopedia Indonesia, dan estimasi FPS.
- `#drawer-root` - **Slide-Over Catalog Drawer** dengan latar belakang buram (`backdrop-filter: blur`).
- `#model3d-root` - **Overlay Model 3D Casing Tier 04 & Airflow** terpisah (`js/ui/model3dOverlay.js` + `js/ui/pcModel3d.js`) dengan latar buram, geometri pure-CSS `preserve-3d` akurat untuk seluruh 26 casing (8 arketipe) + siluet fallback netral, panel samping berengsel, toggle aliran udara intake/exhaust SVG 3D + legenda, serta kontrol drag & keyboard (`Arrow`, `g`/`G`, `a`/`A`, `0`/`Home`).
- `#settings-root` - **Tab Pengaturan Penuh (Ikon Gear)** dengan latar belakang buram (`backdrop-filter: blur`), mencakup tema **Warm Studio Light** (default) & **Warm Obsidian Dark**, 4 aksen, kepadatan, bahasa `ID / EN`, tampilan harga, **toggle peringatan CPU tanpa iGPU (`showIgpuWarning`)**, dan **toggle deskripsi pengenalan komponen (`showComponentDescriptions`)**.
- `#showcase-root` - **Tab Saved Build Showcase** dengan latar belakang buram (`backdrop-filter: blur`), menampilkan seluruh komponen rakitan tersimpan dengan ilustrasi hardware/foto lokal, salin daftar belanja teks, tombol pencarian toko (**Tokopedia**, **Shopee**, **Blibli**), serta tombol buka Model 3D.
- `#modal-root` - Dialog Simpan/Kelola/Impor Build (`apart-city-builds.json`), Konfirmasi Reset, dan Salin Tautan Cadangan dengan latar buram.
- `#toast-root` - Notifikasi umpan balik bubble pojok kanan bawah.

### 6.2 Persyaratan Wajib `@ui` (v3.0 - aPart City Studio Workbench)
- Memuat `./data/components.json` lewat `fetch('./data/components.json')` (fallback `js/ui/stubData.js` hanya bila fetch gagal) dan `./assets/parts/manifest.json` saat boot untuk pendaftaran slot foto lokal via `setPartPhotoManifest()`.
- **Visual Direction (`docs/DESIGN.md`):**
  - Default **Warm Studio Light** (`data-theme="light"`, `#F6F3EE` canvas, `#FFFDF9` surface, `#EFEAE1` recessed slot) dan opsi **Warm Obsidian Dark** (`data-theme="dark"`, `#121110` canvas, `#1B1917` surface, `#151311` recessed slot), keduanya mendukung **4 warna aksen tunggal** (`data-accent="cyan|crimson|emerald|amber"`) berstandar **WCAG 2.1 AA** dan **kepadatan** (`data-density="comfortable|compact"`).
  - Seluruh komponen di `css/base.css`, `css/components.css`, `js/ui/partArt.js`, dan `js/ui/pcModel3d.js` wajib memakai semantic CSS tokens (`var(...)`), **tanpa raw hex** di luar `css/theme.css`.
  - Patuhi `antislop` & `antislop-ui` (Mode DURING): tanpa em dash (`U+2014`) dan tanpa emoji dekoratif di teks UI, tanpa decorative colored left stripe, tanpa `backdrop-filter` pada `#app-header` atau `#active-build-window`, tanpa `innerHTML`, seluruh tombol & kontrol interaktif memenuhi target sentuh `>= 44px` di mobile (`375x812` zero horizontal overflow), mendukung `prefers-reduced-motion: reduce`, dan update DOM menjaga posisi scroll serta fokus halaman utama.
- **Bespoke Offline SVG Hardware Art & Slot Foto Lokal (`js/ui/partArt.js`):**
  - Merender ilustrasi SVG native (`viewBox="0 0 120 80"`, `document.createElementNS`) berbasis spesifikasi untuk seluruh 8 kategori komponen dan 26 siluet casing di Build Slots, Catalog Drawer, dan Saved Build Showcase.
  - Menerima foto lokal aman khusus di bawah `assets/parts/` (`.webp`, `.png`, `.jpg`, `.jpeg`) dengan kontainer `3:2` zero-CLS (`96x64`, `72x48`, `60x40`) dan menghapus `<img>` secara instan (`img.remove()`) bila gagal dimuat agar ilustrasi SVG tetap tampil utuh.
- **Unified Single-Window Scroll + Slide-Over Drawer:**
  - Semua 8 kategori (`CPU`, `Motherboard`, `RAM`, `GPU`, `Storage (0-3)`, `PSU`, `Casing`, `Cooler`) tampil berurutan dalam **satu jendela panjang yang dapat di-scroll** (3-Tier Hardware Workbench).
  - Mengklik kotak komponen tertentu membuka **Slide-Over Drawer** di `#drawer-root` berisi pencarian teks tanpa kehilangan fokus, filter cepat spesifik kategori + merek, toggle `Hanya Kompatibel`, urutan non-harga, serta toggle **Kunci Kompatibel Otomatis** vs **Mode Bebas / Ahli**.
- **Personalisasi & Persistensi (kunci `localStorage` dipertahankan dalam `try/catch`):**
  - Preferensi disimpan pada `pcbuilder_id_prefs_v1` (`js/ui/prefs.js`, `DEFAULT_PREFS.theme === "light"`, `priceMode === "idr"` dengan opsi `off | idr | usd`, `lang === "id"` dengan dukungan penuh `en`).
  - Rakitan tersimpan tetap menggunakan `pcbuilder_id_saved_builds_v1` (`js/share/storage.js`) dengan manajer Simpan, Muat, Ganti Nama, Duplikat, Hapus, serta Ekspor/Impor JSON (`apart-city-builds.json`).
  - **Starter Presets 1-Klik**: Esports 1080p, Gaming 1440p, Workstation & Editing, dan Mini-ITX Ringkas (ID terverifikasi dari `data/components.json`).
- **Panel Ringkasan, Telemetri & Hash URL:**
  - Progres slot (`X/8`), **PSU Wattage Headroom Bar** visual (berlabel perkiraan kasar), rekomendasi PSU, daftar masalah kompatibilitas dengan **teks label + ikon SVG**, tombol Simpan Build, Salin Link (`#build=...` dengan Clipboard API + fallback), dan Reset.
  - Muat otomatis dari `#build=...` saat dibuka dan saat `hashchange` via `decodeBuild`.
  - **Dilarang** menduplikasi aturan kompatibilitas, rumus estimasi daya, rumus FPS, atau rumus skor aliran udara di `js/ui/*` atau `js/main.js` - wajib memanggil `checkCompatibility`, `filterCompatibleOptions`, `estimatePower`, `canCalculateFps`, `estimateFps`, `calculateCaseVolumeLiters`, dan `estimateAirflow` dari `js/logic/*`.
