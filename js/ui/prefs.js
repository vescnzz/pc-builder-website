/**
 * Pengelolaan preferensi personalisasi pengguna di localStorage (try/catch).
 * Key kanonis: pcbuilder_id_prefs_v1 (sinkron dengan script anti-FOUC di index.html).
 * Default tema v2.1: Dark ('dark') + Cyan ('cyan'), dengan Light ('light') dan 4 aksen di Pengaturan.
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
  showIgpuWarning: true,
  showComponentDescriptions: false,
});

export function sanitizePrefs(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  return {
    theme: VALID_THEMES.includes(input.theme) ? input.theme : DEFAULT_PREFS.theme,
    accent: VALID_ACCENTS.includes(input.accent) ? input.accent : DEFAULT_PREFS.accent,
    density: VALID_DENSITIES.includes(input.density) ? input.density : DEFAULT_PREFS.density,
    lang: VALID_LANGS.includes(input.lang) ? input.lang : DEFAULT_PREFS.lang,
    priceMode: VALID_PRICE_MODES.includes(input.priceMode) ? input.priceMode : DEFAULT_PREFS.priceMode,
    compatLock: VALID_COMPAT_MODES.includes(input.compatLock) ? input.compatLock : DEFAULT_PREFS.compatLock,
    showIgpuWarning: typeof input.showIgpuWarning === 'boolean' ? input.showIgpuWarning : DEFAULT_PREFS.showIgpuWarning,
    showComponentDescriptions:
      typeof input.showComponentDescriptions === 'boolean'
        ? input.showComponentDescriptions
        : DEFAULT_PREFS.showComponentDescriptions,
  };
}

export function loadPrefs() {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return sanitizePrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  const clean = sanitizePrefs(prefs);
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(clean));
  } catch {
    // Abaikan bila localStorage tidak tersedia
  }
  return clean;
}

export function applyPrefsToDocument(prefs) {
  const root = document.documentElement;
  if (!root) return;
  root.dataset.theme = prefs.theme;
  root.dataset.accent = prefs.accent;
  root.dataset.density = prefs.density;
  root.lang = prefs.lang;
}
