/**
 * Estimasi skor aliran udara (airflow) casing PC berdasarkan spesifikasi fisik,
 * panel depan, jumlah slot kipas, volume, serta ruang bebas GPU dan cooler.
 * Modul murni ES module tanpa ketergantungan DOM atau browser.
 */

export const AIRFLOW_RATINGS = Object.freeze(["great", "okay", "tight"]);

const PANEL_SCORES = Object.freeze({
  mesh: 42,
  glass: 24,
  solid: 16
});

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
 * Mencari komponen valid untuk kategori tertentu.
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
 * Memeriksa apakah nilai adalah angka terhingga yang bernilai positif.
 * @param {unknown} value
 * @returns {boolean}
 */
function isPositiveNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * Memastikan jumlah slot kipas berupa bilangan bulat non-negatif.
 * @param {unknown} value
 * @returns {number}
 */
function toSafeFanCount(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

/**
 * Membatasi nilai angka dalam rentang [min, max].
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Menghitung volume eksterior casing dalam liter (dibulatkan 1 desimal) dari dimensi mm.
 * Mengembalikan `null` jika dimensi tidak lengkap atau tidak valid.
 * @param {object | null | undefined} caseComp
 * @returns {number | null}
 */
export function calculateCaseVolumeLiters(caseComp) {
  if (!caseComp || typeof caseComp !== "object") {
    return null;
  }
  const specs =
    caseComp.specs && typeof caseComp.specs === "object"
      ? caseComp.specs
      : caseComp;
  const heightMm = specs.height_mm;
  const widthMm = specs.width_mm;
  const depthMm = specs.depth_mm;

  if (
    !isPositiveNumber(heightMm) ||
    !isPositiveNumber(widthMm) ||
    !isPositiveNumber(depthMm)
  ) {
    return null;
  }

  const liters = (heightMm * widthMm * depthMm) / 1000000;
  return Math.round(liters * 10) / 10;
}

/**
 * Menghitung estimasi skor aliran udara (0..100) dan rating ("great" | "okay" | "tight")
 * untuk casing yang dipilih pada `build`.
 *
 * Faktor penilaian:
 * - panelScore: mesh=42, glass=24, solid=16
 * - fanScore: min(34, totalFanSlots * 5 + (front >= 2 ? 4 : 0))
 * - volumeScore: >=42L -> 24, >=30L -> 19, >=18L -> 13, selain itu -> 7
 * - clearancePenalty:
 *   - GPU margin (max_gpu_length_mm - length_mm): <0 -> +18, <20 -> +12, <40 -> +6, else 0
 *   - Air cooler margin (max_cooler_height_mm - height_mm): <0 -> +14, <8 -> +9, <16 -> +4, else 0
 *   - AIO cooler: coolerMarginMm = null, +6 jika fanSlots.top < 2 && fanSlots.front < 2
 * - score = clamp(round(panelScore + fanScore + volumeScore - clearancePenalty), 0, 100)
 * - rating: >=70 -> "great", >=45 -> "okay", <45 -> "tight"
 *
 * @param {object | null | undefined} build
 * @param {{ components?: Array<object> } | Array<object> | null | undefined} db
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
 *   factors: {
 *     panelScore: number,
 *     fanScore: number,
 *     volumeScore: number,
 *     clearancePenalty: number
 *   }
 * }}
 */
export function estimateAirflow(build, db) {
  const safeBuild = build && typeof build === "object" ? build : {};
  const index = buildComponentIndex(getComponentsList(db));
  const caseComp = resolveCategoryComponent(index, safeBuild.case, "case");

  if (!caseComp) {
    return {
      hasCase: false,
      score: null,
      rating: null,
      frontPanel: null,
      fanSlots: null,
      totalFanSlots: 0,
      volumeLiters: null,
      gpuMarginMm: null,
      coolerMarginMm: null,
      factors: {
        panelScore: 0,
        fanScore: 0,
        volumeScore: 0,
        clearancePenalty: 0
      }
    };
  }

  const specs =
    caseComp.specs && typeof caseComp.specs === "object" ? caseComp.specs : {};
  const rawPanel = specs.front_panel;
  const frontPanel =
    rawPanel === "mesh" || rawPanel === "glass" || rawPanel === "solid"
      ? rawPanel
      : null;

  const panelScore = frontPanel ? PANEL_SCORES[frontPanel] : PANEL_SCORES.glass;

  const rawSlots =
    specs.fan_slots && typeof specs.fan_slots === "object"
      ? specs.fan_slots
      : {};
  const fanSlots = {
    front: toSafeFanCount(rawSlots.front),
    top: toSafeFanCount(rawSlots.top),
    rear: toSafeFanCount(rawSlots.rear)
  };
  const totalFanSlots = fanSlots.front + fanSlots.top + fanSlots.rear;
  const fanScore = Math.min(
    34,
    totalFanSlots * 5 + (fanSlots.front >= 2 ? 4 : 0)
  );

  const volumeLiters = calculateCaseVolumeLiters(caseComp);
  const volumeScore =
    typeof volumeLiters === "number"
      ? volumeLiters >= 42
        ? 24
        : volumeLiters >= 30
          ? 19
          : volumeLiters >= 18
            ? 13
            : 7
      : 7;

  const gpu = resolveCategoryComponent(index, safeBuild.gpu, "gpu");
  const cooler = resolveCategoryComponent(index, safeBuild.cooler, "cooler");

  let gpuMarginMm = null;
  let coolerMarginMm = null;
  let clearancePenalty = 0;

  if (
    gpu &&
    isPositiveNumber(gpu.specs?.length_mm) &&
    isPositiveNumber(specs.max_gpu_length_mm)
  ) {
    gpuMarginMm = specs.max_gpu_length_mm - gpu.specs.length_mm;
    if (gpuMarginMm < 0) {
      clearancePenalty += 18;
    } else if (gpuMarginMm < 20) {
      clearancePenalty += 12;
    } else if (gpuMarginMm < 40) {
      clearancePenalty += 6;
    }
  }

  if (cooler) {
    if (
      cooler.specs?.type === "air" &&
      isPositiveNumber(cooler.specs?.height_mm) &&
      isPositiveNumber(specs.max_cooler_height_mm)
    ) {
      coolerMarginMm = specs.max_cooler_height_mm - cooler.specs.height_mm;
      if (coolerMarginMm < 0) {
        clearancePenalty += 14;
      } else if (coolerMarginMm < 8) {
        clearancePenalty += 9;
      } else if (coolerMarginMm < 16) {
        clearancePenalty += 4;
      }
    } else if (cooler.specs?.type === "aio") {
      coolerMarginMm = null;
      if (fanSlots.top < 2 && fanSlots.front < 2) {
        clearancePenalty += 6;
      }
    }
  }

  const score = clamp(
    Math.round(panelScore + fanScore + volumeScore - clearancePenalty),
    0,
    100
  );
  const rating = score >= 70 ? "great" : score >= 45 ? "okay" : "tight";

  return {
    hasCase: true,
    score,
    rating,
    frontPanel,
    fanSlots,
    totalFanSlots,
    volumeLiters,
    gpuMarginMm,
    coolerMarginMm,
    factors: {
      panelScore,
      fanScore,
      volumeScore,
      clearancePenalty
    }
  };
}
