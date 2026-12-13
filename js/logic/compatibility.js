/**
 * Mesin pengecekan kompatibilitas 13 aturan dan pemfilteran kandidat komponen.
 * Modul murni ES module tanpa ketergantungan DOM.
 */

import { MAX_STORAGE_ITEMS, createEmptyBuild } from "./constants.js";
import { estimatePower } from "./power.js";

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
 * Membangun indeks pencarian komponen berdasarkan `id`.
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
 * Membentuk nama komponen yang rapi untuk ditampilkan di pesan.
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
 * Menormalkan objek build tanpa memutasi objek asli.
 * @param {object | null | undefined} build
 * @returns {object}
 */
function normalizeBuild(build) {
  const empty = createEmptyBuild();
  if (!build || typeof build !== "object") {
    return empty;
  }
  return {
    cpu: typeof build.cpu === "string" ? build.cpu : null,
    motherboard: typeof build.motherboard === "string" ? build.motherboard : null,
    ram: typeof build.ram === "string" ? build.ram : null,
    gpu: typeof build.gpu === "string" ? build.gpu : null,
    storage: Array.isArray(build.storage)
      ? build.storage.filter((id) => typeof id === "string" && id.length > 0)
      : [],
    psu: typeof build.psu === "string" ? build.psu : null,
    case: typeof build.case === "string" ? build.case : null,
    cooler: typeof build.cooler === "string" ? build.cooler : null
  };
}

/**
 * Mengecek 13 aturan kompatibilitas pada sebuah build.
 * Hanya mengecek pasangan yang kedua sisinya sudah dipilih (kecuali aturan 10
 * untuk CPU tanpa iGPU saat GPU belum dipilih). Bagian belum dipilih tidak
 * menimbulkan error.
 *
 * @param {object} build
 * @param {{ components?: Array<object> } | Array<object>} db
 * @returns {{
 *   issues: Array<{
 *     id: string,
 *     severity: "error" | "warning",
 *     parts: string[],
 *     message: string
 *   }>
 * }}
 */
export function checkCompatibility(build, db) {
  const safeBuild = normalizeBuild(build);
  const components = getComponentsList(db);
  const index = buildComponentIndex(components);

  const cpu = resolveCategoryComponent(index, safeBuild.cpu, "cpu");
  const motherboard = resolveCategoryComponent(
    index,
    safeBuild.motherboard,
    "motherboard"
  );
  const ram = resolveCategoryComponent(index, safeBuild.ram, "ram");
  const gpu = resolveCategoryComponent(index, safeBuild.gpu, "gpu");
  const psu = resolveCategoryComponent(index, safeBuild.psu, "psu");
  const caseComp = resolveCategoryComponent(index, safeBuild.case, "case");
  const cooler = resolveCategoryComponent(index, safeBuild.cooler, "cooler");

  const storageItems = safeBuild.storage
    .map((id) => resolveCategoryComponent(index, id, "storage"))
    .filter(Boolean);

  const issues = [];

  // 1. CPU socket vs Motherboard socket
  if (cpu && motherboard && cpu.specs?.socket !== motherboard.specs?.socket) {
    issues.push({
      id: "cpu-motherboard-socket",
      severity: "error",
      parts: [cpu.id, motherboard.id],
      message: `Soket prosesor ${formatName(cpu)} ${cpu.specs?.socket} tidak cocok dengan soket motherboard ${formatName(motherboard)} ${motherboard.specs?.socket}. Pilih CPU dan motherboard bersoket sama.`
    });
  }

  // 2. RAM type vs Motherboard memory type
  if (ram && motherboard && ram.specs?.type !== motherboard.specs?.memory_type) {
    issues.push({
      id: "ram-motherboard-type",
      severity: "error",
      parts: [ram.id, motherboard.id],
      message: `Tipe RAM ${formatName(ram)} ${ram.specs?.type} tidak cocok dengan motherboard ${formatName(motherboard)} yang hanya mendukung ${motherboard.specs?.memory_type}.`
    });
  }

  // 3. RAM modules vs Motherboard memory slots & RAM capacity vs Motherboard max memory
  if (ram && motherboard) {
    if (
      typeof ram.specs?.modules === "number" &&
      typeof motherboard.specs?.memory_slots === "number" &&
      ram.specs.modules > motherboard.specs.memory_slots
    ) {
      issues.push({
        id: "ram-motherboard-slots",
        severity: "error",
        parts: [ram.id, motherboard.id],
        message: `Kit RAM ${formatName(ram)} berisi ${ram.specs.modules} keping, melebihi ${motherboard.specs.memory_slots} slot RAM pada motherboard ${formatName(motherboard)}.`
      });
    }

    if (
      typeof ram.specs?.capacity_gb === "number" &&
      typeof motherboard.specs?.max_memory_gb === "number" &&
      ram.specs.capacity_gb > motherboard.specs.max_memory_gb
    ) {
      issues.push({
        id: "ram-motherboard-capacity",
        severity: "error",
        parts: [ram.id, motherboard.id],
        message: `Total kapasitas RAM ${formatName(ram)} ${ram.specs.capacity_gb} GB melebihi batas ${motherboard.specs.max_memory_gb} GB pada motherboard ${formatName(motherboard)}.`
      });
    }
  }

  // 4. Motherboard form factor vs Case form factors supported
  if (motherboard && caseComp) {
    const supported = Array.isArray(caseComp.specs?.form_factors_supported)
      ? caseComp.specs.form_factors_supported
      : [];
    if (!supported.includes(motherboard.specs?.form_factor)) {
      issues.push({
        id: "motherboard-case-form-factor",
        severity: "error",
        parts: [motherboard.id, caseComp.id],
        message: `Ukuran motherboard ${formatName(motherboard)} ${motherboard.specs?.form_factor} tidak muat di casing ${formatName(caseComp)} yang mendukung ${supported.join(", ")}.`
      });
    }
  }

  // 5. GPU length vs Case max GPU length
  if (
    gpu &&
    caseComp &&
    typeof gpu.specs?.length_mm === "number" &&
    typeof caseComp.specs?.max_gpu_length_mm === "number" &&
    gpu.specs.length_mm > caseComp.specs.max_gpu_length_mm
  ) {
    issues.push({
      id: "gpu-case-length",
      severity: "error",
      parts: [gpu.id, caseComp.id],
      message: `Panjang kartu grafis ${formatName(gpu)} ${gpu.specs.length_mm} mm melebihi batas ${caseComp.specs.max_gpu_length_mm} mm di casing ${formatName(caseComp)}.`
    });
  }

  // 6. Cooler socket support vs CPU socket
  if (cooler && cpu) {
    const supportedSockets = Array.isArray(cooler.specs?.sockets_supported)
      ? cooler.specs.sockets_supported
      : [];
    if (!supportedSockets.includes(cpu.specs?.socket)) {
      issues.push({
        id: "cooler-cpu-socket",
        severity: "error",
        parts: [cooler.id, cpu.id],
        message: `Pendingin CPU ${formatName(cooler)} tidak mendukung soket ${cpu.specs?.socket} milik prosesor ${formatName(cpu)}. Soket didukung: ${supportedSockets.join(", ")}.`
      });
    }
  }

  // 7. Air cooler height vs Case max cooler height (AIO dikecualikan)
  if (
    cooler &&
    caseComp &&
    cooler.specs?.type === "air" &&
    typeof cooler.specs?.height_mm === "number" &&
    typeof caseComp.specs?.max_cooler_height_mm === "number" &&
    cooler.specs.height_mm > caseComp.specs.max_cooler_height_mm
  ) {
    issues.push({
      id: "cooler-case-height",
      severity: "error",
      parts: [cooler.id, caseComp.id],
      message: `Tinggi air cooler ${formatName(cooler)} ${cooler.specs.height_mm} mm melebihi batas ${caseComp.specs.max_cooler_height_mm} mm pada casing ${formatName(caseComp)}.`
    });
  }

  // 8. Storage M.2 count vs Motherboard M.2 slots
  if (motherboard && typeof motherboard.specs?.m2_slots === "number") {
    const m2StorageIds = storageItems
      .filter((item) => item.specs?.interface === "M.2")
      .map((item) => item.id);

    if (m2StorageIds.length > motherboard.specs.m2_slots) {
      issues.push({
        id: "storage-motherboard-m2",
        severity: "error",
        parts: [motherboard.id, ...m2StorageIds],
        message: `Jumlah penyimpanan M.2 terpilih sebanyak ${m2StorageIds.length} buah melebihi ${motherboard.specs.m2_slots} slot M.2 pada motherboard ${formatName(motherboard)}. Kurangi SSD M.2 atau gunakan penyimpanan SATA.`
      });
    }
  }

  // 9. PSU wattage vs estimated power & recommended PSU wattage
  if (psu && typeof psu.specs?.wattage === "number") {
    const power = estimatePower(safeBuild, components);
    if (power.estimated_w > 0) {
      const psuParts = [
        psu.id,
        ...(cpu ? [cpu.id] : []),
        ...(gpu ? [gpu.id] : [])
      ];

      const psuName = formatName(psu);
      const psuWattLabel = new RegExp(`\\b${psu.specs.wattage}\\s*w\\b`, "i").test(psuName)
        ? psuName
        : `${psuName} ${psu.specs.wattage}W`;

      if (psu.specs.wattage < power.estimated_w) {
        issues.push({
          id: "psu-wattage-insufficient",
          severity: "error",
          parts: psuParts,
          message: `Daya PSU ${psuWattLabel} lebih rendah dari estimasi konsumsi daya sistem ${power.estimated_w}W. Pilih PSU minimal ${power.recommended_psu_w}W agar PC berjalan aman.`
        });
      } else if (psu.specs.wattage < power.recommended_psu_w) {
        issues.push({
          id: "psu-wattage-low-headroom",
          severity: "warning",
          parts: psuParts,
          message: `Daya PSU ${psuWattLabel} mencukupi daya dasar ${power.estimated_w}W, namun masih di bawah saran ${power.recommended_psu_w}W untuk ruang cadangan aman.`
        });
      }
    }
  }

  // 10. CPU without iGPU & no GPU selected (warning)
  if (cpu && cpu.specs?.has_igpu === false && !gpu) {
    issues.push({
      id: "cpu-no-igpu-no-gpu",
      severity: "warning",
      parts: [cpu.id],
      message: `Prosesor ${formatName(cpu)} tidak memiliki grafis bawaan dan kartu grafis belum dipilih. Tambahkan GPU agar PC dapat menampilkan gambar ke monitor.`
    });
  }

  // 11. PSU form factor vs Case supported PSU form factors
  if (
    psu &&
    caseComp &&
    typeof psu.specs?.form_factor === "string" &&
    psu.specs.form_factor.length > 0 &&
    Array.isArray(caseComp.specs?.psu_form_factors_supported) &&
    caseComp.specs.psu_form_factors_supported.length > 0
  ) {
    const supportedPsu = caseComp.specs.psu_form_factors_supported;
    if (!supportedPsu.includes(psu.specs.form_factor)) {
      issues.push({
        id: "psu-case-form-factor",
        severity: "error",
        parts: [psu.id, caseComp.id],
        message: `Ukuran PSU ${formatName(psu)} ${psu.specs.form_factor} tidak cocok dengan casing ${formatName(caseComp)} yang mendukung PSU ${supportedPsu.join(", ")}.`
      });
    }
  }

  // 12. AIO radiator size vs Case radiator support (top or front)
  if (
    cooler &&
    caseComp &&
    cooler.specs?.type === "aio" &&
    typeof cooler.specs?.radiator_mm === "number" &&
    Number.isFinite(cooler.specs.radiator_mm) &&
    caseComp.specs?.radiator_support_mm &&
    typeof caseComp.specs.radiator_support_mm === "object"
  ) {
    const radSupport = caseComp.specs.radiator_support_mm;
    const topList = Array.isArray(radSupport.top) ? radSupport.top : [];
    const frontList = Array.isArray(radSupport.front) ? radSupport.front : [];
    const supportedRadiators = Array.from(new Set([...topList, ...frontList])).filter(
      (v) => typeof v === "number" && Number.isFinite(v)
    );
    if (!supportedRadiators.includes(cooler.specs.radiator_mm)) {
      const sorted = [...supportedRadiators].sort((a, b) => a - b);
      const supportText =
        sorted.length > 0
          ? `yang mendukung radiator ${sorted.join(", ")} mm`
          : "yang tidak mendukung radiator AIO 240 mm ke atas";
      issues.push({
        id: "cooler-case-radiator",
        severity: "error",
        parts: [cooler.id, caseComp.id],
        message: `Radiator AIO ${formatName(cooler)} ${cooler.specs.radiator_mm} mm tidak muat pada casing ${formatName(caseComp)} ${supportText}.`
      });
    }
  }

  // 13. CPU supported memory types vs RAM type (active even before motherboard is chosen)
  if (
    cpu &&
    ram &&
    Array.isArray(cpu.specs?.memory_types) &&
    cpu.specs.memory_types.length > 0 &&
    typeof ram.specs?.type === "string" &&
    ram.specs.type.length > 0
  ) {
    if (!cpu.specs.memory_types.includes(ram.specs.type)) {
      issues.push({
        id: "cpu-ram-memory-type",
        severity: "error",
        parts: [cpu.id, ram.id],
        message: `Tipe RAM ${formatName(ram)} ${ram.specs.type} tidak didukung prosesor ${formatName(cpu)} yang mendukung ${cpu.specs.memory_types.join(", ")}.`
      });
    }
  }

  return { issues };
}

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
 * - Issue dengan `severity === "warning"` yang melibatkan `component.id` TIDAK membuat `compatible: false`, namun dikembalikan di `warnings: string[]`.
 *
 * @param {string} category
 * @param {object} build
 * @param {{ components?: Array<object> } | Array<object>} db
 * @param {{ replaceIndex?: number }} [options]
 * @returns {Array<{
 *   component: object,
 *   compatible: boolean,
 *   reasons: string[],
 *   warnings: string[]
 * }>}
 */
export function filterCompatibleOptions(category, build, db, options = {}) {
  const safeBuild = normalizeBuild(build);
  const components = getComponentsList(db);
  const candidates = components.filter(
    (item) => item && item.category === category
  );

  const replaceIndex = options?.replaceIndex;
  const hasValidReplaceIndex =
    typeof replaceIndex === "number" &&
    Number.isInteger(replaceIndex) &&
    replaceIndex >= 0 &&
    replaceIndex < safeBuild.storage.length;

  return candidates.map((component) => {
    if (category === "storage") {
      if (!hasValidReplaceIndex && safeBuild.storage.length >= MAX_STORAGE_ITEMS) {
        return {
          component,
          compatible: false,
          reasons: [
            `Jumlah penyimpanan sudah mencapai batas maksimal ${MAX_STORAGE_ITEMS} buah. Hapus salah satu penyimpanan terlebih dahulu untuk menambah yang baru.`
          ],
          warnings: []
        };
      }

      const nextStorage = [...safeBuild.storage];
      if (hasValidReplaceIndex) {
        nextStorage[replaceIndex] = component.id;
      } else {
        nextStorage.push(component.id);
      }

      const simulatedBuild = { ...safeBuild, storage: nextStorage };
      const { issues } = checkCompatibility(simulatedBuild, components);
      const relatedIssues = issues.filter(
        (issue) => Array.isArray(issue.parts) && issue.parts.includes(component.id)
      );

      const reasons = relatedIssues
        .filter((issue) => issue.severity === "error")
        .map((issue) => issue.message);
      const warnings = relatedIssues
        .filter((issue) => issue.severity === "warning")
        .map((issue) => issue.message);

      return {
        component,
        compatible: reasons.length === 0,
        reasons,
        warnings
      };
    }

    const simulatedBuild = {
      ...safeBuild,
      [category]: component.id
    };

    const { issues } = checkCompatibility(simulatedBuild, components);
    const relatedIssues = issues.filter(
      (issue) => Array.isArray(issue.parts) && issue.parts.includes(component.id)
    );

    const reasons = relatedIssues
      .filter((issue) => issue.severity === "error")
      .map((issue) => issue.message);
    const warnings = relatedIssues
      .filter((issue) => issue.severity === "warning")
      .map((issue) => issue.message);

    return {
      component,
      compatible: reasons.length === 0,
      reasons,
      warnings
    };
  });
}
