export const STORAGE_KEY = "pcbuilder_id_saved_builds_v1";
export const MAX_SAVED_BUILDS = 50;
export const MAX_SAVED_BUILD_NAME_LEN = 64;

const MAX_STORAGE_ITEMS = 3;

function cleanBuildName(rawName) {
  if (typeof rawName !== "string") return "";
  return rawName
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_SAVED_BUILD_NAME_LEN);
}

const SINGLE_CATEGORIES = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "psu",
  "case",
  "cooler",
];

function createEmptyBuild() {
  return {
    cpu: null,
    motherboard: null,
    ram: null,
    gpu: null,
    storage: [],
    psu: null,
    case: null,
    cooler: null,
  };
}

function sanitizeBuild(build) {
  const sanitized = createEmptyBuild();

  if (!build || typeof build !== "object") {
    return sanitized;
  }

  for (const category of SINGLE_CATEGORIES) {
    const value = build[category];
    if (typeof value === "string") {
      const trimmed = value.trim();
      sanitized[category] = trimmed.length > 0 ? trimmed : null;
    }
  }

  if (Array.isArray(build.storage)) {
    const validStorage = [];
    for (const item of build.storage) {
      if (validStorage.length >= MAX_STORAGE_ITEMS) {
        break;
      }
      if (typeof item === "string") {
        const trimmed = item.trim();
        if (trimmed.length > 0) {
          validStorage.push(trimmed);
        }
      }
    }
    sanitized.storage = validStorage;
  }

  if (typeof build.monitor === "string") {
    const trimmedMon = build.monitor.trim();
    if (trimmedMon.length > 0) {
      sanitized.monitor = trimmedMon;
    }
  }

  return sanitized;
}

function sanitizeEntry(entry) {
  if (!entry || typeof entry !== "object") {
    return null;
  }

  if (typeof entry.name !== "string") {
    return null;
  }

  const name = cleanBuildName(entry.name);
  if (name.length === 0) {
    return null;
  }

  const updatedAt =
    typeof entry.updatedAt === "string" && entry.updatedAt.trim().length > 0
      ? entry.updatedAt.trim()
      : "";

  return {
    name,
    build: sanitizeBuild(entry.build),
    updatedAt,
  };
}

function resolveStorage(storageOverride) {
  try {
    const candidate =
      storageOverride !== undefined ? storageOverride : globalThis?.localStorage;
    if (
      candidate &&
      typeof candidate.getItem === "function" &&
      typeof candidate.setItem === "function"
    ) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

function readBuildsFromStorage(storage) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      ok: false,
      error: "Gagal mengakses penyimpanan lokal browser.",
      builds: [],
    };
  }

  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: true, error: null, builds: [] };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: true, error: null, builds: [] };
  }

  if (!Array.isArray(parsed)) {
    return { ok: true, error: null, builds: [] };
  }

  const builds = [];
  const seenNames = new Set();

  for (const item of parsed) {
    if (builds.length >= MAX_SAVED_BUILDS) {
      break;
    }
    const clean = sanitizeEntry(item);
    if (!clean || seenNames.has(clean.name)) {
      continue;
    }
    seenNames.add(clean.name);
    builds.push(clean);
  }

  return { ok: true, error: null, builds };
}

function formatWriteError(err, actionLabel) {
  const isQuotaError = Boolean(
    err &&
      (err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
        err.code === 22 ||
        err.code === 1014)
  );

  if (isQuotaError) {
    return `Gagal ${actionLabel}: kapasitas penyimpanan lokal browser penuh.`;
  }

  return `Gagal ${actionLabel}: penyimpanan lokal tidak dapat ditulis.`;
}

/**
 * Memuat daftar build tersimpan.
 * Mengembalikan [] jika kosong, rusak, atau storage gagal diakses.
 *
 * @param {Storage} [storageOverride]
 * @returns {Array<{ name: string, build: object, updatedAt: string }>}
 */
export function loadBuilds(storageOverride) {
  const storage = resolveStorage(storageOverride);
  if (!storage) {
    return [];
  }

  return readBuildsFromStorage(storage).builds;
}

/**
 * Menyimpan build bernama ke localStorage. Nama kosong ditolak dengan ok: false.
 * Jika nama sudah ada, entri lama diperbarui.
 *
 * @param {string} name
 * @param {object} build
 * @param {Storage} [storageOverride]
 * @returns {{ ok: boolean, error: string | null, builds: Array<{ name: string, build: object, updatedAt: string }> }}
 */
export function saveBuild(name, build, storageOverride) {
  const cleanName = cleanBuildName(name);
  if (cleanName.length === 0) {
    return {
      ok: false,
      error: "Nama build tidak boleh kosong.",
      builds: loadBuilds(storageOverride),
    };
  }

  const storage = resolveStorage(storageOverride);
  if (!storage) {
    return {
      ok: false,
      error: "Penyimpanan lokal browser tidak tersedia.",
      builds: [],
    };
  }

  const readResult = readBuildsFromStorage(storage);
  if (!readResult.ok) {
    return {
      ok: false,
      error: readResult.error,
      builds: [],
    };
  }

  const existingBuilds = readResult.builds;
  const entry = {
    name: cleanName,
    build: sanitizeBuild(build),
    updatedAt: new Date().toISOString(),
  };

  const nextBuilds = [
    entry,
    ...existingBuilds.filter((item) => item.name !== cleanName),
  ].slice(0, MAX_SAVED_BUILDS);

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(nextBuilds));
  } catch (err) {
    return {
      ok: false,
      error: formatWriteError(err, "menyimpan build"),
      builds: existingBuilds,
    };
  }

  return {
    ok: true,
    error: null,
    builds: nextBuilds,
  };
}

/**
 * Menghapus build berdasarkan nama.
 *
 * @param {string} name
 * @param {Storage} [storageOverride]
 * @returns {{ ok: boolean, error: string | null, builds: Array<{ name: string, build: object, updatedAt: string }> }}
 */
export function deleteBuild(name, storageOverride) {
  const cleanName = cleanBuildName(name);
  if (cleanName.length === 0) {
    return {
      ok: false,
      error: "Nama build tidak boleh kosong.",
      builds: loadBuilds(storageOverride),
    };
  }

  const storage = resolveStorage(storageOverride);
  if (!storage) {
    return {
      ok: false,
      error: "Penyimpanan lokal browser tidak tersedia.",
      builds: [],
    };
  }

  const readResult = readBuildsFromStorage(storage);
  if (!readResult.ok) {
    return {
      ok: false,
      error: readResult.error,
      builds: [],
    };
  }

  const existingBuilds = readResult.builds;
  const nextBuilds = existingBuilds.filter((item) => item.name !== cleanName);

  if (nextBuilds.length === existingBuilds.length) {
    return {
      ok: false,
      error: "Build yang ingin dihapus tidak ditemukan.",
      builds: existingBuilds,
    };
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(nextBuilds));
  } catch (err) {
    return {
      ok: false,
      error: formatWriteError(err, "menghapus build"),
      builds: existingBuilds,
    };
  }

  return {
    ok: true,
    error: null,
    builds: nextBuilds,
  };
}
