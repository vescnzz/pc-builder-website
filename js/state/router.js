/**
 * Route & #build=... Hash Coordinator (aPart City v3.4 Architecture).
 *
 * - Fully preserves #build=... URL share decoding and syncing.
 * - Recognizes clean History API paths (/builder, /monitors, /fps) when served
 *   from an SPA-capable host (such as Cloudflare Pages) while remaining 100%
 *   compatible with static GitHub Pages subpath hosting.
 * - Lazily loads data/monitors.json whenever a shared #build=... link includes mon:.
 */

import { createEmptyBuild } from '../logic/constants.js';
import { FPS_RESOLUTIONS } from '../logic/fps.js';
import {
  encodeBuild,
  decodeBuild,
  buildToHash,
  extractBuildFromHash,
} from '../share/buildCodec.js';
import { parseShortBuildIdFromPathname } from '../share/edgeClient.js';
import { resolveInitialWindow } from '../ui/onboarding.js';
import { createEmptyActiveBuildMeta } from '../ui/activeBuildBar.js';
import { countBuildSelection } from '../ui/summaryPanel.js';
import { getStrings } from '../ui/i18n.js';
import { showToast } from '../ui/toast.js';

export const WINDOW_PATHS = Object.freeze({
  welcome: '/',
  builder: '/builder',
  monitor: '/monitors',
  fps: '/fps',
  compare: '/compare',
});

/**
 * Parses a clean SPA pathname (/builder, /monitors, /fps, /compare) into a window key.
 * Returns null for /, /index.html, or unknown paths (e.g. GitHub Pages subpaths).
 */
export function parseWindowFromPathname(pathname) {
  if (typeof pathname !== 'string' || pathname.length === 0) return null;
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/' || normalized.endsWith('/index.html')) return null;

  if (parseShortBuildIdFromPathname(normalized)) return 'builder';

  const segments = normalized.split('/').filter(Boolean);
  const last = segments.length > 0 ? segments[segments.length - 1].toLowerCase() : '';
  if (last === 'builder') return 'builder';
  if (last === 'monitors' || last === 'monitor') return 'monitor';
  if (last === 'fps') return 'fps';
  if (last === 'compare') return 'compare';
  return null;
}

/**
 * Resolves the initial window combining #build=... hash, clean path, and onboarding state.
 */
export function resolveWindowFromLocation({ pathname = '/', hash = '', onboarding = null } = {}) {
  const payload = extractBuildFromHash(hash || '');
  if (payload) return 'builder';

  const fromPath = parseWindowFromPathname(pathname);
  if (fromPath === 'compare') return 'builder';
  if (fromPath) return fromPath;

  return resolveInitialWindow({ hash, onboarding });
}

/**
 * Returns true when a #build=... URL hash encodes a monitor selection (mon:...).
 */
export function hashMentionsMonitor(hash) {
  const payload = extractBuildFromHash(hash || '');
  if (!payload) return false;
  return /(?:^|;)mon:/.test(payload);
}

/**
 * Detects whether History API clean path rewriting is explicitly opted in
 * (e.g. Cloudflare Pages SPA rewrite via <meta name="apart-routing" content="history">).
 * Defaults to false so static file servers and GitHub Pages never 404 on hard refresh.
 */
export function detectCleanPathRoutingEnabled(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || typeof doc.querySelector !== 'function') return false;
  const meta = doc.querySelector('meta[name="apart-routing"]');
  return Boolean(meta && meta.getAttribute('content') === 'history');
}

export function createRouter({
  store,
  onDestroyWelcome = () => {},
  onDestroyOnboardingPopup = () => {},
  onHashChangeRender = () => {},
  cleanPathsEnabled = detectCleanPathRoutingEnabled(),
} = {}) {
  const { state } = store;

  async function applyBuildFromHash(hash, { showFeedback = true } = {}) {
    const payload = extractBuildFromHash(hash || '');
    if (!payload) return false;

    if (hashMentionsMonitor(hash)) {
      await store.ensureMonitorsLoaded();
    }

    const s = getStrings(state.prefs.lang);
    const decoded = decodeBuild(hash, state.db);
    const { totalItems } = countBuildSelection(decoded);

    if (totalItems > 0) {
      state.build = decoded;
      if (decoded.monitor) {
        const monComp = state.componentsById.get(decoded.monitor);
        if (monComp && FPS_RESOLUTIONS.includes(monComp.specs?.resolution)) {
          state.fpsResolution = monComp.specs.resolution;
        }
      }
      state.lastSyncedHash = hash;
      state.activeBuildMeta = {
        source: 'shared',
        sourceId: null,
        name: null,
        baselineEncoded: encodeBuild(decoded),
        detachedFrom: null,
      };
      onDestroyWelcome();
      onDestroyOnboardingPopup();
      state.onboardingPopup = null;
      state.activeWindow = 'builder';
      store.ensureValidActiveWindow();
      if (showFeedback) {
        showToast(s.toastHashLoaded(totalItems), 'ok', state.prefs.lang);
      }
      return true;
    }

    state.build = createEmptyBuild();
    state.activeBuildMeta = createEmptyActiveBuildMeta();
    store.ensureValidActiveWindow();
    if (showFeedback) {
      showToast(s.toastHashInvalid, 'warning', state.prefs.lang);
    }
    return false;
  }

  async function applySharedBuildRecord(record, { showFeedback = true } = {}) {
    if (!record || typeof record.encoded !== 'string' || !record.encoded.trim()) {
      return false;
    }
    const hash = `#build=${record.encoded.trim()}`;
    const ok = await applyBuildFromHash(hash, { showFeedback });
    if (ok && typeof record.name === 'string' && record.name.trim()) {
      state.activeBuildMeta = {
        ...state.activeBuildMeta,
        name: record.name.trim(),
        isRenamed: true,
      };
    }
    return ok;
  }

  function syncUrlHashWithBuild(targetBuild = state.build) {
    const nextHash = buildToHash(targetBuild);
    if (targetBuild === state.build) {
      state.lastSyncedHash = nextHash;
    }

    const baseUrl = window.location.href.split('#')[0];
    const fullUrl = nextHash ? `${baseUrl}${nextHash}` : baseUrl;

    if (targetBuild === state.build) {
      try {
        if (window.history && typeof window.history.replaceState === 'function') {
          window.history.replaceState(null, '', fullUrl);
        } else if (nextHash) {
          window.location.hash = nextHash;
        }
      } catch {
        if (nextHash) window.location.hash = nextHash;
      }
    }

    return fullUrl;
  }

  function syncCleanPathForWindow(activeWindow) {
    if (!cleanPathsEnabled) return;
    if (typeof window === 'undefined' || !window.history || typeof window.history.replaceState !== 'function') {
      return;
    }
    const targetPath = WINDOW_PATHS[activeWindow];
    if (!targetPath || window.location.pathname === targetPath) return;
    try {
      const hash = window.location.hash || '';
      window.history.replaceState(null, '', `${targetPath}${hash}`);
    } catch {
      // Ignore History API restrictions on opaque origins
    }
  }

  function bindHashChangeListener() {
    if (typeof window === 'undefined') return () => {};
    const handler = async () => {
      const currentHash = window.location.hash || '';
      if (currentHash === state.lastSyncedHash) return;
      if (extractBuildFromHash(currentHash)) {
        store.captureBuildFeedbackSnapshot('all');
        await applyBuildFromHash(currentHash, { showFeedback: true });
        onHashChangeRender();
      } else if (!currentHash) {
        store.captureBuildFeedbackSnapshot(null);
        state.build = createEmptyBuild();
        state.lastSyncedHash = '';
        state.activeBuildMeta = createEmptyActiveBuildMeta();
        store.ensureValidActiveWindow();
        onHashChangeRender();
      }
    };
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }

  return {
    applyBuildFromHash,
    applySharedBuildRecord,
    syncUrlHashWithBuild,
    syncCleanPathForWindow,
    bindHashChangeListener,
  };
}
