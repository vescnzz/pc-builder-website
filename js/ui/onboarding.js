/**
 * State & persistensi alur Halaman Sambutan + 3 Langkah Pertanyaan Cepat (v3.2).
 * Menyimpan jawaban pengguna di localStorage (pcbuilder_id_onboarding_v1) secara aman
 * dengan try/catch dan mendukung storageOverride untuk pengujian unit deterministik.
 */

import { SETUP_CATEGORIES } from '../logic/constants.js';
import { encodeBuild, extractBuildFromHash } from '../share/buildCodec.js';

export const ONBOARDING_KEY = 'pcbuilder_id_onboarding_v1';

export const VALID_EXPERIENCES = Object.freeze(['beginner', 'intermediate', 'expert']);
export const VALID_PURPOSES = Object.freeze(['gaming', 'editing', 'work']);

export const DEFAULT_ONBOARDING = Object.freeze({
  completed: false,
  experience: null,
  purpose: null,
});

function resolveStorage(storageOverride) {
  if (storageOverride !== undefined) return storageOverride;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Menormalkan data mentah onboarding agar selalu aman dan valid.
 * @param {unknown} raw
 * @returns {{ completed: boolean, experience: 'beginner'|'intermediate'|'expert'|null, purpose: 'gaming'|'editing'|'work'|null }}
 */
export function sanitizeOnboardingState(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  return {
    completed: Boolean(input.completed),
    experience: VALID_EXPERIENCES.includes(input.experience) ? input.experience : null,
    purpose: VALID_PURPOSES.includes(input.purpose) ? input.purpose : null,
  };
}

/**
 * Memuat status onboarding dari localStorage (atau DEFAULT_ONBOARDING bila belum ada/gagal).
 * @param {Storage | null} [storageOverride]
 * @returns {{ completed: boolean, experience: 'beginner'|'intermediate'|'expert'|null, purpose: 'gaming'|'editing'|'work'|null }}
 */
export function loadOnboardingState(storageOverride) {
  const storage = resolveStorage(storageOverride);
  if (!storage || typeof storage.getItem !== 'function') {
    return { ...DEFAULT_ONBOARDING };
  }
  try {
    const raw = storage.getItem(ONBOARDING_KEY);
    if (!raw) return { ...DEFAULT_ONBOARDING };
    return sanitizeOnboardingState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_ONBOARDING };
  }
}

/**
 * Menyimpan status onboarding ke localStorage dengan aman.
 * @param {object} nextState
 * @param {Storage | null} [storageOverride]
 * @returns {{ completed: boolean, experience: 'beginner'|'intermediate'|'expert'|null, purpose: 'gaming'|'editing'|'work'|null }}
 */
export function saveOnboardingState(nextState, storageOverride) {
  const clean = sanitizeOnboardingState(nextState);
  const storage = resolveStorage(storageOverride);
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(ONBOARDING_KEY, JSON.stringify(clean));
    } catch {
      // Abaikan bila localStorage diblokir atau penuh
    }
  }
  return clean;
}

/**
 * Menghasilkan patch preferensi Pengaturan awal sesuai tingkat pengalaman pengguna (Q7).
 * Pengguna tetap bebas mengubahnya kapan saja di tab Pengaturan.
 * @param {string | null | undefined} experience
 * @returns {Record<string, any>}
 */
export function getExperiencePrefsPatch(experience) {
  if (experience === 'beginner') {
    return {
      showComponentDescriptions: true,
      showIgpuWarning: true,
      compatLock: 'strict',
      density: 'comfortable',
    };
  }
  if (experience === 'intermediate') {
    return {
      showComponentDescriptions: false,
      showIgpuWarning: true,
      compatLock: 'strict',
      density: 'comfortable',
    };
  }
  if (experience === 'expert') {
    return {
      showComponentDescriptions: false,
      density: 'compact',
    };
  }
  return {};
}

/**
 * Menentukan tampilan awal saat aplikasi dibuka (Q9):
 * - Tautan berbagi #build=... selalu langsung membuka 'builder'
 * - Pengunjung kembali (onboarding.completed === true) langsung membuka 'builder'
 * - Pengunjung pertama kali membuka halaman sambutan 'welcome'
 * @param {{ hash?: string, onboarding?: { completed?: boolean } | null }} [params]
 * @returns {'welcome' | 'builder'}
 */
export function resolveInitialWindow({ hash = '', onboarding = null } = {}) {
  if (extractBuildFromHash(hash || '')) {
    return 'builder';
  }
  if (onboarding && onboarding.completed === true) {
    return 'builder';
  }
  return 'welcome';
}

/**
 * Mengecek apakah rakitan aktif memiliki komponen yang belum tersimpan dengan aman
 * (totalItems > 0 DAN (source !== 'saved' ATAU encodeBuild(build) !== baselineEncoded)).
 * Digunakan untuk Safeguard 1 sebelum menimpa rakitan dengan preset atau rakitan kosong.
 *
 * @param {object | null | undefined} build
 * @param {{ source?: string, baselineEncoded?: string } | null | undefined} activeBuildMeta
 * @returns {boolean}
 */
export function hasUnsavedBuildChanges(build, activeBuildMeta) {
  const safeBuild = build && typeof build === 'object' ? build : {};
  let totalItems = 0;
  for (const cat of SETUP_CATEGORIES) {
    if (cat === 'storage') {
      totalItems += Array.isArray(safeBuild.storage) ? safeBuild.storage.length : 0;
    } else if (safeBuild[cat]) {
      totalItems += 1;
    }
  }
  if (totalItems === 0) return false;

  const meta = activeBuildMeta && typeof activeBuildMeta === 'object' ? activeBuildMeta : {};
  if (meta.source !== 'saved') return true;

  const baseline = typeof meta.baselineEncoded === 'string' ? meta.baselineEncoded : '';
  return encodeBuild(safeBuild) !== baseline;
}
