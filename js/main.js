/**
 * Slim Application Bootstrap (aPart City v3.4 Architecture).
 *
 * Wires modular subsystems:
 * - js/data/catalogLoader.js (parts-core.json at startup + lazy monitors.json)
 * - js/state/store.js (centralized state & build metrics)
 * - js/state/router.js (#build=... hash + optional History API clean paths)
 * - js/state/actions.js (build mutations, overwrite guard, saved builds, onboarding)
 * - js/ui/renderController.js (selective DOM renders + dynamic import() lazy views)
 */

import { loadBuilds } from './share/storage.js';
import {
  readInjectedSharedBuild,
  parseShortBuildIdFromPathname,
  fetchSharedBuildById,
} from './share/edgeClient.js';
import {
  createCatalogManager,
  CORE_PARTS_URL,
  MONITORS_URL,
  LIVE_PRICES_URL,
} from './data/catalogLoader.js';
import { refreshLiveUsdIdrRate } from './data/pricingOverlay.js';
import { createAppStore } from './state/store.js';
import {
  createRouter,
  parseWindowFromPathname,
  resolveWindowFromLocation,
} from './state/router.js';
import { createActions } from './state/actions.js';
import { STUB_DB } from './ui/stubData.js';
import { applyPrefsToDocument } from './ui/prefs.js';
import { renderSideRails } from './ui/sideRails.js';
import { setPartPhotoManifest } from './ui/partArt.js';
import { loadOnboardingState } from './ui/onboarding.js';
import { destroyWelcomeView, destroyOnboardingPopup } from './ui/welcomeView.js';
import { createRenderController } from './ui/renderController.js';
import { copyTextToClipboard, setupButtonClickPopAnimation } from './ui/effects.js';

const PART_PHOTO_MANIFEST_URL = './assets/parts/manifest.json';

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
  advisor: document.getElementById('advisor-root'),
  onboarding: document.getElementById('onboarding-root'),
  modal: document.getElementById('modal-root'),
};

const initialOnboarding = loadOnboardingState();
const catalogManager = createCatalogManager({
  coreUrl: CORE_PARTS_URL,
  monitorsUrl: MONITORS_URL,
  pricesUrl: LIVE_PRICES_URL,
  stubDb: STUB_DB,
});

const store = createAppStore({
  catalogManager,
  initialOnboarding,
  initialWindow: resolveWindowFromLocation({
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    hash: typeof window !== 'undefined' ? window.location.hash : '',
    onboarding: initialOnboarding,
  }),
});

let actions = null;
const render = createRenderController({
  store,
  mounts,
  getActions: () => actions,
});

const router = createRouter({
  store,
  onDestroyWelcome: destroyWelcomeView,
  onDestroyOnboardingPopup: destroyOnboardingPopup,
  onHashChangeRender: render.all,
});

actions = createActions({
  store,
  router,
  render,
  mounts,
  copyTextToClipboard,
});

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

async function init() {
  const { state } = store;
  applyPrefsToDocument(state.prefs);
  document.title = 'aPart City | PC Builder, Monitor & FPS Calculator';
  renderSideRails();
  setupButtonClickPopAnimation();

  await Promise.all([store.initCoreCatalog(), loadPartPhotoManifest()]);
  state.savedBuilds = loadBuilds();

  const injectedShared = readInjectedSharedBuild();
  const shortIdFromPath =
    typeof window !== 'undefined' ? parseShortBuildIdFromPathname(window.location.pathname) : null;

  if (injectedShared) {
    await router.applySharedBuildRecord(injectedShared, { showFeedback: true });
  } else if (shortIdFromPath) {
    const remoteShared = await fetchSharedBuildById(shortIdFromPath);
    if (remoteShared.ok) {
      await router.applySharedBuildRecord(remoteShared, { showFeedback: true });
    }
  } else if (window.location.hash) {
    await router.applyBuildFromHash(window.location.hash, { showFeedback: true });
  }

  const initialMetrics = store.computeCurrentBuildMetrics(state.build);
  state.prevTotalIdr = initialMetrics.totalIdr;
  state.prevPsuLoadPct = initialMetrics.psuLoadPct;
  state.lastChangedCategory = null;
  state.pendingFeedbackAnimation = false;

  router.bindHashChangeListener();
  render.all();

  refreshLiveUsdIdrRate({
    onUpdate: () => {
      if (state.prefs.priceMode === 'usd') {
        render.workspace();
        render.modal();
        render.drawer();
        render.showcase();
      }
    },
  });

  if (
    typeof window !== 'undefined' &&
    parseWindowFromPathname(window.location.pathname) === 'compare' &&
    !window.location.hash
  ) {
    actions.openCompareBuilds({}, 'btn-open-compare');
  }
}

init();
