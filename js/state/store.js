/**
 * Centralized Reactive App Store (aPart City v3.4 Architecture).
 *
 * Owns canonical application state, catalog hydration, snapshot helpers,
 * compatibility filtering, and build metadata invariants. Zero direct DOM
 * mutations so state transitions remain easy to reason about and unit test.
 */

import { createEmptyBuild } from '../logic/constants.js';
import { checkCompatibility } from '../logic/compatibility.js';
import { estimatePower } from '../logic/power.js';
import { canCalculateFps } from '../logic/fps.js';
import { encodeBuild, decodeBuild } from '../share/buildCodec.js';
import { loadPrefs } from '../ui/prefs.js';
import { calculateBuildPriceStats } from '../ui/format.js';
import { createEmptyActiveBuildMeta } from '../ui/activeBuildBar.js';
import { countBuildSelection } from '../ui/summaryPanel.js';
import { loadOnboardingState } from '../ui/onboarding.js';

export function createInitialState({ initialOnboarding, initialWindow, initialPrefs }) {
  return {
    db: { schema_version: 1, currency: 'IDR', components: [] },
    componentsById: new Map(),
    usingStubData: false,
    loadError: null,
    monitorsLoaded: false,
    monitorsLoading: false,
    prefs: initialPrefs,
    onboarding: initialOnboarding,
    onboardingPopup: null,
    builderJustEntered: false,
    activeWindow: initialWindow,
    fpsResolution: '1080p',
    fpsQuality: 'high',
    fpsGenre: 'all',
    monitorFilters: {
      query: '',
      brand: 'all',
      quickChip: 'all',
      sort: 'recommended',
    },
    model3dOverlay: null,
    settingsTab: null,
    showcaseTab: null,
    advisorOverlay: null,
    build: createEmptyBuild(),
    activeBuildMeta: createEmptyActiveBuildMeta(),
    drawer: null,
    drawerFilters: {
      query: '',
      brand: 'all',
      quickChip: 'all',
      onlyCompatible: false,
      sort: 'compatible-first',
    },
    modal: null,
    savedBuilds: [],
    lastSyncedHash: '',
    lastChangedCategory: null,
    prevTotalIdr: 0,
    prevPsuLoadPct: 0,
    pendingFeedbackAnimation: false,
  };
}

export function createAppStore({
  catalogManager,
  initialWindow = 'welcome',
  initialOnboarding = loadOnboardingState(),
  initialPrefs = loadPrefs(),
} = {}) {
  const state = createInitialState({
    initialOnboarding,
    initialWindow,
    initialPrefs,
  });

  const listeners = new Set();

  function subscribe(listener) {
    if (typeof listener === 'function') listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function notify(scope = 'all') {
    for (const listener of listeners) {
      listener(state, scope);
    }
  }

  function prefersReducedMotion() {
    return Boolean(
      typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
  }

  async function initCoreCatalog() {
    if (!catalogManager) return state.db;
    const result = await catalogManager.initCore();
    state.db = result.db;
    state.componentsById = result.componentsById;
    state.usingStubData = result.usingStubData;
    state.loadError = result.loadError;
    state.monitorsLoaded = Boolean(result.monitorsLoaded);
    state.monitorsLoading = false;
    notify('catalog');
    return state.db;
  }

  async function ensureMonitorsLoaded() {
    if (!catalogManager) {
      return { ok: true, loaded: true, db: state.db, componentsById: state.componentsById, error: null };
    }
    if (state.monitorsLoaded) {
      return { ok: true, loaded: true, db: state.db, componentsById: state.componentsById, error: null };
    }

    state.monitorsLoading = true;
    const result = await catalogManager.ensureMonitorsLoaded();
    state.monitorsLoading = false;
    if (result.ok) {
      state.db = result.db;
      state.componentsById = result.componentsById;
      state.monitorsLoaded = true;
      notify('catalog');
    }
    return result;
  }

  function setCustomPartPrice(componentId, priceIdr) {
    if (!catalogManager || typeof catalogManager.setCustomPrice !== 'function') return null;
    const res = catalogManager.setCustomPrice(componentId, priceIdr);
    state.db = res.db;
    state.componentsById = res.componentsById;
    notify('catalog');
    return res.componentsById.get(componentId) || null;
  }

  function resetCustomPartPrice(componentId) {
    if (!catalogManager || typeof catalogManager.resetCustomPrice !== 'function') return null;
    const res = catalogManager.resetCustomPrice(componentId);
    state.db = res.db;
    state.componentsById = res.componentsById;
    notify('catalog');
    return res.componentsById.get(componentId) || null;
  }

  function computeCurrentBuildMetrics(build = state.build) {
    const priceStats = calculateBuildPriceStats(
      build,
      state.componentsById,
      'idr',
      state.prefs.lang,
    );
    const power = estimatePower(build, state.db);
    const selectedPsu = build.psu ? state.componentsById.get(build.psu) : null;
    const selectedPsuWatts =
      selectedPsu && typeof selectedPsu.specs?.wattage === 'number'
        ? selectedPsu.specs.wattage
        : 0;
    const capacityBase = selectedPsuWatts > 0 ? selectedPsuWatts : power.recommended_psu_w;
    const rawLoadPct =
      power.estimated_w > 0 && capacityBase > 0
        ? Math.round((power.estimated_w / capacityBase) * 100)
        : 0;
    return {
      totalIdr: priceStats.hasPrices ? priceStats.totalIdr : 0,
      psuLoadPct: Math.min(100, Math.max(0, rawLoadPct)),
    };
  }

  function captureBuildFeedbackSnapshot(changedCategory = null) {
    const metrics = computeCurrentBuildMetrics(state.build);
    state.prevTotalIdr = metrics.totalIdr;
    state.prevPsuLoadPct = metrics.psuLoadPct;
    state.lastChangedCategory = changedCategory;
    state.pendingFeedbackAnimation = true;
  }

  /**
   * Applies UI-only showIgpuWarning visibility filter over pure checkCompatibility() output.
   */
  function getVisibleCompatibilityIssues(build = state.build) {
    const compatResult = checkCompatibility(build, state.db, { lang: state.prefs.lang });
    const issues = Array.isArray(compatResult?.issues) ? compatResult.issues : [];
    if (state.prefs.showIgpuWarning) return issues;
    return issues.filter((issue) => issue.id !== 'cpu-no-igpu-no-gpu');
  }

  function sanitizeBuildAgainstDb(rawBuild) {
    const encoded = encodeBuild(rawBuild || createEmptyBuild());
    return encoded ? decodeBuild(encoded, state.db) : createEmptyBuild();
  }

  function ensureValidActiveWindow() {
    if (state.activeWindow === 'fps' && !canCalculateFps(state.build, state.db).ready) {
      state.activeWindow = 'builder';
    }
  }

  function syncActiveBuildMetaAfterEdit() {
    const { totalItems } = countBuildSelection(state.build);
    if (totalItems === 0) {
      state.activeBuildMeta = createEmptyActiveBuildMeta();
      return;
    }
    if (state.activeBuildMeta.source === 'empty') {
      const carriedName =
        typeof state.activeBuildMeta.name === 'string' && state.activeBuildMeta.name.trim().length > 0
          ? state.activeBuildMeta.name.trim()
          : null;
      state.activeBuildMeta = {
        source: 'custom',
        sourceId: null,
        name: carriedName,
        isRenamed: Boolean(carriedName),
        baselineEncoded: '',
        detachedFrom: null,
      };
    }
  }

  function getDefaultSaveModalName() {
    const { totalItems } = countBuildSelection(state.build);
    if (totalItems === 0) return '';
    const meta = state.activeBuildMeta;
    const explicitName = typeof meta.name === 'string' ? meta.name.trim() : '';
    if (meta.source === 'saved' && explicitName) {
      return explicitName;
    }
    if ((meta.isRenamed || meta.source === 'custom') && explicitName) {
      return explicitName;
    }
    if (meta.source === 'custom' && meta.detachedFrom) {
      return meta.detachedFrom;
    }
    return '';
  }

  function canQuickContinueToBuilder() {
    const { totalItems } = countBuildSelection(state.build);
    return Boolean(state.onboarding.completed || totalItems > 0 || state.savedBuilds.length > 0);
  }

  return {
    state,
    subscribe,
    notify,
    prefersReducedMotion,
    initCoreCatalog,
    ensureMonitorsLoaded,
    setCustomPartPrice,
    resetCustomPartPrice,
    computeCurrentBuildMetrics,
    captureBuildFeedbackSnapshot,
    getVisibleCompatibilityIssues,
    sanitizeBuildAgainstDb,
    ensureValidActiveWindow,
    syncActiveBuildMetaAfterEdit,
    getDefaultSaveModalName,
    canQuickContinueToBuilder,
  };
}
