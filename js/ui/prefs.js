/**
 * Pengelolaan preferensi personalisasi pengguna di localStorage (try/catch).
 * Key kanonis: pcbuilder_id_prefs_v1 (sinkron dengan script anti-FOUC di index.html).
 */

export const PREFS_KEY = 'pcbuilder_id_prefs_v1';

export const VALID_THEMES = ['dark', 'light'];
export const VALID_ACCENTS = ['cyan', 'crimson', 'emerald', 'amber'];
export const VALID_DENSITIES = ['comfortable', 'compact'];
export const VALID_LANGS = ['id', 'en'];
export const VALID_PRICE_MODES = ['off', 'idr', 'usd'];
export const VALID_COMPAT_MODES = ['strict', 'free'];

export const DEFAULT_PREFS = Object.freeze({
  theme: 'dark',
  accent: 'cyan',
  density: 'comfortable',
  lang: 'id',
  priceMode: 'idr',
  compatLock: 'strict',
});

/**
 * Menormalkan objek preferensi agar semua nilainya valid.
 * @param {any} raw
 */
export function sanitizePrefs(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  return {
    theme: VALID_THEMES.includes(input.theme) ? input.theme : DEFAULT_PREFS.theme,
    accent: VALID_ACCENTS.includes(input.accent) ? input.accent : DEFAULT_PREFS.accent,
    density: VALID_DENSITIES.includes(input.density) ? input.density : DEFAULT_PREFS.density,
    lang: VALID_LANGS.includes(input.lang) ? input.lang : DEFAULT_PREFS.lang,
    priceMode: VALID_PRICE_MODES.includes(input.priceMode) ? input.priceMode : DEFAULT_PREFS.priceMode,
    compatLock: VALID_COMPAT_MODES.includes(input.compatLock) ? input.compatLock : DEFAULT_PREFS.compatLock,
  };
}

/**
 * Memuat preferensi dari localStorage dengan aman.
 */
export function loadPrefs() {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return sanitizePrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

/**
 * Menyimpan preferensi ke localStorage dengan aman.
 * @param {ReturnType<typeof sanitizePrefs>} prefs
 */
export function savePrefs(prefs) {
  const clean = sanitizePrefs(prefs);
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(clean));
  } catch {
    // Abaikan bila localStorage tidak tersedia atau penuh
  }
  return clean;
}

/**
 * Menerapkan atribut tema, aksen, kepadatan, dan bahasa langsung ke <html>.
 * @param {ReturnType<typeof sanitizePrefs>} prefs
 */
export function applyPrefsToDocument(prefs) {
  const root = document.documentElement;
  if (!root) return;
  root.dataset.theme = prefs.theme;
  root.dataset.accent = prefs.accent;
  root.dataset.density = prefs.density;
  root.lang = prefs.lang;
}
