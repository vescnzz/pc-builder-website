/**
 * Application Actions & Build Mutations (aPart City v3.4 Architecture).
 *
 * Encapsulates onboarding transitions, window switching, overwrite safeguards,
 * component & monitor edits, saved build persistence, and JSON import/export.
 */

import { CATEGORIES, MAX_STORAGE_ITEMS, createEmptyBuild } from '../logic/constants.js';
import { canCalculateFps, FPS_RESOLUTIONS } from '../logic/fps.js';
import { encodeBuild } from '../share/buildCodec.js';
import { isEdgeShareEnabled, requestShortShareUrl } from '../share/edgeClient.js';
import { saveBuild, loadBuilds, deleteBuild } from '../share/storage.js';
import { savePrefs, applyPrefsToDocument } from '../ui/prefs.js';
import { getStrings } from '../ui/i18n.js';
import { formatComponentTitle, formatCompactIdr } from '../ui/format.js';
import { createEmptyActiveBuildMeta } from '../ui/activeBuildBar.js';
import { countBuildSelection } from '../ui/summaryPanel.js';
import { showToast } from '../ui/toast.js';
import { triggerThemeCrossFade } from '../ui/effects.js';
import {
  saveOnboardingState,
  getExperiencePrefsPatch,
  hasUnsavedBuildChanges,
} from '../ui/onboarding.js';
import {
  destroyWelcomeView,
  transitionOnboardingPopupStep,
  destroyOnboardingPopup,
} from '../ui/welcomeView.js';

export function createActions({ store, router, render, mounts, copyTextToClipboard }) {
  const { state } = store;

  /* ==================== Overwrite Safeguard & Navigation ==================== */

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
      render.modal();
      render.syncBodyOverlayLock();
      return;
    }
    applyFn();
  }

  function openWelcomePage() {
    destroyWelcomeView();
    destroyOnboardingPopup();
    state.prevWindow = state.activeWindow;
    state.onboardingPopup = null;
    state.drawer = null;
    state.settingsTab = null;
    state.showcaseTab = null;
    state.model3dOverlay = null;
    state.advisorOverlay = null;
    state.activeWindow = 'welcome';
    router.syncCleanPathForWindow('welcome');
    render.all();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function openOnboardingPopup(initialStep = 1, triggerId = null) {
    state.drawer = null;
    state.settingsTab = null;
    state.showcaseTab = null;
    state.model3dOverlay = null;
    state.advisorOverlay = null;
    const safeStep = initialStep === 2 || initialStep === 3 ? initialStep : 1;
    state.onboardingPopup = {
      step: safeStep,
      dir: 'fwd',
      triggerId: triggerId || (safeStep === 3 ? 'btn-hero-change-presets' : 'btn-welcome-start'),
      reuseSheet: false,
      focusTargetId: null,
      sessionExperience: null,
      sessionPurpose: null,
    };
    render.header();
    render.drawer();
    render.settings();
    render.showcase();
    render.model3d();
    render.advisor();
    render.onboardingPopup();
    render.syncBodyOverlayLock();
  }

  function closeOnboardingPopup() {
    state.onboardingPopup = null;
    render.onboardingPopup();
    render.syncBodyOverlayLock();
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
    state.advisorOverlay = null;
    if (markCompleted && !state.onboarding.completed) {
      state.onboarding = saveOnboardingState({
        ...state.onboarding,
        completed: true,
      });
    }
    state.activeWindow = 'builder';
    state.builderJustEntered = wasWelcome;
    router.syncCleanPathForWindow('builder');
    render.all();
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
      router.syncCleanPathForWindow('builder');
      render.all();
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      render.header();
      render.workspace();
      render.onboardingPopup();
      render.syncBodyOverlayLock();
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
          sessionExperience: nextStep === 1 ? null : state.onboardingPopup.sessionExperience,
          sessionPurpose: nextStep === 2 ? null : state.onboardingPopup.sessionPurpose,
        };
        render.onboardingPopup();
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
        sessionExperience: experience,
      };
      render.header();
      if (state.activeWindow !== 'welcome') {
        render.workspace();
      }
      render.onboardingPopup();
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
        sessionPurpose: purpose,
      };
      if (state.activeWindow === 'builder') {
        render.workspace();
      }
      render.onboardingPopup();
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
      render.onboardingPopup();
    }
    if (state.activeWindow === 'builder') {
      render.workspace();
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
      router.syncCleanPathForWindow('builder');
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
      store.captureBuildFeedbackSnapshot(null);
      state.build = createEmptyBuild();
      state.activeBuildMeta = createEmptyActiveBuildMeta();
      state.drawer = null;
      state.activeWindow = 'builder';
      state.builderJustEntered = wasWelcome;
      router.syncCleanPathForWindow('builder');
      router.syncUrlHashWithBuild();
      if (state.onboarding.experience && s.onboarding?.experiences?.[state.onboarding.experience]) {
        const expTitle = s.onboarding.experiences[state.onboarding.experience].title;
        showToast(s.onboarding.toastSetupReady(expTitle), 'ok', state.prefs.lang);
      }
      render.all();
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
    state.prevWindow = state.activeWindow;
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
      router.syncCleanPathForWindow('monitor');
      render.header();
      render.activeBuildBar();
      render.workspace();
      render.drawer();
      render.onboardingPopup();
      render.syncBodyOverlayLock();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (nextWindow === 'fps') {
      const status = canCalculateFps(state.build, state.db);
      if (!status.ready) {
        showToast(s.fpsNotReadyToast, 'error', state.prefs.lang, 3800);
        return;
      }
      destroyWelcomeView();
      destroyOnboardingPopup();
      state.onboardingPopup = null;
      state.drawer = null;
      state.activeWindow = 'fps';
      router.syncCleanPathForWindow('fps');
      render.header();
      render.activeBuildBar();
      render.workspace();
      render.drawer();
      render.onboardingPopup();
      render.syncBodyOverlayLock();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    enterBuilderWithSimpleTransition({ markCompleted: true });
  }

  /* ==================== Personalization & Overlay Tabs ==================== */

  function updatePrefs(patch) {
    const prev = state.prefs;
    if (patch && patch.theme && patch.theme !== prev.theme) {
      triggerThemeCrossFade();
    }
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
      render.all();
    } else {
      render.header();
      if (state.settingsTab) render.settings();
    }
  }

  function openModel3dViewer(targetBuild = state.build, title = null, triggerId = 'btn-open-3d-viewer') {
    state.model3dOverlay = { build: targetBuild, title, triggerId };
    render.model3d();
    render.syncBodyOverlayLock();
  }

  function closeModel3dViewer() {
    state.model3dOverlay = null;
    render.model3d();
    render.syncBodyOverlayLock();
  }

  function openSettingsTab(triggerId = 'btn-open-settings') {
    state.settingsTab = { triggerId };
    render.header();
    render.settings();
    render.syncBodyOverlayLock();
  }

  function closeSettingsTab() {
    state.settingsTab = null;
    render.header();
    render.settings();
    render.syncBodyOverlayLock();
  }

  async function openShowcaseTab(selectedName = '__active__', triggerId = 'btn-open-showcase') {
    state.savedBuilds = loadBuilds();
    const needsMonitors =
      Boolean(state.build.monitor) ||
      state.savedBuilds.some((entry) => Boolean(entry?.build?.monitor));
    if (needsMonitors && !state.monitorsLoaded) {
      await store.ensureMonitorsLoaded();
      render.bannerAndFooter();
    }
    const resolvedSelected =
      selectedName === '__first_saved__'
        ? state.savedBuilds[0]?.name || '__active__'
        : selectedName || '__active__';
    state.showcaseTab = { selectedName: resolvedSelected, triggerId };
    render.header();
    render.activeBuildBar();
    render.showcase();
    render.syncBodyOverlayLock();
  }

  function closeShowcaseTab() {
    state.showcaseTab = null;
    render.header();
    render.showcase();
    render.syncBodyOverlayLock();
  }

  /* ==================== Build & Drawer Mutations ==================== */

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
    render.workspace();
    render.drawer();
    render.syncBodyOverlayLock();
  }

  function closeDrawer() {
    state.drawer = null;
    render.workspace();
    render.drawer();
    render.syncBodyOverlayLock();
  }

  function updateDrawerFilters(patch) {
    state.drawerFilters = { ...state.drawerFilters, ...patch };
    return state.drawerFilters;
  }

  function applyPreset(preset) {
    if (!preset || !preset.build) return;
    const s = getStrings(state.prefs.lang);
    store.captureBuildFeedbackSnapshot('all');
    const sanitized = store.sanitizeBuildAgainstDb(preset.build);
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
    router.syncUrlHashWithBuild();
    showToast(s.presetLoadedToast(title), 'ok', state.prefs.lang);
    render.all();
  }

  function selectSingleComponent(cat, componentId) {
    if (!CATEGORIES.includes(cat) || cat === 'storage') return;
    store.captureBuildFeedbackSnapshot(cat);
    state.build = { ...state.build, [cat]: componentId };
    state.drawer = null;
    store.syncActiveBuildMetaAfterEdit();
    router.syncUrlHashWithBuild();
    render.activeBuildBar();
    render.workspace();
    render.drawer();
    render.syncBodyOverlayLock();
  }

  function removeSingleComponent(cat) {
    if (!CATEGORIES.includes(cat) || cat === 'storage') return;
    store.captureBuildFeedbackSnapshot(null);
    state.build = { ...state.build, [cat]: null };
    store.syncActiveBuildMetaAfterEdit();
    router.syncUrlHashWithBuild();
    store.ensureValidActiveWindow();
    render.header();
    render.activeBuildBar();
    render.workspace();
    if (state.drawer) render.drawer();
  }

  function selectMonitorComponent(monitorId) {
    const comp = state.componentsById.get(monitorId);
    if (!comp || comp.category !== 'monitor') return;
    const s = getStrings(state.prefs.lang);
    store.captureBuildFeedbackSnapshot('monitor');
    state.build = { ...state.build, monitor: comp.id };
    if (FPS_RESOLUTIONS.includes(comp.specs?.resolution)) {
      state.fpsResolution = comp.specs.resolution;
    }
    store.syncActiveBuildMetaAfterEdit();
    router.syncUrlHashWithBuild();
    showToast(s.monitorView.toastSelected(formatComponentTitle(comp)), 'ok', state.prefs.lang);
    render.header();
    render.activeBuildBar();
    render.workspace();
  }

  function clearMonitorComponent() {
    if (!state.build.monitor) return;
    const s = getStrings(state.prefs.lang);
    store.captureBuildFeedbackSnapshot(null);
    const nextBuild = { ...state.build };
    delete nextBuild.monitor;
    state.build = nextBuild;
    store.syncActiveBuildMetaAfterEdit();
    router.syncUrlHashWithBuild();
    showToast(s.monitorView.toastCleared, 'info', state.prefs.lang);
    render.header();
    render.activeBuildBar();
    render.workspace();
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
      store.captureBuildFeedbackSnapshot('storage');
      current[replaceIdx] = componentId;
      state.build = { ...state.build, storage: current };
      state.drawer = null;
      store.syncActiveBuildMetaAfterEdit();
      router.syncUrlHashWithBuild();
      render.activeBuildBar();
      render.workspace();
      render.drawer();
      render.syncBodyOverlayLock();
      return;
    }

    if (current.length >= MAX_STORAGE_ITEMS) {
      showToast(s.toastStorageFull(MAX_STORAGE_ITEMS), 'warning', state.prefs.lang);
      return;
    }

    store.captureBuildFeedbackSnapshot('storage');
    current.push(componentId);
    state.build = { ...state.build, storage: current };
    const comp = state.componentsById.get(componentId);
    showToast(
      s.toastStorageAdded(comp ? formatComponentTitle(comp) : componentId, current.length, MAX_STORAGE_ITEMS),
      'ok',
      state.prefs.lang,
    );
    state.drawer = null;
    store.syncActiveBuildMetaAfterEdit();
    router.syncUrlHashWithBuild();
    render.activeBuildBar();
    render.workspace();
    render.drawer();
    render.syncBodyOverlayLock();
  }

  function cancelReplaceStorageInDrawer() {
    if (!state.drawer) return;
    state.drawer = { ...state.drawer, storageReplaceIndex: null };
    render.drawer();
  }

  function removeStorageAt(index) {
    const current = Array.isArray(state.build.storage) ? [...state.build.storage] : [];
    if (index < 0 || index >= current.length) return;
    store.captureBuildFeedbackSnapshot(null);
    current.splice(index, 1);
    state.build = { ...state.build, storage: current };
    store.syncActiveBuildMetaAfterEdit();
    router.syncUrlHashWithBuild();
    render.activeBuildBar();
    render.workspace();
    if (state.drawer && state.drawer.category === 'storage') {
      state.drawer = { ...state.drawer, storageReplaceIndex: null };
      render.drawer();
    }
  }

  /* ==================== Save, Rename, Duplicate, Export/Import, Reset ==================== */

  async function handleCopyLink(targetBuild = state.build) {
    const s = getStrings(state.prefs.lang);
    const { totalItems } = countBuildSelection(targetBuild);
    if (totalItems === 0) {
      showToast(s.toastCopyEmpty, 'warning', state.prefs.lang);
      return;
    }

    const fallbackUrl = router.syncUrlHashWithBuild(targetBuild);
    let urlToCopy = fallbackUrl;
    let usedShortLink = false;

    if (isEdgeShareEnabled()) {
      const shareName =
        targetBuild === state.build && typeof state.activeBuildMeta?.name === 'string'
          ? state.activeBuildMeta.name
          : null;
      const shortRes = await requestShortShareUrl({ build: targetBuild, name: shareName });
      if (shortRes.ok && shortRes.url) {
        urlToCopy = shortRes.url;
        usedShortLink = true;
      }
    }

    const copied = await copyTextToClipboard(urlToCopy);
    if (copied) {
      showToast(usedShortLink ? s.toastShortLinkOk : s.toastCopyOk, 'ok', state.prefs.lang);
    } else {
      state.modal = { type: 'copy-fallback', url: urlToCopy };
      render.modal();
      render.syncBodyOverlayLock();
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

  function openInspectModal(component, category, triggerId = null) {
    if (!component) return;
    const liveComp = state.componentsById.get(component.id) || component;
    state.modal = {
      type: 'inspect',
      component: liveComp,
      category: category || liveComp.category || 'gpu',
      triggerId,
    };
    render.modal();
    render.syncBodyOverlayLock();
  }

  function handleSetCustomPrice(componentId, rawPrice) {
    const s = getStrings(state.prefs.lang);
    const num = Number(rawPrice);
    if (!Number.isFinite(num) || num < 1000) {
      showToast(s.customPriceInvalidToast, 'warning', state.prefs.lang);
      return;
    }
    store.captureBuildFeedbackSnapshot(null);
    const updated = store.setCustomPartPrice(componentId, Math.round(num));
    if (updated && state.modal && state.modal.type === 'inspect' && state.modal.component?.id === componentId) {
      state.modal = { ...state.modal, component: updated };
    }
    showToast(s.customPriceSavedToast, 'ok', state.prefs.lang);
    render.workspace();
    render.drawer();
    render.showcase();
    render.modal();
  }

  function handleResetCustomPrice(componentId) {
    const s = getStrings(state.prefs.lang);
    store.captureBuildFeedbackSnapshot(null);
    const updated = store.resetCustomPartPrice(componentId);
    if (updated && state.modal && state.modal.type === 'inspect' && state.modal.component?.id === componentId) {
      state.modal = { ...state.modal, component: updated };
    }
    showToast(s.customPriceResetToast, 'info', state.prefs.lang);
    render.workspace();
    render.drawer();
    render.showcase();
    render.modal();
  }

  function openSaveModal(prefillName = null, extra = {}) {
    state.savedBuilds = loadBuilds();
    const initialName =
      typeof prefillName === 'string' ? prefillName : store.getDefaultSaveModalName();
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
    render.modal();
    render.syncBodyOverlayLock();
  }

  function openResetModal() {
    state.modal = { type: 'reset' };
    render.modal();
    render.syncBodyOverlayLock();
  }

  function closeModal() {
    state.modal = null;
    render.modal();
    render.syncBodyOverlayLock();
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
      render.modal();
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
    render.all();
  }

  async function handleLoadSavedBuild(entry) {
    if (!entry || !entry.build) return;
    if (entry.build.monitor && !state.monitorsLoaded) {
      await store.ensureMonitorsLoaded();
    }
    const s = getStrings(state.prefs.lang);
    store.captureBuildFeedbackSnapshot('all');
    const sanitized = store.sanitizeBuildAgainstDb(entry.build);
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
    store.ensureValidActiveWindow();
    router.syncUrlHashWithBuild();
    showToast(s.toastLoaded(entry.name), 'ok', state.prefs.lang);
    render.all();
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
    render.all();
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
        render.activeBuildBar();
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
      render.header();
      render.activeBuildBar();
      if (state.showcaseTab) render.showcase();
      if (state.modal) render.modal();
      restoreRenameButtonFocus();
      return { ok: true };
    }

    if (!trimmed) {
      state.activeBuildMeta = {
        ...meta,
        name: null,
        isRenamed: false,
      };
      render.activeBuildBar();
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
    render.activeBuildBar();
    restoreRenameButtonFocus();
    return { ok: true };
  }

  function handleStartRenameBuild(name) {
    if (!state.modal || state.modal.type !== 'save') return;
    state.modal = { ...state.modal, renamingName: name, error: null };
    render.modal();
  }

  function handleCommitRenameBuild(oldName, rawNewName) {
    const s = getStrings(state.prefs.lang);
    const newName = typeof rawNewName === 'string' ? rawNewName.trim() : '';
    if (!newName) {
      state.modal = {
        ...state.modal,
        error: state.prefs.lang === 'en' ? 'Build name cannot be empty.' : 'Nama build tidak boleh kosong.',
      };
      render.modal();
      return;
    }
    if (newName === oldName) {
      state.modal = { ...state.modal, renamingName: null, error: null };
      render.modal();
      return;
    }

    const target = state.savedBuilds.find((b) => b.name === oldName);
    if (!target) return;

    const saveRes = saveBuild(newName, target.build);
    if (!saveRes.ok) {
      state.modal = { ...state.modal, error: saveRes.error };
      render.modal();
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
    render.all();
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
      render.all();
    } else {
      state.modal = { ...state.modal, error: res.error };
      render.modal();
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
    render.modal();
  }

  const MAX_IMPORT_JSON_CHARS = 262144; // 256 KB ceiling
  const MAX_IMPORT_BUILD_ITEMS = 50;

  async function handleImportBuildsJson(rawText) {
    const s = getStrings(state.prefs.lang);
    if (typeof rawText !== 'string' || rawText.length === 0 || rawText.length > MAX_IMPORT_JSON_CHARS) {
      state.modal = { ...state.modal, importError: s.toastImportError };
      render.modal();
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      state.modal = { ...state.modal, importError: s.toastImportError };
      render.modal();
      return;
    }

    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray(parsed.builds)
        ? parsed.builds
        : null;

    if (!list) {
      state.modal = { ...state.modal, importError: s.toastImportError };
      render.modal();
      return;
    }

    const boundedList = list.slice(0, MAX_IMPORT_BUILD_ITEMS);

    if (boundedList.some((item) => Boolean(item?.build?.monitor)) && !state.monitorsLoaded) {
      await store.ensureMonitorsLoaded();
    }

    let importedCount = 0;
    for (const item of boundedList) {
      if (!item || typeof item !== 'object' || typeof item.name !== 'string') continue;
      const cleanName = item.name.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 64);
      if (!cleanName) continue;
      const safeBuild = store.sanitizeBuildAgainstDb(item.build);
      const res = saveBuild(cleanName, safeBuild);
      if (res.ok) importedCount += 1;
    }

    if (importedCount === 0) {
      state.modal = { ...state.modal, importError: s.toastImportError };
      render.modal();
      return;
    }

    state.savedBuilds = loadBuilds();
    state.modal = { ...state.modal, importOpen: false, importError: null };
    showToast(s.toastImported(importedCount), 'ok', state.prefs.lang);
    render.all();
  }

  function handleConfirmReset() {
    const s = getStrings(state.prefs.lang);
    store.captureBuildFeedbackSnapshot(null);
    state.build = createEmptyBuild();
    state.activeBuildMeta = createEmptyActiveBuildMeta();
    state.drawer = null;
    state.modal = null;
    state.model3dOverlay = null;
    state.advisorOverlay = null;
    store.ensureValidActiveWindow();
    router.syncUrlHashWithBuild();
    showToast(s.toastResetDone, 'info', state.prefs.lang);
    render.all();
  }

  /* ==================== Smart PC Advisor Tools (v4.1 - v4.2) ==================== */

  function openAutoBuilder(triggerId = 'btn-open-autobuilder') {
    destroyOnboardingPopup();
    state.onboardingPopup = null;
    state.drawer = null;
    state.settingsTab = null;
    state.showcaseTab = null;
    state.model3dOverlay = null;
    state.advisorOverlay = {
      mode: 'autobuilder',
      triggerId,
      budgetIdr: 15_000_000,
      purpose: state.onboarding.purpose || 'gaming',
      includeMonitor: false,
      preferCompact: false,
    };
    render.header();
    render.drawer();
    render.settings();
    render.showcase();
    render.model3d();
    render.onboardingPopup();
    render.advisor();
    render.syncBodyOverlayLock();
  }

  function openUpgradeAdvisor(targetBuild = null, triggerId = 'btn-open-upgrade-advisor') {
    state.drawer = null;
    state.settingsTab = null;
    state.showcaseTab = null;
    state.model3dOverlay = null;
    state.advisorOverlay = {
      mode: 'upgrade',
      triggerId,
      targetBuild: targetBuild || null,
      upgradeBudgetIdr: 7_000_000,
      resolution: state.fpsResolution || '1080p',
      purpose: state.onboarding.purpose || 'gaming',
    };
    render.header();
    render.drawer();
    render.settings();
    render.showcase();
    render.model3d();
    render.advisor();
    render.syncBodyOverlayLock();
  }

  async function openCompareBuilds(options = {}, triggerId = 'btn-open-compare') {
    state.savedBuilds = loadBuilds();
    const needsMonitors =
      Boolean(state.build.monitor) ||
      state.savedBuilds.some((entry) => Boolean(entry?.build?.monitor));
    if (needsMonitors && !state.monitorsLoaded) {
      await store.ensureMonitorsLoaded();
      render.bannerAndFooter();
    }
    state.drawer = null;
    state.settingsTab = null;
    state.showcaseTab = null;
    state.model3dOverlay = null;
    state.advisorOverlay = {
      mode: 'compare',
      triggerId,
      buildAKey: options.buildAKey || '__active__',
      buildBKey: options.buildBKey || null,
      resolution: state.fpsResolution || '1080p',
      changedOnly: false,
    };
    router.syncCleanPathForWindow('compare');
    render.header();
    render.drawer();
    render.settings();
    render.showcase();
    render.model3d();
    render.advisor();
    render.syncBodyOverlayLock();
  }

  function closeAdvisorOverlay() {
    state.advisorOverlay = null;
    router.syncCleanPathForWindow(state.activeWindow);
    render.advisor();
    render.syncBodyOverlayLock();
  }

  function updateAdvisorOverlay(patch) {
    if (!state.advisorOverlay) return;
    state.advisorOverlay = { ...state.advisorOverlay, ...patch };
  }

  async function ensureMonitorsForAdvisor() {
    if (state.monitorsLoaded) {
      return false;
    }
    await store.ensureMonitorsLoaded();
    render.bannerAndFooter();
    render.advisor();
    return true;
  }

  function handleApplyAutoBuild(result) {
    if (!result || !result.build) return;
    const s = getStrings(state.prefs.lang);
    const budgetTxt = formatCompactIdr(result.budgetIdr, state.prefs.lang);
    const targetTitle = s.advisor.autoBuildTitle(budgetTxt);

    requestOverwriteOrRun(targetTitle, () => {
      const wasWelcome = state.activeWindow === 'welcome';
      destroyWelcomeView();
      destroyOnboardingPopup();
      state.onboardingPopup = null;
      state.advisorOverlay = null;
      state.onboarding = saveOnboardingState({
        ...state.onboarding,
        purpose: result.purpose || state.onboarding.purpose || 'gaming',
        completed: true,
      });
      store.captureBuildFeedbackSnapshot('all');
      const sanitized = store.sanitizeBuildAgainstDb(result.build);
      state.build = sanitized;
      if (sanitized.monitor) {
        const monComp = state.componentsById.get(sanitized.monitor);
        if (monComp && FPS_RESOLUTIONS.includes(monComp.specs?.resolution)) {
          state.fpsResolution = monComp.specs.resolution;
        }
      }
      state.activeBuildMeta = {
        source: 'custom',
        sourceId: null,
        name: targetTitle,
        isRenamed: true,
        baselineEncoded: '',
        detachedFrom: null,
      };
      state.activeWindow = 'builder';
      state.builderJustEntered = wasWelcome;
      router.syncCleanPathForWindow('builder');
      router.syncUrlHashWithBuild();
      showToast(s.advisor.toastAutoApplied(budgetTxt), 'ok', state.prefs.lang);
      render.all();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  }

  function handleApplyUpgrade(rec) {
    if (!rec || !rec.nextBuild) return;
    const s = getStrings(state.prefs.lang);
    const prevBuildSnapshot = {
      ...state.build,
      storage: Array.isArray(state.build.storage) ? [...state.build.storage] : [],
    };
    const prevMetaSnapshot = { ...state.activeBuildMeta };

    store.captureBuildFeedbackSnapshot('all');
    const sanitized = store.sanitizeBuildAgainstDb(rec.nextBuild);
    state.build = sanitized;
    state.advisorOverlay = null;
    store.syncActiveBuildMetaAfterEdit();
    router.syncUrlHashWithBuild();

    const firstChange = rec.changes?.[0];
    const toComp = firstChange ? state.componentsById.get(firstChange.toId) : null;
    const label = toComp ? formatComponentTitle(toComp) : 'Upgrade';

    showToast(s.advisor.toastUpgradeApplied(label), 'ok', state.prefs.lang, 5500, {
      actionLabel: s.advisor.undoBtn,
      onAction: () => {
        store.captureBuildFeedbackSnapshot('all');
        state.build = prevBuildSnapshot;
        state.activeBuildMeta = prevMetaSnapshot;
        router.syncUrlHashWithBuild();
        showToast(s.advisor.toastUpgradeUndone, 'info', state.prefs.lang);
        render.all();
      },
    });
    render.all();
  }

  function handleLoadComparedBuild(label, targetBuild) {
    if (!targetBuild) return;
    const s = getStrings(state.prefs.lang);
    requestOverwriteOrRun(label, () => {
      store.captureBuildFeedbackSnapshot('all');
      const sanitized = store.sanitizeBuildAgainstDb(targetBuild);
      state.build = sanitized;
      state.advisorOverlay = null;
      state.activeBuildMeta = {
        source: 'custom',
        sourceId: null,
        name: label,
        isRenamed: true,
        baselineEncoded: '',
        detachedFrom: null,
      };
      state.activeWindow = 'builder';
      router.syncCleanPathForWindow('builder');
      router.syncUrlHashWithBuild();
      showToast(s.advisor.toastCompareLoaded(label), 'ok', state.prefs.lang);
      render.all();
    });
  }

  return {
    requestOverwriteOrRun,
    openWelcomePage,
    openOnboardingPopup,
    closeOnboardingPopup,
    enterBuilderWithSimpleTransition,
    handleKeepCurrentBuild,
    handleOnboardingBack,
    handleSelectOnboardingExperience,
    handleSelectOnboardingPurpose,
    handleChangeOnboardingPurposeFilter,
    handlePickOnboardingPreset,
    handleHeroApplyPreset,
    handleStartEmptyFromOnboarding,
    switchWindow,
    updatePrefs,
    openModel3dViewer,
    closeModel3dViewer,
    openSettingsTab,
    closeSettingsTab,
    openShowcaseTab,
    closeShowcaseTab,
    openAutoBuilder,
    openUpgradeAdvisor,
    openCompareBuilds,
    closeAdvisorOverlay,
    updateAdvisorOverlay,
    ensureMonitorsForAdvisor,
    handleApplyAutoBuild,
    handleApplyUpgrade,
    handleLoadComparedBuild,
    openDrawer,
    closeDrawer,
    updateDrawerFilters,
    applyPreset,
    selectSingleComponent,
    removeSingleComponent,
    selectMonitorComponent,
    clearMonitorComponent,
    updateMonitorFilters,
    addOrReplaceStorage,
    cancelReplaceStorageInDrawer,
    removeStorageAt,
    handleCopyLink,
    handleCopyShoppingList,
    openInspectModal,
    handleSetCustomPrice,
    handleResetCustomPrice,
    openSaveModal,
    openResetModal,
    closeModal,
    handleSaveBuildSubmit,
    handleLoadSavedBuild,
    handleDeleteSavedBuild,
    handleRenameActiveBuild,
    handleStartRenameBuild,
    handleCommitRenameBuild,
    handleDuplicateSavedBuild,
    handleExportBuildsJson,
    handleToggleImportBox,
    handleImportBuildsJson,
    handleConfirmReset,
  };
}
