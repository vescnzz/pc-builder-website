const MAX_STORAGE_ITEMS = 3;
export const MAX_BUILD_INPUT_LENGTH = 4096;
const MAX_BUILD_SEGMENTS = 32;

const SINGLE_CATEGORIES = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "psu",
  "case",
  "cooler",
];

const ENCODE_ORDER = [
  { category: "cpu", key: "cpu", multiple: false },
  { category: "motherboard", key: "mb", multiple: false },
  { category: "ram", key: "ram", multiple: false },
  { category: "gpu", key: "gpu", multiple: false },
  { category: "storage", key: "sto", multiple: true },
  { category: "psu", key: "psu", multiple: false },
  { category: "case", key: "case", multiple: false },
  { category: "cooler", key: "cool", multiple: false },
  { category: "monitor", key: "mon", multiple: false },
];

const KEY_TO_CATEGORY = new Map([
  ["cpu", "cpu"],
  ["mb", "motherboard"],
  ["motherboard", "motherboard"],
  ["ram", "ram"],
  ["gpu", "gpu"],
  ["sto", "storage"],
  ["storage", "storage"],
  ["psu", "psu"],
  ["case", "case"],
  ["cool", "cooler"],
  ["cooler", "cooler"],
  ["mon", "monitor"],
  ["monitor", "monitor"],
]);

const HASH_PREFIX = "#build=";
const PREFIX_NO_HASH = "build=";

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

function safeDecodeURIComponent(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function buildComponentIndex(db) {
  const list = Array.isArray(db)
    ? db
    : db && typeof db === "object" && Array.isArray(db.components)
      ? db.components
      : [];

  const index = new Map();
  for (const item of list) {
    if (
      item &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      item.id.length > 0 &&
      typeof item.category === "string"
    ) {
      index.set(item.id, item);
    }
  }
  return index;
}

/**
 * Mengubah objek build menjadi string kode ringkas yang hanya berisi id komponen.
 * Mengembalikan "" jika build kosong.
 *
 * @param {object} build
 * @returns {string}
 */
export function encodeBuild(build) {
  if (!build || typeof build !== "object") {
    return "";
  }

  const segments = [];

  for (const { category, key, multiple } of ENCODE_ORDER) {
    if (multiple) {
      const rawList = build[category];
      if (!Array.isArray(rawList) || rawList.length === 0) {
        continue;
      }

      const validIds = [];
      for (const rawId of rawList) {
        if (validIds.length >= MAX_STORAGE_ITEMS) {
          break;
        }
        if (typeof rawId === "string") {
          const trimmed = rawId.trim();
          if (trimmed.length > 0) {
            validIds.push(encodeURIComponent(trimmed));
          }
        }
      }

      if (validIds.length > 0) {
        segments.push(`${key}:${validIds.join(",")}`);
      }
    } else {
      const rawId = build[category];
      if (typeof rawId === "string") {
        const trimmed = rawId.trim();
        if (trimmed.length > 0) {
          segments.push(`${key}:${encodeURIComponent(trimmed)}`);
        }
      }
    }
  }

  return segments.join(";");
}

/**
 * Mengekstrak bagian payload dari window.location.hash (atau string hash / URL penuh).
 * Mengembalikan "" jika bukan format #build=...
 *
 * @param {string} hash
 * @returns {string}
 */
export function extractBuildFromHash(hash) {
  if (typeof hash !== "string" || hash.length > MAX_BUILD_INPUT_LENGTH) {
    return "";
  }

  const trimmed = hash.trim();
  if (trimmed.length === 0) {
    return "";
  }

  const hashIndex = trimmed.indexOf("#");
  if (hashIndex === -1) {
    return "";
  }

  const fragment = trimmed.slice(hashIndex);
  if (!fragment.startsWith(HASH_PREFIX)) {
    return "";
  }

  const payload = fragment.slice(HASH_PREFIX.length).trim();
  return payload.length > 0 ? payload : "";
}

/**
 * Menghasilkan string hash siap pakai, mis. "#build=..." atau "" jika build kosong.
 *
 * @param {object} build
 * @returns {string}
 */
export function buildToHash(build) {
  const encoded = encodeBuild(build);
  return encoded.length > 0 ? `${HASH_PREFIX}${encoded}` : "";
}

/**
 * Mengubah string kode (atau hash "#build=...", "build=...", atau URL penuh dengan "#build=...")
 * kembali menjadi objek Build yang valid berdasarkan `db`.
 * - ID tidak dikenal, kategori tidak cocok, atau string rusak diabaikan tanpa error/crash.
 * - Storage dibatasi maksimal 3 item valid (id berulang diizinkan).
 *
 * @param {string} input
 * @param {{ components?: Array<object> } | Array<object>} db
 * @returns {{
 *   cpu: string | null,
 *   motherboard: string | null,
 *   ram: string | null,
 *   gpu: string | null,
 *   storage: string[],
 *   psu: string | null,
 *   case: string | null,
 *   cooler: string | null
 * }}
 */
export function decodeBuild(input, db) {
  const result = createEmptyBuild();

  if (typeof input !== "string" || input.length > MAX_BUILD_INPUT_LENGTH) {
    return result;
  }

  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return result;
  }

  let payload = "";
  if (trimmed.includes("#")) {
    payload = extractBuildFromHash(trimmed);
    if (payload.length === 0) {
      return result;
    }
  } else if (trimmed.startsWith(PREFIX_NO_HASH)) {
    payload = trimmed.slice(PREFIX_NO_HASH.length).trim();
  } else {
    payload = trimmed;
  }

  if (payload.length === 0) {
    return result;
  }

  const index = buildComponentIndex(db);
  if (index.size === 0) {
    return result;
  }

  const normalizedPayload =
    (!payload.includes(":") && payload.includes("%")) ||
    /%(?:3a|3b|2c)/i.test(payload)
      ? safeDecodeURIComponent(payload)
      : payload;

  const segments = normalizedPayload.split(";").slice(0, MAX_BUILD_SEGMENTS);

  for (const segment of segments) {
    if (!segment) {
      continue;
    }

    const sepIndex = segment.indexOf(":");
    if (sepIndex <= 0) {
      continue;
    }

    const rawKey = safeDecodeURIComponent(segment.slice(0, sepIndex))
      .trim()
      .toLowerCase();
    const rawValue = segment.slice(sepIndex + 1).trim();

    if (rawValue.length === 0) {
      continue;
    }

    const category = KEY_TO_CATEGORY.get(rawKey);
    if (!category) {
      continue;
    }

    if (category === "storage") {
      if (result.storage.length >= MAX_STORAGE_ITEMS) {
        continue;
      }

      const rawIds = rawValue.split(",");
      for (const rawId of rawIds) {
        if (result.storage.length >= MAX_STORAGE_ITEMS) {
          break;
        }
        const id = safeDecodeURIComponent(rawId.trim()).trim();
        if (id.length === 0) {
          continue;
        }
        const component = index.get(id);
        if (component && component.category === "storage") {
          result.storage.push(component.id);
        }
      }
    } else if (category === "monitor") {
      const id = safeDecodeURIComponent(rawValue).trim();
      if (id.length === 0) {
        continue;
      }
      const component = index.get(id);
      if (component && component.category === "monitor") {
        result.monitor = component.id;
      }
    } else if (SINGLE_CATEGORIES.includes(category)) {
      const id = safeDecodeURIComponent(rawValue).trim();
      if (id.length === 0) {
        continue;
      }
      const component = index.get(id);
      if (component && component.category === category) {
        result[category] = component.id;
      }
    }
  }

  return result;
}
