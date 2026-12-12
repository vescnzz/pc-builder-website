/**
 * Entry point utama aPart City (v3.0: PC Builder, Bar Rakitan Aktif, Model 3D Terpisah & FPS Calculator).
 *
 * Arsitektur v3.0:
 * - Memuat katalog dari fetch('./data/components.json') dengan fallback stubData.js hanya jika gagal.
 * - Mengimpor seluruh aturan kompatibilitas, estimasi daya, estimasi FPS, codec URL, dan storage
 *   dari js/logic/* dan js/share/* sesuai docs/CONTRACT.md tanpa duplikasi logika.
 * - Mendukung 2 Jendela Utama (PC Builder & FPS Calculator), Bar Status Rakitan Aktif (#active-build-window),
 *   Tab Pengaturan Gear (#settings-root), Overlay Model 3D Terpisah (#model3d-root),
 *   Tab Build Tersimpan & Toko (#showcase-root), Slide-Over Catalog Drawer (#drawer-root),
 *   Side Rails 1280px, dan bubble toast pojok kanan bawah.
 */

import { CATEGORIES, MAX_STORAGE_ITEMS, createEmptyBuild } from './logic/constants.js';
import { checkCompatibility } from './logic/compatibility.js';
import { estimatePower } from './logic/power.js';
import { canCalculateFps, FPS_RESOLUTIONS } from './logic/fps.js';
import {
  encodeBuild,
  decodeBuild,
  buildToHash,
  extractBuildFromHash,
} from './share/buildCodec.js';
import { saveBuild, loadBuilds, deleteBuild } from './share/storage.js';

import { STUB_DB } from './ui/stubData.js';
import { el, clearEl } from './ui/dom.js';
import { loadPrefs, savePrefs, applyPrefsToDocument } from './ui/prefs.js';
import { getStrings } from './ui/i18n.js';
import {
  formatComponentTitle,
  formatOptionalPrice,
  calculateBuildPriceStats,
} from './ui/format.js';
import { renderHeader, renderBanner, renderFooter } from './ui/header.js';
import {
  renderActiveBuildBar,
  createEmptyActiveBuildMeta,
} from './ui/activeBuildBar.js';
import { renderSideRails } from './ui/sideRails.js';
import { createBuildSheet } from './ui/buildSheet.js';
import { renderModel3dOverlay } from './ui/model3dOverlay.js';
import { renderPickerDrawer } from './ui/pickerDrawer.js';
import { renderSettingsTab } from './ui/settingsTab.js';
import { renderBuildShowcase } from './ui/buildShowcase.js';
import { createFpsView } from './ui/fpsView.js';
import { createMonitorView } from './ui/monitorView.js';
import {
  createMobileSummaryBar,
  createSummaryPanel,
  countBuildSelection,
} from './ui/summaryPanel.js';
import { renderModal } from './ui/modals.js';
import { setPartPhotoManifest } from './ui/partArt.js';
import { showToast } from './ui/toast.js';
import {
  loadOnboardingState,
  saveOnboardingState,
  getExperiencePrefsPatch,
  resolveInitialWindow,
  hasUnsavedBuildChanges,
} from './ui/onboarding.js';
import {
  createWelcomeView,
  destroyWelcomeView,
  renderOnboardingPopup,
  transitionOnboardingPopupStep,
  destroyOnboardingPopup,
} from './ui/welcomeView.js';

const DATA_URL = './data/components.json';
const PART_PHOTO_MANIFEST_URL = './assets/parts/manifest.json';

const initialOnboarding = loadOnboardingState();

const state = {
  db: { schema_version: 1, currency: 'IDR', components: [] },
  componentsById: new Map(),
  usingStubData: false,
  loadError: null,
  prefs: loadPrefs(),
  onboarding: initialOnboarding,
  onboardingPopup: null, // null | { step: 1|2|3, dir: 'fwd'|'back'|'none', triggerId: string|null, reuseSheet?: boolean, focusTargetId?: string|null }
  builderJustEntered: false,
  activeWindow: resolveInitialWindow({
    hash: typeof window !== 'undefined' ? window.location.hash : '',
    onboarding: initialOnboarding,
  }), // 'welcome' | 'builder' | 'fps'
  fpsResolution: '1080p',
  fpsQuality: 'high',
  fpsGenre: 'all', // 'all' | 'esports' | 'aaa'
  monitorFilters: {
    query: '',
    brand: 'all',
    quickChip: 'all',
    sort: 'recommended',
  },
  model3dOverlay: null, // null | { build, title: string | null, triggerId: string | null }
  settingsTab: null, // null | { triggerId: string | null }
  showcaseTab: null, // null | { selectedName: string, triggerId: string | null }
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
  lastChangedCategory: null, // null | category string | 'all'
  prevTotalIdr: 0,
  prevPsuLoadPct: 0,
  pendingFeedbackAnimation: false,
};

let activePriceAnimFrame = null;

function prefersReducedMotion() {
  return Boolean(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
}

function computeCurrentBuildMetrics(build) {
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

function cancelPriceCountUp() {
  if (activePriceAnimFrame !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(activePriceAnimFrame);
    activePriceAnimFrame = null;
  }
}

function animatePriceCountUp(fromIdr, toIdr, priceMode, lang) {
  cancelPriceCountUp();
  if (!mounts.main || priceMode === 'off' || prefersReducedMotion()) return;
  if (typeof toIdr !== 'number' || !Number.isFinite(toIdr) || toIdr <= 0) return;

  const targets = Array.from(
    mounts.main.querySelectorAll('.hero-price-value, .summary-price-total'),
  );
  if (targets.length === 0) return;

  const finalText = formatOptionalPrice(toIdr, priceMode, lang);
  if (!finalText) return;

  const safeFrom =
    typeof fromIdr === 'number' && Number.isFinite(fromIdr) && fromIdr > 0
      ? fromIdr
      : Math.round(toIdr * 0.25);

  if (safeFrom === toIdr || typeof window.requestAnimationFrame !== 'function') {
    for (const node of targets) node.textContent = finalText;
    return;
  }

  const durationMs = 320;
  const minDisplayIdr = priceMode === 'usd' ? 16000 : 1000;
  const startTime = typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

  const step = (now) => {
    const currentNow = typeof now === 'number' ? now : Date.now();
    const progress = Math.min(1, Math.max(0, (currentNow - startTime) / durationMs));
    const eased = 1 - Math.pow(1 - progress, 3);
    if (progress >= 1) {
      for (const node of targets) node.textContent = finalText;
      activePriceAnimFrame = null;
      return;
    }
    const interpolated = Math.max(minDisplayIdr, Math.round(safeFrom + (toIdr - safeFrom) * eased));
    const formatted = formatOptionalPrice(interpolated, priceMode, lang) || finalText;
    for (const node of targets) node.textContent = formatted;
    activePriceAnimFrame = window.requestAnimationFrame(step);
  };

  activePriceAnimFrame = window.requestAnimationFrame(step);
}

const mounts = {
  header: document.getElementById('app-header'),
  activeBuildBar: document.getElementById('active-build-window'),
  banner: document.getElementById('app-banner'),
  main: document.getElementById('app-main'),
  footer: document.getElementById('app-footer'),
  drawer: document.getElementById('drawer-root'),
  model3d: document.getElementById('model3d-root'),
  settings: document.getElementById('settings-root'),
  showcase: document.getElementById('showcase-root'),
  onboarding: document.getElementById('onboarding-root'),
  modal: document.getElementById('modal-root'),
};

function syncBodyOverlayLock() {
  const anyOpen = Boolean(
    state.drawer ||
      state.model3dOverlay ||
      state.settingsTab ||
      state.showcaseTab ||
      state.onboardingPopup ||
      state.modal,
  );
  document.body.classList.toggle('overlay-open', anyOpen);
}

/**
 * Mengambil issue dari checkCompatibility() dan menerapkan filter tampilan showIgpuWarning
 * di lapisan UI saja (tanpa mengubah atau menduplikasi logika di js/logic/compatibility.js).
 */
function getVisibleCompatibilityIssues(build) {
  const compatResult = checkCompatibility(build, state.db);
  const issues = Array.isArray(compatResult?.issues) ? compatResult.issues : [];
  if (state.prefs.showIgpuWarning) return issues;
  return issues.filter((issue) => issue.id !== 'cpu-no-igpu-no-gpu');
}

async function loadComponentDatabase() {
  try {
    const response = await fetch(DATA_URL, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const parsed = await response.json();
    if (!parsed || !Array.isArray(parsed.components) || parsed.components.length === 0) {
      throw new Error('Invalid catalog JSON');
    }
    state.db = parsed;
    state.usingStubData = false;
    state.loadError = null;
  } catch (err) {
    state.db = STUB_DB;
    state.usingStubData = true;
    state.loadError = err instanceof Error ? err.message : String(err);
  }

  state.componentsById = new Map();
  for (const comp of state.db.components) {
    if (comp && typeof comp.id === 'string') {
      state.componentsById.set(comp.id, comp);
    }
  }
}

async function loadPartPhotoManifest() {
  try {
    const response = await fetch(PART_PHOTO_MANIFEST_URL, { cache: 'no-cache' });
    if (!response.ok) {
      setPartPhotoManifest({});
      return;
    }
    const parsed = await response.json();
    setPartPhotoManifest(parsed && typeof parsed === 'object' ? parsed : {});
  } catch {
    setPartPhotoManifest({});
  }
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

function applyBuildFromHash(hash, { showFeedback = true } = {}) {
  const payload = extractBuildFromHash(hash || '');
  if (!payload) return false;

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
    destroyWelcomeView();
    destroyOnboardingPopup();
    state.onboardingPopup = null;
    state.activeWindow = 'builder';
    ensureValidActiveWindow();
    if (showFeedback) {
      showToast(s.toastHashLoaded(totalItems), 'ok', state.prefs.lang);
    }
    return true;
  }

  state.build = createEmptyBuild();
  state.activeBuildMeta = createEmptyActiveBuildMeta();
  ensureValidActiveWindow();
  if (showFeedback) {
    showToast(s.toastHashInvalid, 'warning', state.prefs.lang);
  }
  return false;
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

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut fallback execCommand
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return Boolean(copied);
  } catch {
    return false;
  }
}

/* ==================== Navigasi Jendela (Welcome | PC Builder | FPS) & Pop-Up Pertanyaan ==================== */

function canQuickContinueToBuilder() {
  const { totalItems } = countBuildSelection(state.build);
  return Boolean(state.onboarding.completed || totalItems > 0 || state.savedBuilds.length > 0);
}

function requestOverwriteOrRun(targetLabel, applyFn) {
  if (hasUnsavedBuildChanges(state.build, state.activeBuildMeta)) {
    const { totalItems } = countBuildSelection(state.build);
    state.modal = {
      type: 'confirm-overwrite',
      targetLabel,
      totalItems,
      onProceed: () => {
        state.modal = null;
        applyFn();
      },
    };
    renderModalOnly();
    syncBodyOverlayLock();
    return;
  }
  applyFn();
}

function openWelcomePage() {
  destroyWelcomeView();
  destroyOnboardingPopup();
  state.onboardingPopup = null;
  state.drawer = null;
  state.settingsTab = null;
  state.showcaseTab = null;
  state.model3dOverlay = null;
  state.activeWindow = 'welcome';
  renderAll();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openOnboardingPopup(initialStep = 1, triggerId = null) {
  state.drawer = null;
  state.settingsTab = null;
  state.showcaseTab = null;
  state.model3dOverlay = null;
  const safeStep = initialStep === 2 || initialStep === 3 ? initialStep : 1;
  state.onboardingPopup = {
    step: safeStep,
    dir: 'fwd',
    triggerId: triggerId || (safeStep === 3 ? 'btn-hero-change-presets' : 'btn-welcome-start'),
    reuseSheet: false,
    focusTargetId: null,
  };
  renderHeaderOnly();
  renderDrawerOnly();
  renderSettingsOnly();
  renderShowcaseOnly();
  renderModel3dOnly();
  renderOnboardingPopupOnly();
  syncBodyOverlayLock();
}

function closeOnboardingPopup() {
  state.onboardingPopup = null;
  renderOnboardingPopupOnly();
  syncBodyOverlayLock();
}

function enterBuilderWithSimpleTransition({ markCompleted = true } = {}) {
  const wasWelcome = state.activeWindow === 'welcome';
  destroyWelcomeView();
  destroyOnboardingPopup();
  state.onboardingPopup = null;
  state.drawer = null;
  state.settingsTab = null;
  state.showcaseTab = null;
  state.model3dOverlay = null;
  if (markCompleted && !state.onboarding.completed) {
    state.onboarding = saveOnboardingState({
      ...state.onboarding,
      completed: true,
    });
  }
  state.activeWindow = 'builder';
  state.builderJustEntered = wasWelcome;
  renderAll();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function handleKeepCurrentBuild() {
  const s = getStrings(state.prefs.lang);
  const wasWelcome = state.activeWindow === 'welcome';
  const popupWasOpen = Boolean(state.onboardingPopup);
  destroyWelcomeView();
  destroyOnboardingPopup();
  state.onboardingPopup = null;
  state.onboarding = saveOnboardingState({
    ...state.onboarding,
    completed: true,
  });
  if (wasWelcome) {
    state.activeWindow = 'builder';
    state.builderJustEntered = true;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'auto' });
  } else {
    renderHeaderOnly();
    renderWorkspaceOnly();
    renderOnboardingPopupOnly();
    syncBodyOverlayLock();
  }
  if (popupWasOpen) {
    showToast(s.onboarding.toastPreferencesSaved, 'ok', state.prefs.lang);
  }
}

function handleOnboardingBack() {
  if (!state.onboardingPopup) return;
  const step = state.onboardingPopup.step;
  if (step === 3 || step === 2) {
    const nextStep = step - 1;
    transitionOnboardingPopupStep(mounts.onboarding, 'back', () => {
      if (!state.onboardingPopup) return;
      state.onboardingPopup = {
        ...state.onboardingPopup,
        step: nextStep,
        dir: 'back',
        reuseSheet: true,
        focusTargetId: null,
      };
      renderOnboardingPopupOnly();
    });
    return;
  }
  closeOnboardingPopup();
}

function handleSelectOnboardingExperience(experience) {
  state.onboarding = saveOnboardingState({
    ...state.onboarding,
    experience,
  });
  const prefsPatch = getExperiencePrefsPatch(experience);
  state.prefs = savePrefs({ ...state.prefs, ...prefsPatch });
  applyPrefsToDocument(state.prefs);
  transitionOnboardingPopupStep(mounts.onboarding, 'fwd', () => {
    if (!state.onboardingPopup) return;
    state.onboardingPopup = {
      ...state.onboardingPopup,
      step: 2,
      dir: 'fwd',
      reuseSheet: true,
      focusTargetId: null,
    };
    renderHeaderOnly();
    if (state.activeWindow !== 'welcome') {
      renderWorkspaceOnly();
    }
    renderOnboardingPopupOnly();
  });
}

function handleSelectOnboardingPurpose(purpose) {
  state.onboarding = saveOnboardingState({
    ...state.onboarding,
    purpose,
  });
  transitionOnboardingPopupStep(mounts.onboarding, 'fwd', () => {
    if (!state.onboardingPopup) return;
    state.onboardingPopup = {
      ...state.onboardingPopup,
      step: 3,
      dir: 'fwd',
      reuseSheet: true,
      focusTargetId: null,
    };
    if (state.activeWindow === 'builder') {
      renderWorkspaceOnly();
    }
    renderOnboardingPopupOnly();
  });
}

function handleChangeOnboardingPurposeFilter(purpose) {
  state.onboarding = saveOnboardingState({
    ...state.onboarding,
    purpose,
  });
  if (state.onboardingPopup) {
    state.onboardingPopup = {
      ...state.onboardingPopup,
      step: 3,
      dir: 'none',
      reuseSheet: true,
      focusTargetId: `btn-step3-purpose-${purpose}`,
    };
    renderOnboardingPopupOnly();
  }
  if (state.activeWindow === 'builder') {
    renderWorkspaceOnly();
  }
}

function handlePickOnboardingPreset(preset) {
  if (!preset || !preset.build) return;
  const title = preset.title[state.prefs.lang] || preset.title.id;
  requestOverwriteOrRun(title, () => {
    const wasWelcome = state.activeWindow === 'welcome';
    destroyWelcomeView();
    destroyOnboardingPopup();
    state.onboardingPopup = null;
    state.onboarding = saveOnboardingState({
      ...state.onboarding,
      purpose: preset.purpose || state.onboarding.purpose || 'gaming',
      completed: true,
    });
    state.activeWindow = 'builder';
    state.builderJustEntered = wasWelcome;
    applyPreset(preset);
    window.scrollTo({ top: 0, behavior: 'auto' });
  });
}

function handleHeroApplyPreset(preset) {
  if (!preset || !preset.build) return;
  const title = preset.title[state.prefs.lang] || preset.title.id;
  requestOverwriteOrRun(title, () => {
    applyPreset(preset);
  });
}

function handleStartEmptyFromOnboarding() {
  const s = getStrings(state.prefs.lang);
  requestOverwriteOrRun(s.onboarding.emptyCardTitle, () => {
    const wasWelcome = state.activeWindow === 'welcome';
    destroyWelcomeView();
    destroyOnboardingPopup();
    state.onboardingPopup = null;
    state.onboarding = saveOnboardingState({
      ...state.onboarding,
      completed: true,
    });
    captureBuildFeedbackSnapshot(null);
    state.build = createEmptyBuild();
    state.activeBuildMeta = createEmptyActiveBuildMeta();
    state.drawer = null;
    state.activeWindow = 'builder';
    state.builderJustEntered = wasWelcome;
    syncUrlHashWithBuild();
    if (state.onboarding.experience && s.onboarding?.experiences?.[state.onboarding.experience]) {
      const expTitle = s.onboarding.experiences[state.onboarding.experience].title;
      showToast(s.onboarding.toastSetupReady(expTitle), 'ok', state.prefs.lang);
    }
    renderAll();
    window.scrollTo({ top: 0, behavior: 'auto' });
  });
}

function switchWindow(nextWindow) {
  const s = getStrings(state.prefs.lang);
  if (nextWindow === 'welcome') {
    openWelcomePage();
    return;
  }
  if (nextWindow === 'onboarding') {
    openOnboardingPopup(1, 'btn-welcome-start');
    return;
  }
  if (nextWindow === 'monitor') {
    destroyWelcomeView();
    destroyOnboardingPopup();
    state.onboardingPopup = null;
    state.drawer = null;
    state.settingsTab = null;
    state.showcaseTab = null;
    state.model3dOverlay = null;
    if (!state.onboarding.completed) {
      state.onboarding = saveOnboardingState({
        ...state.onboarding,
        completed: true,
      });
    }
    state.activeWindow = 'monitor';
    renderHeaderOnly();
    renderActiveBuildBarOnly();
    renderWorkspaceOnly();
    renderDrawerOnly();
    renderOnboardingPopupOnly();
    syncBodyOverlayLock();
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }
  if (nextWindow === 'fps') {
    const status = canCalculateFps(state.build, state.db);
    if (!status.ready) {
      // Tetap di PC Builder dan tampilkan bubble merah di pojok kanan bawah
      showToast(s.fpsNotReadyToast, 'error', state.prefs.lang, 3800);
      return;
    }
    destroyWelcomeView();
    destroyOnboardingPopup();
    state.onboardingPopup = null;
    state.drawer = null;
    state.activeWindow = 'fps';
    renderHeaderOnly();
    renderActiveBuildBarOnly();
    renderWorkspaceOnly();
    renderDrawerOnly();
    renderOnboardingPopupOnly();
    syncBodyOverlayLock();
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }

  enterBuilderWithSimpleTransition({ markCompleted: true });
}

/* ==================== Personalisasi, Model 3D, Settings Tab & Showcase Tab ==================== */

function updatePrefs(patch) {
  const prev = state.prefs;
  state.prefs = savePrefs({ ...state.prefs, ...patch });
  applyPrefsToDocument(state.prefs);

  document.title = 'aPart City | PC Builder, Monitor & FPS Calculator';

  const needsFullRender =
    prev.lang !== state.prefs.lang ||
    prev.priceMode !== state.prefs.priceMode ||
    prev.compatLock !== state.prefs.compatLock ||
    prev.showIgpuWarning !== state.prefs.showIgpuWarning ||
    prev.showComponentDescriptions !== state.prefs.showComponentDescriptions;

  if (needsFullRender) {
    renderAll();
  } else {
    renderHeaderOnly();
    if (state.settingsTab) renderSettingsOnly();
  }
}

function openModel3dViewer(targetBuild = state.build, title = null, triggerId = 'btn-open-3d-viewer') {
  state.model3dOverlay = { build: targetBuild, title, triggerId };
  renderModel3dOnly();
  syncBodyOverlayLock();
}

function closeModel3dViewer() {
  state.model3dOverlay = null;
  renderModel3dOnly();
  syncBodyOverlayLock();
}

function openSettingsTab(triggerId = 'btn-open-settings') {
  state.settingsTab = { triggerId };
  renderHeaderOnly();
  renderSettingsOnly();
  syncBodyOverlayLock();
}

function closeSettingsTab() {
  state.settingsTab = null;
  renderHeaderOnly();
  renderSettingsOnly();
  syncBodyOverlayLock();
}

function openShowcaseTab(selectedName = '__active__', triggerId = 'btn-open-showcase') {
  state.savedBuilds = loadBuilds();
  const resolvedSelected =
    selectedName === '__first_saved__'
      ? state.savedBuilds[0]?.name || '__active__'
      : selectedName || '__active__';
  state.showcaseTab = { selectedName: resolvedSelected, triggerId };
  renderHeaderOnly();
  renderActiveBuildBarOnly();
  renderShowcaseOnly();
  syncBodyOverlayLock();
}

function closeShowcaseTab() {
  state.showcaseTab = null;
  renderHeaderOnly();
  renderShowcaseOnly();
  syncBodyOverlayLock();
}

/* ==================== Build & Slide-Over Drawer ==================== */

function openDrawer(category, storageReplaceIndex = null, triggerId = null) {
  if (!CATEGORIES.includes(category)) return;
  state.drawer = { category, storageReplaceIndex, triggerId };
  state.drawerFilters = {
    query: '',
    brand: 'all',
    quickChip: 'all',
    onlyCompatible: false,
    sort: 'compatible-first',
  };
  renderWorkspaceOnly();
  renderDrawerOnly();
  syncBodyOverlayLock();
}

function closeDrawer() {
  state.drawer = null;
  renderWorkspaceOnly();
  renderDrawerOnly();
  syncBodyOverlayLock();
}

function updateDrawerFilters(patch) {
  state.drawerFilters = { ...state.drawerFilters, ...patch };
  return state.drawerFilters;
}

function applyPreset(preset) {
  if (!preset || !preset.build) return;
  const s = getStrings(state.prefs.lang);
  captureBuildFeedbackSnapshot('all');
  const sanitized = sanitizeBuildAgainstDb(preset.build);
  state.build = sanitized;
  state.drawer = null;
  const title = preset.title[state.prefs.lang] || preset.title.id;
  state.activeBuildMeta = {
    source: 'preset',
    sourceId: preset.id || null,
    name: preset.title?.id || title || null,
    baselineEncoded: encodeBuild(sanitized),
    detachedFrom: null,
  };
  syncUrlHashWithBuild();
  showToast(s.presetLoadedToast(title), 'ok', state.prefs.lang);
  renderAll();
}

function selectSingleComponent(cat, componentId) {
  if (!CATEGORIES.includes(cat) || cat === 'storage') return;
  captureBuildFeedbackSnapshot(cat);
  state.build = { ...state.build, [cat]: componentId };
  state.drawer = null;
  syncActiveBuildMetaAfterEdit();
  syncUrlHashWithBuild();
  renderActiveBuildBarOnly();
  renderWorkspaceOnly();
  renderDrawerOnly();
  syncBodyOverlayLock();
}

function removeSingleComponent(cat) {
  if (!CATEGORIES.includes(cat) || cat === 'storage') return;
  captureBuildFeedbackSnapshot(null);
  state.build = { ...state.build, [cat]: null };
  syncActiveBuildMetaAfterEdit();
  syncUrlHashWithBuild();
  ensureValidActiveWindow();
  renderHeaderOnly();
  renderActiveBuildBarOnly();
  renderWorkspaceOnly();
  if (state.drawer) renderDrawerOnly();
}

function selectMonitorComponent(monitorId) {
  const comp = state.componentsById.get(monitorId);
  if (!comp || comp.category !== 'monitor') return;
  const s = getStrings(state.prefs.lang);
  captureBuildFeedbackSnapshot('monitor');
  state.build = { ...state.build, monitor: comp.id };
  if (FPS_RESOLUTIONS.includes(comp.specs?.resolution)) {
    state.fpsResolution = comp.specs.resolution;
  }
  syncActiveBuildMetaAfterEdit();
  syncUrlHashWithBuild();
  showToast(s.monitorView.toastSelected(formatComponentTitle(comp)), 'ok', state.prefs.lang);
  renderHeaderOnly();
  renderActiveBuildBarOnly();
  renderWorkspaceOnly();
}

function clearMonitorComponent() {
  if (!state.build.monitor) return;
  const s = getStrings(state.prefs.lang);
  captureBuildFeedbackSnapshot(null);
  const nextBuild = { ...state.build };
  delete nextBuild.monitor;
  state.build = nextBuild;
  syncActiveBuildMetaAfterEdit();
  syncUrlHashWithBuild();
  showToast(s.monitorView.toastCleared, 'info', state.prefs.lang);
  renderHeaderOnly();
  renderActiveBuildBarOnly();
  renderWorkspaceOnly();
}

function updateMonitorFilters(patch) {
  state.monitorFilters = { ...state.monitorFilters, ...patch };
  return state.monitorFilters;
}

function addOrReplaceStorage(componentId) {
  const s = getStrings(state.prefs.lang);
  const current = Array.isArray(state.build.storage) ? [...state.build.storage] : [];
  const replaceIdx = state.drawer ? state.drawer.storageReplaceIndex : null;

  if (replaceIdx !== null && replaceIdx >= 0 && replaceIdx < current.length) {
    captureBuildFeedbackSnapshot('storage');
    current[replaceIdx] = componentId;
    state.build = { ...state.build, storage: current };
    state.drawer = null;
    syncActiveBuildMetaAfterEdit();
    syncUrlHashWithBuild();
    renderActiveBuildBarOnly();
    renderWorkspaceOnly();
    renderDrawerOnly();
    syncBodyOverlayLock();
    return;
  }

  if (current.length >= MAX_STORAGE_ITEMS) {
    showToast(s.toastStorageFull(MAX_STORAGE_ITEMS), 'warning', state.prefs.lang);
    return;
  }

  captureBuildFeedbackSnapshot('storage');
  current.push(componentId);
  state.build = { ...state.build, storage: current };
  const comp = state.componentsById.get(componentId);
  showToast(
    s.toastStorageAdded(comp ? formatComponentTitle(comp) : componentId, current.length, MAX_STORAGE_ITEMS),
    'ok',
    state.prefs.lang,
  );
  state.drawer = null;
  syncActiveBuildMetaAfterEdit();
  syncUrlHashWithBuild();
  renderActiveBuildBarOnly();
  renderWorkspaceOnly();
  renderDrawerOnly();
  syncBodyOverlayLock();
}

function cancelReplaceStorageInDrawer() {
  if (!state.drawer) return;
  state.drawer = { ...state.drawer, storageReplaceIndex: null };
  renderDrawerOnly();
}

function removeStorageAt(index) {
  const current = Array.isArray(state.build.storage) ? [...state.build.storage] : [];
  if (index < 0 || index >= current.length) return;
  captureBuildFeedbackSnapshot(null);
  current.splice(index, 1);
  state.build = { ...state.build, storage: current };
  syncActiveBuildMetaAfterEdit();
  syncUrlHashWithBuild();
  renderActiveBuildBarOnly();
  renderWorkspaceOnly();
  if (state.drawer && state.drawer.category === 'storage') {
    state.drawer = { ...state.drawer, storageReplaceIndex: null };
    renderDrawerOnly();
  }
}

/* ==================== Simpan, Rename, Duplikat, Ekspor/Impor, Link, Reset ==================== */

async function handleCopyLink(targetBuild = state.build) {
  const s = getStrings(state.prefs.lang);
  const { totalItems } = countBuildSelection(targetBuild);
  if (totalItems === 0) {
    showToast(s.toastCopyEmpty, 'warning', state.prefs.lang);
    return;
  }

  const fullUrl = syncUrlHashWithBuild(targetBuild);
  const copied = await copyTextToClipboard(fullUrl);
  if (copied) {
    showToast(s.toastCopyOk, 'ok', state.prefs.lang);
  } else {
    state.modal = { type: 'copy-fallback', url: fullUrl };
    renderModalOnly();
    syncBodyOverlayLock();
  }
}

async function handleCopyShoppingList(text) {
  const s = getStrings(state.prefs.lang);
  const copied = await copyTextToClipboard(text);
  if (copied) {
    showToast(s.showcaseCopyShopOk, 'ok', state.prefs.lang);
  } else {
    showToast(s.toastCopyManual, 'info', state.prefs.lang);
  }
}

function openSaveModal(prefillName = null, extra = {}) {
  state.savedBuilds = loadBuilds();
  const initialName =
    typeof prefillName === 'string' ? prefillName : getDefaultSaveModalName();
  state.modal = {
    type: 'save',
    error: null,
    initialName,
    renamingName: null,
    importOpen: false,
    importError: null,
    afterSaveAction: typeof extra.afterSaveAction === 'function' ? extra.afterSaveAction : null,
    afterSaveLabel: typeof extra.afterSaveLabel === 'string' ? extra.afterSaveLabel : null,
  };
  renderModalOnly();
  syncBodyOverlayLock();
}

function openResetModal() {
  state.modal = { type: 'reset' };
  renderModalOnly();
  syncBodyOverlayLock();
}

function closeModal() {
  state.modal = null;
  renderModalOnly();
  syncBodyOverlayLock();
}

function handleSaveBuildSubmit(name) {
  const s = getStrings(state.prefs.lang);
  const result = saveBuild(name, state.build);
  state.savedBuilds = Array.isArray(result.builds) ? result.builds : loadBuilds();

  if (!result.ok) {
    state.modal = {
      ...state.modal,
      type: 'save',
      initialName: typeof name === 'string' ? name : '',
      error: result.error || 'Nama build tidak boleh kosong.',
    };
    renderModalOnly();
    return;
  }

  const savedName = name.trim();
  const afterSaveAction = state.modal?.afterSaveAction || null;
  const { totalItems } = countBuildSelection(state.build);
  state.activeBuildMeta =
    totalItems > 0
      ? {
          source: 'saved',
          sourceId: null,
          name: savedName,
          baselineEncoded: encodeBuild(state.build),
          detachedFrom: null,
        }
      : createEmptyActiveBuildMeta();
  state.modal = null;

  if (typeof afterSaveAction === 'function') {
    showToast(s.toastSavedBeforeSwitch(savedName), 'ok', state.prefs.lang);
    afterSaveAction();
    return;
  }

  state.showcaseTab = {
    selectedName: savedName,
    triggerId: state.activeWindow === 'fps' ? 'btn-active-bar-switch' : 'btn-open-save-modal',
  };
  showToast(s.toastSaved(savedName), 'ok', state.prefs.lang);
  renderAll();
}

function handleLoadSavedBuild(entry) {
  if (!entry || !entry.build) return;
  const s = getStrings(state.prefs.lang);
  captureBuildFeedbackSnapshot('all');
  const sanitized = sanitizeBuildAgainstDb(entry.build);
  const { totalItems } = countBuildSelection(sanitized);
  state.build = sanitized;
  if (sanitized.monitor) {
    const monComp = state.componentsById.get(sanitized.monitor);
    if (monComp && FPS_RESOLUTIONS.includes(monComp.specs?.resolution)) {
      state.fpsResolution = monComp.specs.resolution;
    }
  }
  state.activeBuildMeta =
    totalItems > 0
      ? {
          source: 'saved',
          sourceId: null,
          name: entry.name,
          baselineEncoded: encodeBuild(sanitized),
          detachedFrom: null,
        }
      : createEmptyActiveBuildMeta();
  state.drawer = null;
  state.modal = null;
  state.onboardingPopup = null;
  state.showcaseTab = null;
  state.model3dOverlay = null;
  ensureValidActiveWindow();
  syncUrlHashWithBuild();
  showToast(s.toastLoaded(entry.name), 'ok', state.prefs.lang);
  renderAll();
}

function handleDeleteSavedBuild(name) {
  const s = getStrings(state.prefs.lang);
  const result = deleteBuild(name);
  state.savedBuilds = Array.isArray(result.builds) ? result.builds : loadBuilds();
  if (state.showcaseTab && state.showcaseTab.selectedName === name) {
    state.showcaseTab = { ...state.showcaseTab, selectedName: '__active__' };
  }
  if (
    result.ok &&
    state.activeBuildMeta.source === 'saved' &&
    state.activeBuildMeta.name === name
  ) {
    const { totalItems } = countBuildSelection(state.build);
    state.activeBuildMeta =
      totalItems > 0
        ? {
            source: 'custom',
            sourceId: null,
            name: null,
            baselineEncoded: '',
            detachedFrom: name,
          }
        : createEmptyActiveBuildMeta();
    if (state.modal && state.modal.type === 'save' && !state.modal.initialName) {
      state.modal = { ...state.modal, initialName: name };
    }
  }
  if (result.ok) {
    showToast(s.toastDeleted(name), 'info', state.prefs.lang);
  } else {
    showToast(result.error || 'Error', 'error', state.prefs.lang);
  }
  renderAll();
}

function handleRenameActiveBuild(rawNewName) {
  const s = getStrings(state.prefs.lang);
  const trimmed = typeof rawNewName === 'string' ? rawNewName.trim() : '';
  const meta = state.activeBuildMeta || createEmptyActiveBuildMeta();

  const restoreRenameButtonFocus = () => {
    const btn = document.getElementById('btn-active-bar-rename');
    if (btn && typeof btn.focus === 'function') {
      btn.focus({ preventScroll: true });
    }
  };

  if (meta.source === 'saved' && meta.name) {
    const oldName = meta.name;
    if (!trimmed) {
      showToast(s.toastRenameEmpty, 'warning', state.prefs.lang);
      return { ok: false };
    }
    if (trimmed === oldName) {
      renderActiveBuildBarOnly();
      restoreRenameButtonFocus();
      return { ok: true };
    }

    state.savedBuilds = loadBuilds();
    const collision = state.savedBuilds.some((b) => b.name === trimmed && b.name !== oldName);
    if (collision) {
      showToast(s.toastRenameConflict(trimmed), 'error', state.prefs.lang);
      return { ok: false };
    }

    const target = state.savedBuilds.find((b) => b.name === oldName);
    if (target) {
      const saveRes = saveBuild(trimmed, target.build);
      if (!saveRes.ok) {
        showToast(saveRes.error || 'Error', 'error', state.prefs.lang);
        return { ok: false };
      }
      const delRes = deleteBuild(oldName);
      state.savedBuilds = Array.isArray(delRes.builds) ? delRes.builds : loadBuilds();
    }

    state.activeBuildMeta = {
      ...meta,
      name: trimmed,
      isRenamed: true,
    };
    if (state.showcaseTab && state.showcaseTab.selectedName === oldName) {
      state.showcaseTab = { ...state.showcaseTab, selectedName: trimmed };
    }
    if (state.modal && state.modal.type === 'save' && state.modal.initialName === oldName) {
      state.modal = { ...state.modal, initialName: trimmed };
    }

    showToast(s.toastRenamed(oldName, trimmed), 'ok', state.prefs.lang);
    renderHeaderOnly();
    renderActiveBuildBarOnly();
    if (state.showcaseTab) renderShowcaseOnly();
    if (state.modal) renderModalOnly();
    restoreRenameButtonFocus();
    return { ok: true };
  }

  if (!trimmed) {
    state.activeBuildMeta = {
      ...meta,
      name: null,
      isRenamed: false,
    };
    renderActiveBuildBarOnly();
    restoreRenameButtonFocus();
    return { ok: true };
  }

  state.activeBuildMeta = {
    ...meta,
    name: trimmed,
    isRenamed: true,
    detachedFrom: null,
  };
  showToast(s.toastBuildNamed(trimmed), 'ok', state.prefs.lang);
  renderActiveBuildBarOnly();
  restoreRenameButtonFocus();
  return { ok: true };
}

function handleStartRenameBuild(name) {
  if (!state.modal || state.modal.type !== 'save') return;
  state.modal = { ...state.modal, renamingName: name, error: null };
  renderModalOnly();
}

function handleCommitRenameBuild(oldName, rawNewName) {
  const s = getStrings(state.prefs.lang);
  const newName = typeof rawNewName === 'string' ? rawNewName.trim() : '';
  if (!newName) {
    state.modal = {
      ...state.modal,
      error: state.prefs.lang === 'en' ? 'Build name cannot be empty.' : 'Nama build tidak boleh kosong.',
    };
    renderModalOnly();
    return;
  }
  if (newName === oldName) {
    state.modal = { ...state.modal, renamingName: null, error: null };
    renderModalOnly();
    return;
  }

  const target = state.savedBuilds.find((b) => b.name === oldName);
  if (!target) return;

  const saveRes = saveBuild(newName, target.build);
  if (!saveRes.ok) {
    state.modal = { ...state.modal, error: saveRes.error };
    renderModalOnly();
    return;
  }
  const delRes = deleteBuild(oldName);
  state.savedBuilds = Array.isArray(delRes.builds) ? delRes.builds : loadBuilds();
  if (state.activeBuildMeta.source === 'saved' && state.activeBuildMeta.name === oldName) {
    state.activeBuildMeta = { ...state.activeBuildMeta, name: newName };
  }
  if (state.showcaseTab && state.showcaseTab.selectedName === oldName) {
    state.showcaseTab = { ...state.showcaseTab, selectedName: newName };
  }
  const nextInitialName =
    state.modal && state.modal.initialName === oldName ? newName : state.modal?.initialName;
  state.modal = {
    ...state.modal,
    initialName: nextInitialName,
    renamingName: null,
    error: null,
  };
  showToast(s.toastRenamed(oldName, newName), 'ok', state.prefs.lang);
  renderAll();
}

function handleDuplicateSavedBuild(entry) {
  if (!entry || !entry.build) return;
  const s = getStrings(state.prefs.lang);
  const existingNames = new Set(state.savedBuilds.map((b) => b.name));
  const suffix = state.prefs.lang === 'en' ? 'Copy' : 'Salinan';
  let candidate = `${entry.name} - ${suffix}`;
  let counter = 2;
  while (existingNames.has(candidate)) {
    candidate = `${entry.name} - ${suffix} ${counter}`;
    counter += 1;
  }

  const res = saveBuild(candidate, entry.build);
  state.savedBuilds = Array.isArray(res.builds) ? res.builds : loadBuilds();
  if (res.ok) {
    showToast(s.toastDuplicated(candidate), 'ok', state.prefs.lang);
    renderAll();
  } else {
    state.modal = { ...state.modal, error: res.error };
    renderModalOnly();
  }
}

function handleExportBuildsJson() {
  const s = getStrings(state.prefs.lang);
  const builds = loadBuilds();
  const payload = JSON.stringify(builds, null, 2);

  try {
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apart-city-builds.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(s.toastExported, 'ok', state.prefs.lang);
  } catch {
    copyTextToClipboard(payload).then(() => {
      showToast(s.toastExported, 'ok', state.prefs.lang);
    });
  }
}

function handleToggleImportBox(open) {
  if (!state.modal || state.modal.type !== 'save') return;
  state.modal = { ...state.modal, importOpen: Boolean(open), importError: null };
  renderModalOnly();
}

function handleImportBuildsJson(rawText) {
  const s = getStrings(state.prefs.lang);
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    state.modal = { ...state.modal, importError: s.toastImportError };
    renderModalOnly();
    return;
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray(parsed.builds)
      ? parsed.builds
      : null;

  if (!list) {
    state.modal = { ...state.modal, importError: s.toastImportError };
    renderModalOnly();
    return;
  }

  let importedCount = 0;
  for (const item of list) {
    if (!item || typeof item !== 'object' || typeof item.name !== 'string') continue;
    const cleanName = item.name.trim();
    if (!cleanName) continue;
    const safeBuild = sanitizeBuildAgainstDb(item.build);
    const res = saveBuild(cleanName, safeBuild);
    if (res.ok) importedCount += 1;
  }

  if (importedCount === 0) {
    state.modal = { ...state.modal, importError: s.toastImportError };
    renderModalOnly();
    return;
  }

  state.savedBuilds = loadBuilds();
  state.modal = { ...state.modal, importOpen: false, importError: null };
  showToast(s.toastImported(importedCount), 'ok', state.prefs.lang);
  renderAll();
}

function handleConfirmReset() {
  const s = getStrings(state.prefs.lang);
  captureBuildFeedbackSnapshot(null);
  state.build = createEmptyBuild();
  state.activeBuildMeta = createEmptyActiveBuildMeta();
  state.drawer = null;
  state.modal = null;
  state.model3dOverlay = null;
  ensureValidActiveWindow();
  syncUrlHashWithBuild();
  showToast(s.toastResetDone, 'info', state.prefs.lang);
  renderAll();
}

/* ==================== Render Selektif (Scroll-Preserving) ==================== */

function renderHeaderOnly() {
  const activeInHeaderId =
    mounts.header &&
    document.activeElement instanceof HTMLElement &&
    mounts.header.contains(document.activeElement) &&
    document.activeElement.id
      ? document.activeElement.id
      : null;

  const { totalItems } = countBuildSelection(state.build);
  renderHeader(mounts.header, {
    prefs: state.prefs,
    activeWindow: state.activeWindow,
    settingsOpen: Boolean(state.settingsTab),
    showcaseOpen: Boolean(state.showcaseTab),
    savedCount: state.savedBuilds.length,
    canQuickContinue: canQuickContinueToBuilder(),
    pickedCount: totalItems,
    onSwitchWindow: switchWindow,
    onKeepCurrentBuild: handleKeepCurrentBuild,
    onGoWelcome: openWelcomePage,
    onOpenSettings: openSettingsTab,
    onOpenShowcase: openShowcaseTab,
    onUpdatePrefs: updatePrefs,
  });

  if (activeInHeaderId) {
    const restored = document.getElementById(activeInHeaderId);
    if (restored && typeof restored.focus === 'function') {
      restored.focus({ preventScroll: true });
    }
  }
}

function renderActiveBuildBarOnly() {
  if (!mounts.activeBuildBar) return;

  if (state.activeWindow === 'welcome') {
    clearEl(mounts.activeBuildBar);
    return;
  }

  const prevScrollX = window.scrollX;
  const prevScrollY = window.scrollY;
  const activeInBarId =
    document.activeElement instanceof HTMLElement &&
    mounts.activeBuildBar.contains(document.activeElement) &&
    document.activeElement.id
      ? document.activeElement.id
      : null;

  renderActiveBuildBar(mounts.activeBuildBar, {
    build: state.build,
    activeBuildMeta: state.activeBuildMeta,
    savedCount: state.savedBuilds.length,
    lang: state.prefs.lang,
    onOpenSaveModal: (prefillName) => openSaveModal(prefillName),
    onRenameActiveBuild: handleRenameActiveBuild,
    onOpenShowcase: (targetName, triggerId) => {
      const resolvedTarget =
        targetName === '__first_saved__' && state.savedBuilds.length > 0
          ? state.savedBuilds[0].name
          : targetName || '__active__';
      openShowcaseTab(resolvedTarget, triggerId || 'btn-active-bar-switch');
    },
  });

  if (activeInBarId) {
    const restored = document.getElementById(activeInBarId);
    if (restored && typeof restored.focus === 'function') {
      restored.focus({ preventScroll: true });
    }
  }

  if (window.scrollX !== prevScrollX || window.scrollY !== prevScrollY) {
    window.scrollTo(prevScrollX, prevScrollY);
  }
}

function renderBannerAndFooter() {
  renderBanner(mounts.banner, {
    lang: state.prefs.lang,
    usingStubData: state.usingStubData,
    loadError: state.loadError,
  });

  renderFooter(mounts.footer, {
    lang: state.prefs.lang,
    totalComponents: state.db.components.length,
    usingStubData: state.usingStubData,
  });
}

function renderWorkspaceOnly() {
  if (!mounts.main) return;

  ensureValidActiveWindow();

  const prevScrollX = window.scrollX;
  const prevScrollY = window.scrollY;
  const activeInMainId =
    state.activeWindow === 'fps' &&
    document.activeElement instanceof HTMLElement &&
    mounts.main.contains(document.activeElement) &&
    document.activeElement.id
      ? document.activeElement.id
      : null;

  clearEl(mounts.main);

  // Tampilan 0: Halaman Sambutan (Welcome Stage + 1.5s Intro + Button-Free 4-Slide Loop)
  if (state.activeWindow === 'welcome') {
    cancelPriceCountUp();
    state.lastChangedCategory = null;
    state.pendingFeedbackAnimation = false;
    state.builderJustEntered = false;
    const { totalItems } = countBuildSelection(state.build);
    mounts.main.appendChild(
      createWelcomeView({
        prefs: state.prefs,
        pickedCount: totalItems,
        onStartOnboarding: () => openOnboardingPopup(1, 'btn-welcome-start'),
        onGoBuilder: () => enterBuilderWithSimpleTransition({ markCompleted: true }),
        onKeepCurrentBuild: handleKeepCurrentBuild,
      }),
    );
    return;
  }

  destroyWelcomeView();

  // Jendela 2: Monitor Setup Tab
  if (state.activeWindow === 'monitor') {
    cancelPriceCountUp();
    const nextMetrics = computeCurrentBuildMetrics(state.build);
    const reducedMotion = prefersReducedMotion();
    const shouldAnimate = state.pendingFeedbackAnimation && !reducedMotion;
    const fromTotalIdr = state.prevTotalIdr;

    mounts.main.appendChild(
      createMonitorView({
        build: state.build,
        db: state.db,
        componentsById: state.componentsById,
        prefs: state.prefs,
        purpose: state.onboarding.purpose || 'gaming',
        filters: state.monitorFilters,
        onFilterChange: updateMonitorFilters,
        onSelectMonitor: selectMonitorComponent,
        onClearMonitor: clearMonitorComponent,
        onOpenFpsWithResolution: (resKey) => {
          if (FPS_RESOLUTIONS.includes(resKey)) {
            state.fpsResolution = resKey;
          }
          switchWindow('fps');
        },
        onBackToBuilder: () => switchWindow('builder'),
      }),
    );

    if (
      shouldAnimate &&
      state.prefs.priceMode !== 'off' &&
      nextMetrics.totalIdr > 0 &&
      nextMetrics.totalIdr !== fromTotalIdr
    ) {
      animatePriceCountUp(fromTotalIdr, nextMetrics.totalIdr, state.prefs.priceMode, state.prefs.lang);
    }

    state.prevTotalIdr = nextMetrics.totalIdr;
    state.prevPsuLoadPct = nextMetrics.psuLoadPct;
    state.lastChangedCategory = null;
    state.pendingFeedbackAnimation = false;

    if (window.scrollX !== prevScrollX || window.scrollY !== prevScrollY) {
      window.scrollTo(prevScrollX, prevScrollY);
    }
    return;
  }

  // Jendela 3: FPS Calculator
  if (state.activeWindow === 'fps') {
    cancelPriceCountUp();
    state.lastChangedCategory = null;
    state.pendingFeedbackAnimation = false;
    mounts.main.appendChild(
      createFpsView({
        build: state.build,
        db: state.db,
        prefs: state.prefs,
        resolution: state.fpsResolution,
        quality: state.fpsQuality,
        genre: state.fpsGenre,
        onChangeResolution: (nextRes) => {
          if (state.fpsResolution === nextRes) return;
          state.fpsResolution = nextRes;
          renderWorkspaceOnly();
        },
        onChangeQuality: (nextQual) => {
          if (state.fpsQuality === nextQual) return;
          state.fpsQuality = nextQual;
          renderWorkspaceOnly();
        },
        onChangeGenre: (nextGenre) => {
          const safeGenre =
            nextGenre === 'esports' || nextGenre === 'aaa' ? nextGenre : 'all';
          if (state.fpsGenre === safeGenre) return;
          state.fpsGenre = safeGenre;
          renderWorkspaceOnly();
        },
        onBackToBuilder: () => switchWindow('builder'),
      }),
    );

    if (activeInMainId) {
      const restored = document.getElementById(activeInMainId);
      if (restored && typeof restored.focus === 'function') {
        restored.focus({ preventScroll: true });
      }
    }

    if (window.scrollX !== prevScrollX || window.scrollY !== prevScrollY) {
      window.scrollTo(prevScrollX, prevScrollY);
    }
    return;
  }

  // Jendela 1: PC Builder
  cancelPriceCountUp();
  const issues = getVisibleCompatibilityIssues(state.build);
  const power = estimatePower(state.build, state.db);
  const nextMetrics = computeCurrentBuildMetrics(state.build);
  const reducedMotion = prefersReducedMotion();
  const shouldAnimate = state.pendingFeedbackAnimation && !reducedMotion;
  const activeChangedCategory = shouldAnimate ? state.lastChangedCategory : null;
  const fromTotalIdr = state.prevTotalIdr;
  const fromPsuLoadPct = shouldAnimate ? state.prevPsuLoadPct : null;

  const builderCol = el('div', { className: 'builder-column' });
  builderCol.appendChild(
    createMobileSummaryBar({
      build: state.build,
      componentsById: state.componentsById,
      issues,
      power,
      prefs: state.prefs,
    }),
  );
  builderCol.appendChild(
    createBuildSheet({
      build: state.build,
      db: state.db,
      componentsById: state.componentsById,
      issues,
      activeDrawerCategory: state.drawer ? state.drawer.category : null,
      lastChangedCategory: activeChangedCategory,
      purpose: state.onboarding.purpose || 'gaming',
      prefs: state.prefs,
      onApplyPreset: handleHeroApplyPreset,
      onOpenPresetPicker: () => openOnboardingPopup(3, 'btn-hero-change-presets'),
      onOpenDrawer: openDrawer,
      onOpen3dViewer: openModel3dViewer,
      onRemoveComponent: removeSingleComponent,
      onRemoveStorage: removeStorageAt,
    }),
  );

  const summaryCol = el(
    'div',
    { className: 'summary-column' },
    createSummaryPanel({
      build: state.build,
      componentsById: state.componentsById,
      issues,
      power,
      savedCount: state.savedBuilds.length,
      prefs: state.prefs,
      prevPsuLoadPct: fromPsuLoadPct,
      reducedMotion,
      onOpenSaveModal: openSaveModal,
      onCopyLink: () => handleCopyLink(state.build),
      onOpenResetModal: openResetModal,
    }),
  );

  const workspaceClass =
    state.builderJustEntered && !reducedMotion
      ? 'container workspace-grid builder-enter-anim'
      : 'container workspace-grid';
  state.builderJustEntered = false;

  mounts.main.appendChild(el('div', { className: workspaceClass }, builderCol, summaryCol));

  if (
    shouldAnimate &&
    state.prefs.priceMode !== 'off' &&
    nextMetrics.totalIdr > 0 &&
    nextMetrics.totalIdr !== fromTotalIdr
  ) {
    animatePriceCountUp(fromTotalIdr, nextMetrics.totalIdr, state.prefs.priceMode, state.prefs.lang);
  }

  state.prevTotalIdr = nextMetrics.totalIdr;
  state.prevPsuLoadPct = nextMetrics.psuLoadPct;
  state.lastChangedCategory = null;
  state.pendingFeedbackAnimation = false;

  if (window.scrollX !== prevScrollX || window.scrollY !== prevScrollY) {
    window.scrollTo(prevScrollX, prevScrollY);
  }
}

function renderDrawerOnly() {
  renderPickerDrawer(mounts.drawer, state.drawer, {
    build: state.build,
    db: state.db,
    componentsById: state.componentsById,
    filters: state.drawerFilters,
    prefs: state.prefs,
    onClose: closeDrawer,
    onFilterChange: updateDrawerFilters,
    onCompatLockChange: (nextMode) => updatePrefs({ compatLock: nextMode }),
    onCancelReplaceStorage: cancelReplaceStorageInDrawer,
    onSelectComponent: selectSingleComponent,
    onRemoveComponent: removeSingleComponent,
    onAddStorage: addOrReplaceStorage,
  });
}

function renderModel3dOnly() {
  renderModel3dOverlay(mounts.model3d, state.model3dOverlay, {
    componentsById: state.componentsById,
    lang: state.prefs.lang,
    onClose: closeModel3dViewer,
  });
}

function renderSettingsOnly() {
  renderSettingsTab(mounts.settings, Boolean(state.settingsTab), {
    prefs: state.prefs,
    triggerId: state.settingsTab ? state.settingsTab.triggerId : null,
    onClose: closeSettingsTab,
    onUpdatePrefs: updatePrefs,
    onRetakeOnboarding: () => openOnboardingPopup(1, 'btn-open-settings'),
    onOpenWelcome: openWelcomePage,
  });
}

function renderOnboardingPopupOnly() {
  const { totalItems } = countBuildSelection(state.build);
  renderOnboardingPopup(mounts.onboarding, state.onboardingPopup, {
    experience: state.onboarding.experience,
    purpose: state.onboarding.purpose || 'gaming',
    pickedCount: totalItems,
    db: state.db,
    componentsById: state.componentsById,
    prefs: state.prefs,
    onClose: closeOnboardingPopup,
    onBack: handleOnboardingBack,
    onSkip: () => enterBuilderWithSimpleTransition({ markCompleted: true }),
    onKeepCurrentBuild: handleKeepCurrentBuild,
    onSelectExperience: handleSelectOnboardingExperience,
    onSelectPurpose: handleSelectOnboardingPurpose,
    onChangePurposeFilter: handleChangeOnboardingPurposeFilter,
    onSelectPreset: handlePickOnboardingPreset,
    onStartEmpty: handleStartEmptyFromOnboarding,
  });
  if (state.onboardingPopup) {
    state.onboardingPopup = {
      ...state.onboardingPopup,
      reuseSheet: true,
      dir: 'none',
      focusTargetId: null,
    };
  }
}

function renderShowcaseOnly() {
  renderBuildShowcase(mounts.showcase, state.showcaseTab, {
    activeBuild: state.build,
    savedBuilds: state.savedBuilds,
    db: state.db,
    componentsById: state.componentsById,
    prefs: state.prefs,
    onClose: closeShowcaseTab,
    onSelectTarget: (targetName) => {
      if (!state.showcaseTab) return;
      state.showcaseTab = { ...state.showcaseTab, selectedName: targetName };
      renderShowcaseOnly();
    },
    onLoadIntoWorkbench: handleLoadSavedBuild,
    onOpenSaveModal: openSaveModal,
    onOpen3dViewer: openModel3dViewer,
    onCopyShoppingList: handleCopyShoppingList,
    onCopyBuildLink: (targetBuild) => handleCopyLink(targetBuild),
  });
}

function renderModalOnly() {
  const s = getStrings(state.prefs.lang);
  renderModal(mounts.modal, state.modal, {
    lang: state.prefs.lang,
    build: state.build,
    savedBuilds: state.savedBuilds,
    onClose: closeModal,
    onSaveBuild: handleSaveBuildSubmit,
    onLoadSavedBuild: handleLoadSavedBuild,
    onDeleteSavedBuild: handleDeleteSavedBuild,
    onStartRenameBuild: handleStartRenameBuild,
    onCommitRenameBuild: handleCommitRenameBuild,
    onDuplicateSavedBuild: handleDuplicateSavedBuild,
    onExportBuildsJson: handleExportBuildsJson,
    onToggleImportBox: handleToggleImportBox,
    onImportBuildsJson: handleImportBuildsJson,
    onConfirmReset: handleConfirmReset,
    onConfirmOverwrite: () => {
      if (state.modal && typeof state.modal.onProceed === 'function') {
        const proceed = state.modal.onProceed;
        state.modal = null;
        proceed();
      }
    },
    onSaveBeforeOverwrite: () => {
      if (state.modal && state.modal.type === 'confirm-overwrite') {
        const afterSaveAction = state.modal.onProceed;
        const afterSaveLabel = state.modal.targetLabel || '';
        openSaveModal(null, { afterSaveAction, afterSaveLabel });
      }
    },
    onRetryCopyUrl: async (url, inputEl) => {
      const ok = await copyTextToClipboard(url);
      if (ok) {
        showToast(s.toastCopyOk, 'ok', state.prefs.lang);
        closeModal();
      } else {
        inputEl.focus();
        inputEl.select();
        showToast(s.toastCopyManual, 'info', state.prefs.lang);
      }
    },
  });
}

function renderAll() {
  ensureValidActiveWindow();
  renderHeaderOnly();
  renderActiveBuildBarOnly();
  renderBannerAndFooter();
  renderWorkspaceOnly();
  renderDrawerOnly();
  renderModel3dOnly();
  renderSettingsOnly();
  renderShowcaseOnly();
  renderOnboardingPopupOnly();
  renderModalOnly();
  syncBodyOverlayLock();
}

/* ==================== Animasi Klik Tombol Halus (Delegated) ==================== */

function setupButtonClickPopAnimation() {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('click', (e) => {
    if (reducedMotionQuery.matches) return;
    const target =
      e.target instanceof Element
        ? e.target.closest('button:not(:disabled), .shop-link-btn, .preset-btn')
        : null;
    if (!target) return;
    target.classList.remove('btn-click-pop');
    void target.offsetWidth;
    target.classList.add('btn-click-pop');
    window.setTimeout(() => target.classList.remove('btn-click-pop'), 230);
  });
}

/* ==================== Bootstrap ==================== */

async function init() {
  applyPrefsToDocument(state.prefs);
  document.title = 'aPart City | PC Builder, Monitor & FPS Calculator';
  renderSideRails();
  setupButtonClickPopAnimation();

  await Promise.all([loadComponentDatabase(), loadPartPhotoManifest()]);
  state.savedBuilds = loadBuilds();

  if (window.location.hash) {
    applyBuildFromHash(window.location.hash, { showFeedback: true });
  }

  const initialMetrics = computeCurrentBuildMetrics(state.build);
  state.prevTotalIdr = initialMetrics.totalIdr;
  state.prevPsuLoadPct = initialMetrics.psuLoadPct;
  state.lastChangedCategory = null;
  state.pendingFeedbackAnimation = false;

  window.addEventListener('hashchange', () => {
    const currentHash = window.location.hash || '';
    if (currentHash === state.lastSyncedHash) return;
    if (extractBuildFromHash(currentHash)) {
      captureBuildFeedbackSnapshot('all');
      applyBuildFromHash(currentHash, { showFeedback: true });
      renderAll();
    } else if (!currentHash) {
      captureBuildFeedbackSnapshot(null);
      state.build = createEmptyBuild();
      state.lastSyncedHash = '';
      state.activeBuildMeta = createEmptyActiveBuildMeta();
      ensureValidActiveWindow();
      renderAll();
    }
  });

  renderAll();
}

init();
