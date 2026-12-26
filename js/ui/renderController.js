/**
 * Selective DOM Render Controller & Lazy View Orchestrator (aPart City v3.4).
 *
 * Keeps scroll position and keyboard focus stable across partial updates,
 * and dynamically imports heavy secondary views (Monitor Setup, FPS Calculator,
 * 3D Overlay, Saved Build Showcase) on demand with calm loading skeletons.
 */

import { estimatePower } from '../logic/power.js';
import { FPS_RESOLUTIONS } from '../logic/fps.js';
import { el, clearEl } from './dom.js';
import { getStrings } from './i18n.js';
import { renderHeader, renderBanner, renderFooter } from './header.js';
import { renderActiveBuildBar } from './activeBuildBar.js';
import { createBuildSheet } from './buildSheet.js';
import { renderPickerDrawer } from './pickerDrawer.js';
import { renderSettingsTab } from './settingsTab.js';
import {
  createMobileSummaryBar,
  createSummaryPanel,
  countBuildSelection,
} from './summaryPanel.js';
import { renderModal } from './modals.js';
import { showToast } from './toast.js';
import {
  createWelcomeView,
  destroyWelcomeView,
  renderOnboardingPopup,
} from './welcomeView.js';
import {
  getLoadedModule,
  loadModel3dOverlay,
  loadMonitorView,
  loadFpsView,
  loadBuildShowcase,
  loadAutoBuilderModal,
  loadUpgradeAdvisorView,
  loadCompareView,
  createLazyLoadingView,
  createLazyStageSkeleton,
  createLazyErrorView,
} from './lazyLoader.js';
import {
  copyTextToClipboard,
  createPriceCountUpController,
  observeOneTimeReveals,
} from './effects.js';

const VIEW_ORDER = {
  welcome: 0,
  builder: 1,
  monitor: 2,
  fps: 3,
};

function captureFocusedIdWithin(container) {
  return container &&
    document.activeElement instanceof HTMLElement &&
    container.contains(document.activeElement) &&
    document.activeElement.id
    ? document.activeElement.id
    : null;
}

function restoreFocusedId(id) {
  if (!id) return;
  const restored = document.getElementById(id);
  if (restored && typeof restored.focus === 'function') {
    restored.focus({ preventScroll: true });
  }
}

function renderOverlaySkeleton(root, { title, subtitle, sheetClass }) {
  clearEl(root);
  root.appendChild(
    el(
      'div',
      { className: 'overlay-tab-backdrop' },
      el(
        'div',
        { className: `overlay-tab-sheet ${sheetClass}` },
        el('div', { className: 'overlay-tab-body' }, createLazyStageSkeleton({ title, subtitle })),
      ),
    ),
  );
}

export function createRenderController({ store, mounts, getActions }) {
  const { state } = store;
  const priceAnim = createPriceCountUpController(() => mounts.main, store.prefersReducedMotion);
  const tokens = { workspace: 0, model3d: 0, showcase: 0, advisor: 0 };

  function consumeViewEnterClass() {
    const prev = state.prevWindow;
    const next = state.activeWindow;
    state.prevWindow = next;
    if (!prev || prev === next || store.prefersReducedMotion()) return '';
    const prevIdx = VIEW_ORDER[prev];
    const nextIdx = VIEW_ORDER[next];
    if (typeof prevIdx === 'number' && typeof nextIdx === 'number') {
      return nextIdx > prevIdx ? 'view-enter--right' : 'view-enter--left';
    }
    return 'view-enter--fade';
  }

  function syncBodyOverlayLock() {
    const anyOpen = Boolean(
      state.drawer ||
        state.model3dOverlay ||
        state.settingsTab ||
        state.showcaseTab ||
        state.advisorOverlay ||
        state.onboardingPopup ||
        state.modal,
    );
    document.body.classList.toggle('overlay-open', anyOpen);
  }

  function renderHeaderOnly() {
    const actions = getActions();
    const focusedId = captureFocusedIdWithin(mounts.header);
    const { totalItems } = countBuildSelection(state.build);
    renderHeader(mounts.header, {
      prefs: state.prefs,
      activeWindow: state.activeWindow,
      settingsOpen: Boolean(state.settingsTab),
      showcaseOpen: Boolean(state.showcaseTab),
      savedCount: state.savedBuilds.length,
      canQuickContinue: store.canQuickContinueToBuilder(),
      pickedCount: totalItems,
      onSwitchWindow: actions.switchWindow,
      onKeepCurrentBuild: actions.handleKeepCurrentBuild,
      onGoWelcome: actions.openWelcomePage,
      onOpenSettings: actions.openSettingsTab,
      onOpenShowcase: actions.openShowcaseTab,
      onUpdatePrefs: actions.updatePrefs,
    });
    restoreFocusedId(focusedId);
  }

  function renderActiveBuildBarOnly() {
    if (!mounts.activeBuildBar) return;
    if (state.activeWindow === 'welcome') {
      clearEl(mounts.activeBuildBar);
      return;
    }
    const actions = getActions();
    const prevX = window.scrollX;
    const prevY = window.scrollY;
    const focusedId = captureFocusedIdWithin(mounts.activeBuildBar);
    renderActiveBuildBar(mounts.activeBuildBar, {
      build: state.build,
      activeBuildMeta: state.activeBuildMeta,
      savedCount: state.savedBuilds.length,
      lang: state.prefs.lang,
      onOpenSaveModal: (prefillName) => actions.openSaveModal(prefillName),
      onRenameActiveBuild: actions.handleRenameActiveBuild,
      onOpenShowcase: (targetName, triggerId) => {
        const resolved =
          targetName === '__first_saved__' && state.savedBuilds.length > 0
            ? state.savedBuilds[0].name
            : targetName || '__active__';
        actions.openShowcaseTab(resolved, triggerId || 'btn-active-bar-switch');
      },
    });
    restoreFocusedId(focusedId);
    if (window.scrollX !== prevX || window.scrollY !== prevY) window.scrollTo(prevX, prevY);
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

  function mountMonitorWorkspace(createMonitorView, prevX, prevY, enterClass = '') {
    const actions = getActions();
    const nextMetrics = store.computeCurrentBuildMetrics(state.build);
    const shouldAnimate = state.pendingFeedbackAnimation && !store.prefersReducedMotion();
    const fromTotalIdr = state.prevTotalIdr;

    clearEl(mounts.main);
    const viewEl = createMonitorView({
      build: state.build,
      db: state.db,
      componentsById: state.componentsById,
      prefs: state.prefs,
      purpose: state.onboarding.purpose || 'gaming',
      filters: state.monitorFilters,
      onFilterChange: actions.updateMonitorFilters,
      onSelectMonitor: actions.selectMonitorComponent,
      onClearMonitor: actions.clearMonitorComponent,
      onInspectComponent: actions.openInspectModal,
      onOpenFpsWithResolution: (resKey) => {
        if (FPS_RESOLUTIONS.includes(resKey)) state.fpsResolution = resKey;
        actions.switchWindow('fps');
      },
      onBackToBuilder: () => actions.switchWindow('builder'),
    });
    if (enterClass && viewEl instanceof HTMLElement) {
      viewEl.classList.add(enterClass);
    }
    mounts.main.appendChild(viewEl);
    observeOneTimeReveals(mounts.main);

    if (
      shouldAnimate &&
      state.prefs.priceMode !== 'off' &&
      nextMetrics.totalIdr > 0 &&
      nextMetrics.totalIdr !== fromTotalIdr
    ) {
      priceAnim.animate(fromTotalIdr, nextMetrics.totalIdr, state.prefs.priceMode, state.prefs.lang);
    }
    state.prevTotalIdr = nextMetrics.totalIdr;
    state.prevPsuLoadPct = nextMetrics.psuLoadPct;
    state.lastChangedCategory = null;
    state.pendingFeedbackAnimation = false;
    if (window.scrollX !== prevX || window.scrollY !== prevY) window.scrollTo(prevX, prevY);
  }

  function mountFpsWorkspace(createFpsView, focusedId, prevX, prevY, enterClass = '') {
    const actions = getActions();
    state.lastChangedCategory = null;
    state.pendingFeedbackAnimation = false;
    clearEl(mounts.main);
    const viewEl = createFpsView({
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
        const safe = nextGenre === 'esports' || nextGenre === 'aaa' ? nextGenre : 'all';
        if (state.fpsGenre === safe) return;
        state.fpsGenre = safe;
        renderWorkspaceOnly();
      },
      onBackToBuilder: () => actions.switchWindow('builder'),
    });
    if (enterClass && viewEl instanceof HTMLElement) {
      viewEl.classList.add(enterClass);
    }
    mounts.main.appendChild(viewEl);
    observeOneTimeReveals(mounts.main);
    restoreFocusedId(focusedId);
    if (window.scrollX !== prevX || window.scrollY !== prevY) window.scrollTo(prevX, prevY);
  }

  function renderWorkspaceOnly() {
    if (!mounts.main) return;
    const actions = getActions();
    store.ensureValidActiveWindow();
    const token = ++tokens.workspace;
    const prevX = window.scrollX;
    const prevY = window.scrollY;
    const focusedId = state.activeWindow === 'fps' ? captureFocusedIdWithin(mounts.main) : null;
    const s = getStrings(state.prefs.lang);
    const enterClass = consumeViewEnterClass();

    priceAnim.cancel();
    clearEl(mounts.main);

    if (state.activeWindow === 'welcome') {
      state.lastChangedCategory = null;
      state.pendingFeedbackAnimation = false;
      state.builderJustEntered = false;
      const { totalItems } = countBuildSelection(state.build);
      const welcomeEl = createWelcomeView({
        prefs: state.prefs,
        db: state.db,
        componentsById: state.componentsById,
        pickedCount: totalItems,
        onStartOnboarding: () => actions.openOnboardingPopup(1, 'btn-welcome-start'),
        onGoBuilder: () => actions.enterBuilderWithSimpleTransition({ markCompleted: true }),
        onKeepCurrentBuild: actions.handleKeepCurrentBuild,
        onSwitchWindow: actions.switchWindow,
        onApplyFeaturedPreset: actions.handlePickOnboardingPreset,
        onOpenAutoBuilder: () => actions.openAutoBuilder('btn-welcome-showcase-autobuilder'),
      });
      if (enterClass && welcomeEl instanceof HTMLElement) {
        welcomeEl.classList.add(enterClass);
      }
      mounts.main.appendChild(welcomeEl);
      return;
    }

    destroyWelcomeView();

    if (state.activeWindow === 'monitor') {
      const cachedMod = getLoadedModule('monitorView');
      if (cachedMod && state.monitorsLoaded) {
        mountMonitorWorkspace(cachedMod.createMonitorView, prevX, prevY, enterClass);
        return;
      }
      mounts.main.appendChild(
        createLazyLoadingView({ title: s.lazyLoadingMonitorTitle, subtitle: s.lazyLoadingMonitorSub }),
      );
      Promise.all([store.ensureMonitorsLoaded(), loadMonitorView()])
        .then(([, mod]) => {
          renderBannerAndFooter();
          if (token !== tokens.workspace || state.activeWindow !== 'monitor') return;
          mountMonitorWorkspace(mod.createMonitorView, prevX, prevY, enterClass);
        })
        .catch(() => {
          if (token !== tokens.workspace || state.activeWindow !== 'monitor') return;
          clearEl(mounts.main);
          mounts.main.appendChild(
            createLazyErrorView({
              title: s.lazyLoadErrTitle,
              subtitle: s.lazyLoadErrDesc,
              retryLabel: s.lazyRetryBtn,
              onRetry: () => renderWorkspaceOnly(),
            }),
          );
          showToast(s.lazyLoadErrorToast, 'error', state.prefs.lang);
        });
      return;
    }

    if (state.activeWindow === 'fps') {
      const cachedMod = getLoadedModule('fpsView');
      if (cachedMod) {
        mountFpsWorkspace(cachedMod.createFpsView, focusedId, prevX, prevY, enterClass);
        return;
      }
      mounts.main.appendChild(
        createLazyLoadingView({ title: s.lazyLoadingFpsTitle, subtitle: s.lazyLoadingFpsSub }),
      );
      loadFpsView()
        .then((mod) => {
          if (token !== tokens.workspace || state.activeWindow !== 'fps') return;
          mountFpsWorkspace(mod.createFpsView, focusedId, prevX, prevY, enterClass);
        })
        .catch(() => {
          if (token !== tokens.workspace || state.activeWindow !== 'fps') return;
          clearEl(mounts.main);
          mounts.main.appendChild(
            createLazyErrorView({
              title: s.lazyLoadErrTitle,
              subtitle: s.lazyLoadErrDesc,
              retryLabel: s.lazyRetryBtn,
              onRetry: () => renderWorkspaceOnly(),
            }),
          );
          showToast(s.lazyLoadErrorToast, 'error', state.prefs.lang);
        });
      return;
    }

    const issues = store.getVisibleCompatibilityIssues(state.build);
    const power = estimatePower(state.build, state.db);
    const nextMetrics = store.computeCurrentBuildMetrics(state.build);
    const reducedMotion = store.prefersReducedMotion();
    const shouldAnimate = state.pendingFeedbackAnimation && !reducedMotion;
    const fromTotalIdr = state.prevTotalIdr;

    const builderCol = el(
      'div',
      { className: 'builder-column' },
      createMobileSummaryBar({
        build: state.build,
        componentsById: state.componentsById,
        issues,
        power,
        prefs: state.prefs,
      }),
      createBuildSheet({
        build: state.build,
        db: state.db,
        componentsById: state.componentsById,
        issues,
        activeDrawerCategory: state.drawer ? state.drawer.category : null,
        lastChangedCategory: shouldAnimate ? state.lastChangedCategory : null,
        purpose: state.onboarding.purpose || 'gaming',
        prefs: state.prefs,
        onApplyPreset: actions.handleHeroApplyPreset,
        onOpenPresetPicker: () => actions.openOnboardingPopup(3, 'btn-hero-change-presets'),
        onOpenAutoBuilder: () => actions.openAutoBuilder('btn-open-autobuilder'),
        onOpenDrawer: actions.openDrawer,
        onOpen3dViewer: actions.openModel3dViewer,
        onInspectComponent: actions.openInspectModal,
        onRemoveComponent: actions.removeSingleComponent,
        onRemoveStorage: actions.removeStorageAt,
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
        lastUpdated: state.db?.last_updated || null,
        prevPsuLoadPct: shouldAnimate ? state.prevPsuLoadPct : null,
        reducedMotion,
        onOpenSaveModal: actions.openSaveModal,
        onCopyLink: () => actions.handleCopyLink(state.build),
        onOpenResetModal: actions.openResetModal,
        onOpenUpgradeAdvisor: () => actions.openUpgradeAdvisor(null, 'btn-open-upgrade-advisor'),
        onOpenCompareBuilds: () => actions.openCompareBuilds({}, 'btn-open-compare'),
      }),
    );

    const workspaceClass = [
      'container',
      'workspace-grid',
      state.builderJustEntered && !reducedMotion ? 'builder-enter-anim' : enterClass,
    ]
      .filter(Boolean)
      .join(' ');
    state.builderJustEntered = false;
    mounts.main.appendChild(el('div', { className: workspaceClass }, builderCol, summaryCol));
    observeOneTimeReveals(mounts.main);

    if (
      shouldAnimate &&
      state.prefs.priceMode !== 'off' &&
      nextMetrics.totalIdr > 0 &&
      nextMetrics.totalIdr !== fromTotalIdr
    ) {
      priceAnim.animate(fromTotalIdr, nextMetrics.totalIdr, state.prefs.priceMode, state.prefs.lang);
    }
    state.prevTotalIdr = nextMetrics.totalIdr;
    state.prevPsuLoadPct = nextMetrics.psuLoadPct;
    state.lastChangedCategory = null;
    state.pendingFeedbackAnimation = false;
    if (window.scrollX !== prevX || window.scrollY !== prevY) window.scrollTo(prevX, prevY);
  }

  function renderDrawerOnly() {
    const actions = getActions();
    renderPickerDrawer(mounts.drawer, state.drawer, {
      build: state.build,
      db: state.db,
      componentsById: state.componentsById,
      filters: state.drawerFilters,
      prefs: state.prefs,
      onClose: actions.closeDrawer,
      onFilterChange: actions.updateDrawerFilters,
      onCompatLockChange: (nextMode) => actions.updatePrefs({ compatLock: nextMode }),
      onCancelReplaceStorage: actions.cancelReplaceStorageInDrawer,
      onSelectComponent: actions.selectSingleComponent,
      onRemoveComponent: actions.removeSingleComponent,
      onAddStorage: actions.addOrReplaceStorage,
    });
  }

  function renderModel3dOnly() {
    const actions = getActions();
    const token = ++tokens.model3d;
    const cachedMod = getLoadedModule('model3dOverlay');
    if (!state.model3dOverlay) {
      if (cachedMod) {
        cachedMod.renderModel3dOverlay(mounts.model3d, null, {
          db: state.db,
          componentsById: state.componentsById,
          lang: state.prefs.lang,
          onClose: actions.closeModel3dViewer,
        });
      } else {
        clearEl(mounts.model3d);
      }
      return;
    }
    if (cachedMod) {
      cachedMod.renderModel3dOverlay(mounts.model3d, state.model3dOverlay, {
        db: state.db,
        componentsById: state.componentsById,
        lang: state.prefs.lang,
        onClose: actions.closeModel3dViewer,
      });
      return;
    }
    const s = getStrings(state.prefs.lang);
    renderOverlaySkeleton(mounts.model3d, {
      title: s.lazyLoading3dTitle,
      subtitle: s.lazyLoading3dSub,
      sheetClass: 'overlay-tab-sheet--model3d',
    });
    loadModel3dOverlay()
      .then((mod) => {
        if (token !== tokens.model3d || !state.model3dOverlay) return;
        mod.renderModel3dOverlay(mounts.model3d, state.model3dOverlay, {
          db: state.db,
          componentsById: state.componentsById,
          lang: state.prefs.lang,
          onClose: actions.closeModel3dViewer,
        });
      })
      .catch(() => {
        actions.closeModel3dViewer();
        showToast(s.lazyLoadErrorToast, 'error', state.prefs.lang);
      });
  }

  function renderSettingsOnly() {
    const actions = getActions();
    renderSettingsTab(mounts.settings, Boolean(state.settingsTab), {
      prefs: state.prefs,
      triggerId: state.settingsTab ? state.settingsTab.triggerId : null,
      onClose: actions.closeSettingsTab,
      onUpdatePrefs: actions.updatePrefs,
      onRetakeOnboarding: () => actions.openOnboardingPopup(1, 'btn-open-settings'),
      onOpenWelcome: actions.openWelcomePage,
    });
  }

  function renderOnboardingPopupOnly() {
    const actions = getActions();
    const { totalItems } = countBuildSelection(state.build);
    renderOnboardingPopup(mounts.onboarding, state.onboardingPopup, {
      experience: state.onboarding.experience,
      purpose: state.onboarding.purpose || 'gaming',
      pickedCount: totalItems,
      db: state.db,
      componentsById: state.componentsById,
      prefs: state.prefs,
      onClose: actions.closeOnboardingPopup,
      onBack: actions.handleOnboardingBack,
      onSkip: () => actions.enterBuilderWithSimpleTransition({ markCompleted: true }),
      onKeepCurrentBuild: actions.handleKeepCurrentBuild,
      onSelectExperience: actions.handleSelectOnboardingExperience,
      onSelectPurpose: actions.handleSelectOnboardingPurpose,
      onChangePurposeFilter: actions.handleChangeOnboardingPurposeFilter,
      onSelectPreset: actions.handlePickOnboardingPreset,
      onStartEmpty: actions.handleStartEmptyFromOnboarding,
      onOpenAutoBuilder: () => actions.openAutoBuilder('btn-onboard-autobuilder'),
    });
    if (state.onboardingPopup) {
      state.onboardingPopup = { ...state.onboardingPopup, reuseSheet: true, dir: 'none', focusTargetId: null };
    }
  }

  function renderShowcaseOnly() {
    const actions = getActions();
    const token = ++tokens.showcase;
    const cachedMod = getLoadedModule('buildShowcase');
    const callbacks = {
      activeBuild: state.build,
      savedBuilds: state.savedBuilds,
      db: state.db,
      componentsById: state.componentsById,
      prefs: state.prefs,
      onClose: actions.closeShowcaseTab,
      onSelectTarget: (targetName) => {
        if (!state.showcaseTab) return;
        state.showcaseTab = { ...state.showcaseTab, selectedName: targetName };
        renderShowcaseOnly();
      },
      onLoadIntoWorkbench: actions.handleLoadSavedBuild,
      onOpenSaveModal: actions.openSaveModal,
      onOpen3dViewer: actions.openModel3dViewer,
      onCopyShoppingList: actions.handleCopyShoppingList,
      onCopyBuildLink: (targetBuild) => actions.handleCopyLink(targetBuild),
      onOpenUpgradeAdvisor: (targetBuild) => actions.openUpgradeAdvisor(targetBuild, 'btn-showcase-upgrade'),
      onOpenCompareBuilds: (selectedName) =>
        actions.openCompareBuilds(
          { buildAKey: selectedName && selectedName !== '__active__' ? `saved:${selectedName}` : '__active__' },
          'btn-showcase-compare',
        ),
    };

    if (!state.showcaseTab) {
      if (cachedMod) cachedMod.renderBuildShowcase(mounts.showcase, null, callbacks);
      else clearEl(mounts.showcase);
      return;
    }
    if (cachedMod) {
      cachedMod.renderBuildShowcase(mounts.showcase, state.showcaseTab, callbacks);
      return;
    }
    const s = getStrings(state.prefs.lang);
    renderOverlaySkeleton(mounts.showcase, {
      title: s.lazyLoadingShowcaseTitle,
      subtitle: s.lazyLoadingShowcaseSub,
      sheetClass: 'overlay-tab-sheet--showcase',
    });
    loadBuildShowcase()
      .then((mod) => {
        if (token !== tokens.showcase || !state.showcaseTab) return;
        mod.renderBuildShowcase(mounts.showcase, state.showcaseTab, callbacks);
      })
      .catch(() => {
        actions.closeShowcaseTab();
        showToast(s.lazyLoadErrorToast, 'error', state.prefs.lang);
      });
  }

  function renderModalOnly() {
    const actions = getActions();
    const s = getStrings(state.prefs.lang);
    renderModal(mounts.modal, state.modal, {
      lang: state.prefs.lang,
      prefs: state.prefs,
      build: state.build,
      savedBuilds: state.savedBuilds,
      onClose: actions.closeModal,
      onSetCustomPrice: actions.handleSetCustomPrice,
      onResetCustomPrice: actions.handleResetCustomPrice,
      onReplaceFromInspect: (category) => {
        actions.closeModal();
        actions.openDrawer(category, null, `slot-trigger-${category}`);
      },
      onSaveBuild: actions.handleSaveBuildSubmit,
      onLoadSavedBuild: actions.handleLoadSavedBuild,
      onDeleteSavedBuild: actions.handleDeleteSavedBuild,
      onStartRenameBuild: actions.handleStartRenameBuild,
      onCommitRenameBuild: actions.handleCommitRenameBuild,
      onDuplicateSavedBuild: actions.handleDuplicateSavedBuild,
      onExportBuildsJson: actions.handleExportBuildsJson,
      onToggleImportBox: actions.handleToggleImportBox,
      onImportBuildsJson: actions.handleImportBuildsJson,
      onConfirmReset: actions.handleConfirmReset,
      onConfirmOverwrite: () => {
        if (state.modal && typeof state.modal.onProceed === 'function') {
          const proceed = state.modal.onProceed;
          state.modal = null;
          proceed();
        }
      },
      onSaveBeforeOverwrite: () => {
        if (state.modal && state.modal.type === 'confirm-overwrite') {
          actions.openSaveModal(null, {
            afterSaveAction: state.modal.onProceed,
            afterSaveLabel: state.modal.targetLabel || '',
          });
        }
      },
      onRetryCopyUrl: async (url, inputEl) => {
        const ok = await copyTextToClipboard(url);
        if (ok) {
          showToast(s.toastCopyOk, 'ok', state.prefs.lang);
          actions.closeModal();
        } else {
          inputEl.focus();
          inputEl.select();
          showToast(s.toastCopyManual, 'info', state.prefs.lang);
        }
      },
    });
  }

  function renderAdvisorOnly() {
    if (!mounts.advisor) return;
    const actions = getActions();
    const token = ++tokens.advisor;
    const advState = state.advisorOverlay;

    if (!advState) {
      for (const key of ['autoBuilderModal', 'upgradeAdvisorView', 'compareView']) {
        const mod = getLoadedModule(key);
        if (mod) {
          const fn = mod.renderAutoBuilderModal || mod.renderUpgradeAdvisorView || mod.renderCompareView;
          if (typeof fn === 'function') fn(mounts.advisor, null, {});
        }
      }
      clearEl(mounts.advisor);
      return;
    }

    const modeMap = {
      autobuilder: {
        key: 'autoBuilderModal',
        loader: loadAutoBuilderModal,
        sheetClass: 'overlay-tab-sheet--advisor',
        mountFn: (mod) =>
          mod.renderAutoBuilderModal(mounts.advisor, state.advisorOverlay, {
            db: state.db,
            componentsById: state.componentsById,
            prefs: state.prefs,
            onClose: actions.closeAdvisorOverlay,
            onUpdateAdvisor: actions.updateAdvisorOverlay,
            onEnsureMonitors: actions.ensureMonitorsForAdvisor,
            onApplyAutoBuild: actions.handleApplyAutoBuild,
          }),
      },
      upgrade: {
        key: 'upgradeAdvisorView',
        loader: loadUpgradeAdvisorView,
        sheetClass: 'overlay-tab-sheet--advisor',
        mountFn: (mod) =>
          mod.renderUpgradeAdvisorView(mounts.advisor, state.advisorOverlay, {
            build: state.advisorOverlay?.targetBuild || state.build,
            db: state.db,
            componentsById: state.componentsById,
            prefs: state.prefs,
            onClose: actions.closeAdvisorOverlay,
            onUpdateAdvisor: actions.updateAdvisorOverlay,
            onApplyUpgrade: actions.handleApplyUpgrade,
          }),
      },
      compare: {
        key: 'compareView',
        loader: loadCompareView,
        sheetClass: 'overlay-tab-sheet--compare',
        mountFn: (mod) =>
          mod.renderCompareView(mounts.advisor, state.advisorOverlay, {
            activeBuild: state.build,
            savedBuilds: state.savedBuilds,
            db: state.db,
            prefs: state.prefs,
            onClose: actions.closeAdvisorOverlay,
            onUpdateAdvisor: actions.updateAdvisorOverlay,
            onLoadComparedBuild: actions.handleLoadComparedBuild,
          }),
      },
    };

    const spec = modeMap[advState.mode];
    if (!spec) {
      clearEl(mounts.advisor);
      return;
    }

    const cachedMod = getLoadedModule(spec.key);
    if (cachedMod) {
      spec.mountFn(cachedMod);
      return;
    }

    const s = getStrings(state.prefs.lang);
    renderOverlaySkeleton(mounts.advisor, {
      title: s.advisor.loadingTitle,
      subtitle: s.advisor.loadingSub,
      sheetClass: spec.sheetClass,
    });
    spec
      .loader()
      .then((mod) => {
        if (token !== tokens.advisor || !state.advisorOverlay || state.advisorOverlay.mode !== advState.mode) {
          return;
        }
        spec.mountFn(mod);
      })
      .catch(() => {
        actions.closeAdvisorOverlay();
        showToast(s.lazyLoadErrorToast, 'error', state.prefs.lang);
      });
  }

  function renderAll() {
    store.ensureValidActiveWindow();
    renderHeaderOnly();
    renderActiveBuildBarOnly();
    renderBannerAndFooter();
    renderWorkspaceOnly();
    renderDrawerOnly();
    renderModel3dOnly();
    renderSettingsOnly();
    renderShowcaseOnly();
    renderAdvisorOnly();
    renderOnboardingPopupOnly();
    renderModalOnly();
    syncBodyOverlayLock();
  }

  return {
    header: renderHeaderOnly,
    activeBuildBar: renderActiveBuildBarOnly,
    bannerAndFooter: renderBannerAndFooter,
    workspace: renderWorkspaceOnly,
    drawer: renderDrawerOnly,
    model3d: renderModel3dOnly,
    settings: renderSettingsOnly,
    showcase: renderShowcaseOnly,
    advisor: renderAdvisorOnly,
    onboardingPopup: renderOnboardingPopupOnly,
    modal: renderModalOnly,
    all: renderAll,
    syncBodyOverlayLock,
  };
}
