/**
 * Kalkulator estimasi FPS gaming berbasis hierarki benchmark relatif GPU & CPU
 * (mengacu referensi TechPowerUp / Tom's Hardware, baseline RTX 4060 = 100 & Ryzen 5 5600 = 100).
 * Modul murni ES module tanpa ketergantungan DOM atau lingkungan browser.
 */

export const FPS_RESOLUTIONS = ["1080p", "1440p", "4k"];
export const FPS_QUALITIES = ["low", "medium", "high", "ultra"];

export const FPS_GAMES = [
  { id: "valorant", title: "Valorant", genre: "esports" },
  { id: "cs2", title: "Counter-Strike 2", genre: "esports" },
  { id: "fortnite", title: "Fortnite", genre: "esports" },
  { id: "apex-legends", title: "Apex Legends", genre: "esports" },
  { id: "rainbow-six-siege-x", title: "Rainbow Six Siege X", genre: "esports" },
  { id: "dota-2", title: "Dota 2", genre: "esports" },
  { id: "overwatch-2", title: "Overwatch 2", genre: "esports" },
  { id: "pubg", title: "PUBG: Battlegrounds", genre: "esports" },
  { id: "gta-v", title: "GTA V Enhanced", genre: "aaa" },
  { id: "rdr2", title: "Red Dead Redemption 2", genre: "aaa" },
  { id: "cyberpunk-2077", title: "Cyberpunk 2077", genre: "aaa" },
  { id: "black-myth-wukong", title: "Black Myth: Wukong", genre: "aaa" },
  { id: "forza-horizon-5", title: "Forza Horizon 5", genre: "aaa" },
  { id: "elden-ring", title: "Elden Ring", genre: "aaa" },
  { id: "monster-hunter-wilds", title: "Monster Hunter Wilds", genre: "aaa" },
  { id: "alan-wake-2", title: "Alan Wake 2", genre: "aaa" }
];

/**
 * Profil baseline FPS untuk tiap game pada 1080p High dengan baseline GPU=100 & CPU=100.
 */
const GAME_PROFILES = {
  valorant: { gpuBase: 480, cpuBase: 330 },
  cs2: { gpuBase: 235, cpuBase: 265 },
  fortnite: { gpuBase: 148, cpuBase: 195 },
  "apex-legends": { gpuBase: 172, cpuBase: 215 },
  "rainbow-six-siege-x": { gpuBase: 265, cpuBase: 290 },
  "dota-2": { gpuBase: 250, cpuBase: 195 },
  "overwatch-2": { gpuBase: 270, cpuBase: 280 },
  pubg: { gpuBase: 158, cpuBase: 175 },
  "gta-v": { gpuBase: 115, cpuBase: 160 },
  rdr2: { gpuBase: 84, cpuBase: 155 },
  "cyberpunk-2077": { gpuBase: 78, cpuBase: 135 },
  "black-myth-wukong": { gpuBase: 62, cpuBase: 145 },
  "forza-horizon-5": { gpuBase: 112, cpuBase: 175 },
  "elden-ring": { gpuBase: 92, cpuBase: 148 },
  "monster-hunter-wilds": { gpuBase: 60, cpuBase: 118 },
  "alan-wake-2": { gpuBase: 54, cpuBase: 142 }
};

/**
 * Pengali resolusi & kualitas grafis terpisah untuk genre esports dan AAA.
 * Monoton menurun secara ketat: 1080p > 1440p > 4k dan low > medium > high > ultra.
 */
const RESOLUTION_SCALE = {
  esports: {
    "1080p": { gpu: 1.0, cpu: 1.0 },
    "1440p": { gpu: 0.76, cpu: 0.98 },
    "4k": { gpu: 0.48, cpu: 0.95 }
  },
  aaa: {
    "1080p": { gpu: 1.0, cpu: 1.0 },
    "1440p": { gpu: 0.71, cpu: 0.97 },
    "4k": { gpu: 0.42, cpu: 0.94 }
  }
};

const QUALITY_SCALE = {
  esports: {
    low: { gpu: 1.55, cpu: 1.18 },
    medium: { gpu: 1.24, cpu: 1.08 },
    high: { gpu: 1.0, cpu: 1.0 },
    ultra: { gpu: 0.82, cpu: 0.93 }
  },
  aaa: {
    low: { gpu: 1.65, cpu: 1.16 },
    medium: { gpu: 1.28, cpu: 1.07 },
    high: { gpu: 1.0, cpu: 1.0 },
    ultra: { gpu: 0.76, cpu: 0.92 }
  }
};

/**
 * Skor hierarki relatif GPU (baseline RTX 4060 = 100), mencakup seluruh 66 GPU katalog.
 * Varian VRAM berbeda ditangani melalui kunci `<chipset> <vram>gb` sebelum fallback `<chipset>`.
 */
const GPU_SCORES = {
  // Varian VRAM spesifik
  "rtx 3050 6gb": 56,
  "rtx 3050 8gb": 65,
  "rtx 3060 8gb": 84,
  "rtx 3060 12gb": 90,
  "rtx 4060 ti 8gb": 122,
  "rtx 4060 ti 16gb": 126,
  "rtx 5060 ti 8gb": 146,
  "rtx 5060 ti 16gb": 152,

  // NVIDIA GeForce GTX 700 / 900 (Legacy / Used)
  "gtx 750 ti": 14,
  "gtx 760": 18,
  "gtx 770": 22,
  "gtx 780": 27,
  "gtx 780 ti": 31,
  "gtx 950": 18,
  "gtx 960": 23,
  "gtx 970": 34,
  "gtx 980": 40,
  "gtx 980 ti": 50,

  // NVIDIA GeForce GTX / RTX
  "gtx 1050 ti": 26,
  "gtx 1650": 34,
  "gtx 1060": 36,
  "gtx 1070": 48,
  "gtx 1660 super": 54,
  "gtx 1660 ti": 56,
  "rtx 3050": 62,
  "rtx 2060": 64,
  "gtx 1080 ti": 74,
  "rtx 2060 super": 74,
  "rtx 2070 super": 88,
  "rtx 3060": 88,
  "rtx 4060": 100,
  "rtx 3060 ti": 112,
  "rtx 2080 ti": 116,
  "rtx 3070": 122,
  "rtx 4060 ti": 124,
  "rtx 3070 ti": 130,
  "rtx 5060": 130,
  "rtx 4070": 150,
  "rtx 5060 ti": 152,
  "rtx 3080": 154,
  "rtx 3080 ti": 168,
  "rtx 3090": 172,
  "rtx 4070 super": 172,
  "rtx 4070 ti": 184,
  "rtx 5070": 190,
  "rtx 4070 ti super": 198,
  "rtx 4080": 222,
  "rtx 5070 ti": 226,
  "rtx 4080 super": 228,
  "rtx 5080": 260,
  "rtx 4090": 295,
  "rtx 5090": 365,

  // AMD Radeon RX 400 (Legacy / Used)
  "rx 460": 17,
  "rx 470": 28,
  "rx 480": 34,

  // AMD Radeon RX
  "rx 570": 30,
  "rx 580": 35,
  "rx 6500 xt": 45,
  "rx 5600 xt": 66,
  "rx 5700 xt": 76,
  "rx 6600": 82,
  "rx 6600 xt": 96,
  "rx 6650 xt": 100,
  "rx 7600": 100,
  "rx 7600 xt": 104,
  "rx 6700 xt": 114,
  "rx 6750 xt": 120,
  "rx 7700 xt": 142,
  "rx 6800": 144,
  "rx 6800 xt": 164,
  "rx 7800 xt": 166,
  "rx 7900 gre": 180,
  "rx 6950 xt": 182,
  "rx 9070": 192,
  "rx 7900 xt": 208,
  "rx 9070 xt": 224,
  "rx 7900 xtx": 242,

  // Intel Arc
  "arc a380": 32,
  "arc a750": 94,
  "arc b570": 100,
  "arc a770": 102,
  "arc b580": 114,

  // Workstation / Professional Editing GPUs (NVIDIA Quadro, RTX Ada, AMD Radeon PRO)
  "quadro t1000": 38,
  "quadro rtx a2000": 72,
  "quadro rtx 4000": 88,
  "rtx 2000 ada": 96,
  "quadro rtx a4000": 116,
  "rtx 4000 ada": 162,
  "rtx 4500 ada": 192,
  "radeon pro w7800": 195
};

/**
 * Skor hierarki relatif CPU gaming (baseline Ryzen 5 5600 = 100), mencakup seluruh 65 CPU katalog.
 */
const CPU_SCORES = {
  // AMD AM4
  "ryzen 5 2600": 68,
  "ryzen 3 3100": 72,
  "ryzen 7 2700x": 74,
  "ryzen 5 4500": 78,
  "ryzen 5 3600": 84,
  "ryzen 5 3600x": 87,
  "ryzen 7 3700x": 90,
  "ryzen 5 5600g": 92,
  "ryzen 5 5500": 94,
  "ryzen 7 5700g": 96,
  "ryzen 5 5600": 100,
  "ryzen 5 5600x": 104,
  "ryzen 7 5700x": 108,
  "ryzen 7 5800x": 112,
  "ryzen 9 5900x": 116,
  "ryzen 9 5950x": 118,
  "ryzen 7 5700x3d": 136,
  "ryzen 7 5800x3d": 144,

  // AMD AM5
  "ryzen 5 7500f": 132,
  "ryzen 5 7600": 135,
  "ryzen 5 7600x": 138,
  "ryzen 7 7700": 140,
  "ryzen 9 7900": 142,
  "ryzen 7 7700x": 144,
  "ryzen 9 7900x": 146,
  "ryzen 5 9600x": 146,
  "ryzen 9 7950x": 150,
  "ryzen 7 9700x": 154,
  "ryzen 9 9900x": 156,
  "ryzen 5 7600x3d": 158,
  "ryzen 9 9950x": 160,
  "ryzen 7 7800x3d": 172,
  "ryzen 9 9900x3d": 184,
  "ryzen 7 9800x3d": 190,
  "ryzen 9 9950x3d": 192,

  // Intel LGA1151
  "core i5-8400": 66,
  "core i5-9400f": 70,
  "core i7-8700k": 82,
  "core i7-9700k": 88,
  "core i9-9900k": 92,

  // Intel LGA1200
  "core i3-10100f": 74,
  "core i5-10400": 86,
  "core i5-10400f": 86,
  "core i5-11400f": 94,
  "core i7-10700k": 96,
  "core i9-10900k": 102,
  "core i7-11700": 102,
  "core i7-11700k": 106,

  // Intel LGA1700
  "core i3-12100f": 98,
  "core i3-13100f": 102,
  "core i5-12400": 106,
  "core i5-12400f": 106,
  "core i5-12600k": 122,
  "core i5-13400f": 122,
  "core i5-14400f": 125,
  "core i7-12700k": 130,
  "core i9-12900k": 136,
  "core i5-13600k": 142,
  "core i5-14600k": 146,
  "core i7-14700f": 148,
  "core i7-13700k": 150,
  "core i7-14700k": 156,
  "core i9-13900k": 158,
  "core i9-14900k": 162,

  // Intel LGA1851
  "core ultra 5 245k": 138,
  "core ultra 7 265k": 148,
  "core ultra 9 285k": 154
};

/**
 * Menormalkan input `db` (objek `{ components }` atau array `Component[]`) menjadi array komponen.
 * @param {{ components?: Array<object> } | Array<object> | null | undefined} db
 * @returns {Array<object>}
 */
function getComponentsList(db) {
  if (Array.isArray(db)) {
    return db;
  }
  if (db && Array.isArray(db.components)) {
    return db.components;
  }
  return [];
}

/**
 * Membangun peta pencarian komponen berdasarkan `id`.
 * @param {Array<object>} components
 * @returns {Map<string, object>}
 */
function buildComponentIndex(components) {
  const index = new Map();
  for (const item of components) {
    if (item && typeof item.id === "string" && item.id.length > 0) {
      index.set(item.id, item);
    }
  }
  return index;
}

/**
 * Mengambil komponen valid dari indeks sesuai kategorinya.
 * @param {Map<string, object>} index
 * @param {unknown} id
 * @param {string} category
 * @returns {object | null}
 */
function resolveCategoryComponent(index, id, category) {
  if (typeof id !== "string" || id.length === 0) {
    return null;
  }
  const comp = index.get(id);
  if (!comp || comp.category !== category) {
    return null;
  }
  return comp;
}

/**
 * Menormalkan string kunci lookup menjadi huruf kecil dengan spasi tunggal.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeKey(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Membentuk nama komponen rapi untuk ringkasan UI.
 * @param {object} comp
 * @returns {string}
 */
function formatName(comp) {
  const parts = [];
  if (typeof comp?.brand === "string" && comp.brand.trim()) {
    parts.push(comp.brand.trim());
  }
  if (typeof comp?.name === "string" && comp.name.trim()) {
    parts.push(comp.name.trim());
  }
  return parts.length > 0 ? parts.join(" ") : String(comp?.id ?? "Komponen");
}

/**
 * Mengambil skor performa relatif GPU berdasarkan chipset dan VRAM.
 * @param {object} gpu
 * @returns {number}
 */
export function getGpuScore(gpu) {
  const chipsetKey = normalizeKey(gpu?.specs?.chipset);
  const vram =
    typeof gpu?.specs?.vram_gb === "number" && Number.isFinite(gpu.specs.vram_gb)
      ? gpu.specs.vram_gb
      : 0;

  if (chipsetKey && vram > 0) {
    const vramKey = `${chipsetKey} ${vram}gb`;
    if (GPU_SCORES[vramKey] !== undefined) {
      return GPU_SCORES[vramKey];
    }
  }

  if (chipsetKey && GPU_SCORES[chipsetKey] !== undefined) {
    return GPU_SCORES[chipsetKey];
  }

  // Fallback konservatif untuk GPU di luar tabel katalog (mis. fixture kustom)
  const tgp =
    typeof gpu?.specs?.tgp_w === "number" && Number.isFinite(gpu.specs.tgp_w)
      ? gpu.specs.tgp_w
      : 120;
  return Math.max(25, Math.min(365, Math.round(tgp * 0.52 + vram * 3)));
}

/**
 * Mengambil profil iGPU bawaan CPU ketika GPU diskrit tidak dipilih.
 * @param {object} cpu
 * @returns {{ score: number, label: string }}
 */
function getIgpuProfile(cpu) {
  const nameKey = normalizeKey(cpu?.name);
  if (nameKey.includes("5700g")) {
    return { score: 24, label: "AMD Radeon Vega 8 iGPU" };
  }
  if (nameKey.includes("5600g")) {
    return { score: 22, label: "AMD Radeon Vega 7 iGPU" };
  }
  if (nameKey.includes("core ultra")) {
    return { score: 22, label: "Intel Xe Graphics iGPU" };
  }
  if (normalizeKey(cpu?.brand) === "amd") {
    return { score: 18, label: "AMD Radeon Graphics iGPU" };
  }
  return { score: 18, label: "Intel UHD Graphics iGPU" };
}

/**
 * Mengambil skor performa gaming relatif CPU.
 * @param {object} cpu
 * @returns {number}
 */
export function getCpuScore(cpu) {
  const nameKey = normalizeKey(cpu?.name);
  if (nameKey && CPU_SCORES[nameKey] !== undefined) {
    return CPU_SCORES[nameKey];
  }

  // Fallback konservatif untuk CPU kustom di luar tabel katalog
  const cores =
    typeof cpu?.specs?.cores === "number" && Number.isFinite(cpu.specs.cores)
      ? cpu.specs.cores
      : 6;
  const socket = normalizeKey(cpu?.specs?.socket);
  const socketBase =
    socket === "am5" || socket === "lga1851"
      ? 115
      : socket === "lga1700"
        ? 100
        : 78;
  return Math.max(60, Math.min(185, Math.round(socketBase + cores * 3)));
}

/**
 * Menentukan rating / tierId performa berdasarkan angka FPS.
 * @param {number} fps
 * @returns {"competitive" | "ultra-smooth" | "smooth" | "playable" | "upgrade"}
 */
function classifyFpsTier(fps) {
  if (fps >= 240) {
    return "competitive";
  }
  if (fps >= 144) {
    return "ultra-smooth";
  }
  if (fps >= 60) {
    return "smooth";
  }
  if (fps >= 30) {
    return "playable";
  }
  return "upgrade";
}

/**
 * Menggabungkan batas FPS sisi GPU dan sisi CPU dengan smooth-minimum (p = 4)
 * agar hasil monoton terhadap kedua komponen dan realistis saat seimbang.
 * @param {number} gpuFps
 * @param {number} cpuFps
 * @returns {number}
 */
function combineGpuCpuFps(gpuFps, cpuFps) {
  const safeGpu = Math.max(1, gpuFps);
  const safeCpu = Math.max(1, cpuFps);
  const p = 4;
  return Math.pow(Math.pow(safeGpu, -p) + Math.pow(safeCpu, -p), -1 / p);
}

/**
 * Menghitung penalti VRAM monoton untuk game AAA pada resolusi/kualitas tinggi.
 * @param {"esports" | "aaa"} genre
 * @param {"gpu" | "igpu"} mode
 * @param {number} vramGb
 * @param {"1080p" | "1440p" | "4k"} resolution
 * @param {"low" | "medium" | "high" | "ultra"} quality
 * @returns {number}
 */
function getVramMultiplier(genre, mode, vramGb, resolution, quality) {
  if (genre !== "aaa") {
    return 1.0;
  }

  const effectiveVram = mode === "igpu" ? 2 : vramGb;

  if (effectiveVram <= 4) {
    if (resolution === "4k") {
      return quality === "ultra" ? 0.62 : quality === "high" ? 0.72 : 0.85;
    }
    if (resolution === "1440p") {
      return quality === "ultra" ? 0.72 : quality === "high" ? 0.82 : 0.92;
    }
    return quality === "ultra" ? 0.84 : quality === "high" ? 0.92 : 1.0;
  }

  if (effectiveVram <= 8) {
    if (resolution === "4k") {
      return quality === "ultra" ? 0.72 : quality === "high" ? 0.82 : 0.95;
    }
    if (resolution === "1440p") {
      return quality === "ultra" ? 0.84 : quality === "high" ? 0.92 : 1.0;
    }
    return 1.0;
  }

  if (effectiveVram < 12 && resolution === "4k" && quality === "ultra") {
    return 0.92;
  }

  return 1.0;
}

/**
 * Mengecek apakah build sudah memiliki minimal CPU + grafis (GPU atau CPU dengan iGPU)
 * untuk menghitung estimasi FPS.
 *
 * @param {object} build
 * @param {{ components?: Array<object> } | Array<object>} db
 * @returns {{ ready: boolean, reason: string | null, mode: "gpu" | "igpu" | null }}
 */
export function canCalculateFps(build, db) {
  const safeBuild = build && typeof build === "object" ? build : {};
  const index = buildComponentIndex(getComponentsList(db));

  const cpu = resolveCategoryComponent(index, safeBuild.cpu, "cpu");
  const gpu = resolveCategoryComponent(index, safeBuild.gpu, "gpu");

  if (!cpu) {
    return {
      ready: false,
      reason:
        "Pilih CPU dan GPU terlebih dahulu untuk menghitung estimasi FPS.",
      mode: null
    };
  }

  if (gpu) {
    return {
      ready: true,
      reason: null,
      mode: "gpu"
    };
  }

  if (cpu.specs?.has_igpu === true) {
    return {
      ready: true,
      reason: null,
      mode: "igpu"
    };
  }

  return {
    ready: false,
    reason:
      "Prosesor terpilih tidak memiliki iGPU bawaan. Pilih GPU terlebih dahulu untuk menghitung estimasi FPS.",
    mode: null
  };
}

/**
 * Memperkirakan FPS gaming berdasarkan hierarki benchmark relatif GPU & CPU
 * (referensi TechPowerUp / Tom's Hardware).
 *
 * @param {object} build
 * @param {{ components?: Array<object> } | Array<object>} db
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
export function estimateFps(build, db, options = {}) {
  const safeBuild = build && typeof build === "object" ? build : {};
  const resolution = FPS_RESOLUTIONS.includes(options?.resolution)
    ? options.resolution
    : "1080p";
  const quality = FPS_QUALITIES.includes(options?.quality)
    ? options.quality
    : "high";

  const components = getComponentsList(db);
  const index = buildComponentIndex(components);

  const cpu = resolveCategoryComponent(index, safeBuild.cpu, "cpu");
  const gpu = resolveCategoryComponent(index, safeBuild.gpu, "gpu");
  const ram = resolveCategoryComponent(index, safeBuild.ram, "ram");

  const ramSummary = ram
    ? `${ram.specs?.capacity_gb ?? ""}GB ${ram.specs?.type ?? ""}${ram.specs?.speed_mhz ? `-${ram.specs.speed_mhz}` : ""}`.trim()
    : null;

  const status = canCalculateFps(safeBuild, components);
  if (!status.ready) {
    return {
      ready: false,
      reason: status.reason,
      mode: null,
      cpuName: cpu ? formatName(cpu) : null,
      gpuName: gpu ? formatName(gpu) : null,
      ramSummary,
      resolution,
      quality,
      gpuScore: 0,
      cpuScore: 0,
      averageFps: 0,
      tierId: "upgrade",
      bottleneck: "balanced",
      vramWarning: false,
      games: []
    };
  }

  const cpuScore = getCpuScore(cpu);
  const igpuProfile = status.mode === "igpu" ? getIgpuProfile(cpu) : null;
  const gpuScore = status.mode === "gpu" ? getGpuScore(gpu) : igpuProfile.score;
  const vramGb =
    status.mode === "gpu" && typeof gpu?.specs?.vram_gb === "number"
      ? gpu.specs.vram_gb
      : 0;

  // Faktor RAM ringan: <16GB sedikit menahan performa CPU & 1% low; DDR5 memberi sedikit bonus CPU
  let ramCpuFactor = 1.0;
  let ramLowDelta = 0;
  if (ram) {
    const cap = ram.specs?.capacity_gb ?? 16;
    if (cap < 16) {
      ramCpuFactor = 0.94;
      ramLowDelta = -0.03;
    } else if (ram.specs?.type === "DDR5") {
      ramCpuFactor = 1.03;
    }
  }

  const isX3d = normalizeKey(cpu?.name).includes("x3d");
  const isHighRes = resolution === "1440p" || resolution === "4k";
  const isHighQual = quality === "high" || quality === "ultra";

  const vramWarning =
    (isHighRes && isHighQual && (status.mode === "igpu" || vramGb <= 8)) ||
    (resolution === "4k" && quality === "ultra" && vramGb < 12) ||
    (status.mode === "gpu" && vramGb <= 4 && isHighQual);

  const gpuPerfFactor = Math.pow(gpuScore / 100, 0.97);
  const cpuPerfFactor = Math.pow(cpuScore / 100, 0.95) * ramCpuFactor;

  const games = FPS_GAMES.map((game) => {
    const profile = GAME_PROFILES[game.id];
    const resScale = RESOLUTION_SCALE[game.genre][resolution];
    const qualScale = QUALITY_SCALE[game.genre][quality];
    const vramMult = getVramMultiplier(
      game.genre,
      status.mode,
      vramGb,
      resolution,
      quality
    );

    const gpuFps =
      profile.gpuBase * gpuPerfFactor * resScale.gpu * qualScale.gpu * vramMult;
    const cpuFps =
      profile.cpuBase * cpuPerfFactor * resScale.cpu * qualScale.cpu;

    const avgFps = Math.max(1, Math.round(combineGpuCpuFps(gpuFps, cpuFps)));

    let lowRatio = game.genre === "esports" ? 0.74 : 0.72;
    if (isX3d) {
      lowRatio += 0.03;
    }
    if (vramWarning && game.genre === "aaa") {
      lowRatio -= 0.04;
    }
    lowRatio += ramLowDelta;
    lowRatio = Math.max(0.68, Math.min(0.78, lowRatio));

    const low1Fps = Math.max(1, Math.min(avgFps, Math.round(avgFps * lowRatio)));

    return {
      id: game.id,
      title: game.title,
      genre: game.genre,
      avgFps,
      low1Fps,
      rating: classifyFpsTier(avgFps)
    };
  });

  const totalFps = games.reduce((sum, g) => sum + g.avgFps, 0);
  const averageFps = games.length > 0 ? Math.round(totalFps / games.length) : 0;
  const tierId = classifyFpsTier(averageFps);

  // Deteksi keseimbangan CPU vs GPU mempertimbangkan resolusi & kualitas grafis aktif
  const avgResGpu =
    (RESOLUTION_SCALE.esports[resolution].gpu +
      RESOLUTION_SCALE.aaa[resolution].gpu) /
    2;
  const avgResCpu =
    (RESOLUTION_SCALE.esports[resolution].cpu +
      RESOLUTION_SCALE.aaa[resolution].cpu) /
    2;
  const avgQualGpu =
    (QUALITY_SCALE.esports[quality].gpu + QUALITY_SCALE.aaa[quality].gpu) / 2;
  const avgQualCpu =
    (QUALITY_SCALE.esports[quality].cpu + QUALITY_SCALE.aaa[quality].cpu) / 2;

  const effectiveRatio =
    (gpuScore * avgResGpu * avgQualGpu) /
    Math.max(1, cpuScore * ramCpuFactor * avgResCpu * avgQualCpu);

  let bottleneck = "balanced";
  if (effectiveRatio >= 1.35) {
    bottleneck = "cpu-bound";
  } else if (effectiveRatio <= 0.65) {
    bottleneck = "gpu-bound";
  }

  return {
    ready: true,
    reason: null,
    mode: status.mode,
    cpuName: formatName(cpu),
    gpuName: status.mode === "gpu" ? formatName(gpu) : igpuProfile.label,
    ramSummary,
    resolution,
    quality,
    gpuScore,
    cpuScore,
    averageFps,
    tierId,
    bottleneck,
    vramWarning,
    games
  };
}
