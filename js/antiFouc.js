/**
 * Pre-paint theme/accent/density/language bootstrap (anti-FOUC).
 * Loaded externally from <head> so Content-Security-Policy can enforce
 * strict `script-src 'self'` with zero inline scripts.
 */
(function () {
  try {
    var raw = localStorage.getItem('pcbuilder_id_prefs_v1');
    if (!raw || raw.length > 4096) return;
    var p = JSON.parse(raw);
    var root = document.documentElement;
    if (!p || typeof p !== 'object') return;
    if (p.theme === 'dark' || p.theme === 'light') root.dataset.theme = p.theme;
    if (['cyan', 'crimson', 'emerald', 'amber'].indexOf(p.accent) !== -1) root.dataset.accent = p.accent;
    if (p.density === 'comfortable' || p.density === 'compact') root.dataset.density = p.density;
    if (p.lang === 'id' || p.lang === 'en') root.lang = p.lang;
  } catch (e) {
    // Ignore storage block or corrupt JSON
  }
})();
