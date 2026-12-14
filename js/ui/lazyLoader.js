/**
 * Dynamic import() Lazy Loader for Secondary Views (aPart City v3.4).
 *
 * Keeps initial Welcome / PC Builder startup lean by loading heavy secondary
 * modules (pcModel3d, model3dOverlay, monitorView, fpsView, buildShowcase)
 * on demand, with module caching, promise deduplication, and calm skeletons.
 */

import { el } from './dom.js';

const MODULE_SPECS = {
  pcModel3d: () => import('./pcModel3d.js'),
  model3dOverlay: () => import('./model3dOverlay.js'),
  monitorView: () => import('./monitorView.js'),
  fpsView: () => import('./fpsView.js'),
  buildShowcase: () => import('./buildShowcase.js'),
  autoBuilderModal: () => import('./autoBuilderModal.js'),
  upgradeAdvisorView: () => import('./upgradeAdvisorView.js'),
  compareView: () => import('./compareView.js'),
};

const loadedModules = new Map();
const inFlightLoads = new Map();

export function getLoadedModule(key) {
  return loadedModules.get(key) || null;
}

export function isModuleLoaded(key) {
  return loadedModules.has(key);
}

export async function loadUiModule(key) {
  if (loadedModules.has(key)) {
    return loadedModules.get(key);
  }
  if (inFlightLoads.has(key)) {
    return inFlightLoads.get(key);
  }

  const importer = MODULE_SPECS[key];
  if (typeof importer !== 'function') {
    throw new Error(`Unknown lazy UI module: ${key}`);
  }

  const promise = importer()
    .then((mod) => {
      loadedModules.set(key, mod);
      return mod;
    })
    .finally(() => {
      inFlightLoads.delete(key);
    });

  inFlightLoads.set(key, promise);
  return promise;
}

export function loadPcModel3d() {
  return loadUiModule('pcModel3d');
}

export function loadModel3dOverlay() {
  return loadUiModule('model3dOverlay');
}

export function loadMonitorView() {
  return loadUiModule('monitorView');
}

export function loadFpsView() {
  return loadUiModule('fpsView');
}

export function loadBuildShowcase() {
  return loadUiModule('buildShowcase');
}

export function loadAutoBuilderModal() {
  return loadUiModule('autoBuilderModal');
}

export function loadUpgradeAdvisorView() {
  return loadUiModule('upgradeAdvisorView');
}

export function loadCompareView() {
  return loadUiModule('compareView');
}

/**
 * Calm accessible workspace loading skeleton (honors R-27 & prefers-reduced-motion).
 */
export function createLazyLoadingView({ title, subtitle }) {
  return el(
    'div',
    { className: 'container' },
    el(
      'section',
      {
        className: 'lazy-view-loading',
        role: 'status',
        'aria-live': 'polite',
        'aria-busy': 'true',
      },
      el(
        'div',
        { className: 'lazy-view-loading-head' },
        el('h2', { className: 'lazy-view-loading-title' }, title),
        el('p', { className: 'lazy-view-loading-sub' }, subtitle),
      ),
      el(
        'div',
        { className: 'lazy-skeleton-grid', 'aria-hidden': 'true' },
        el('div', { className: 'lazy-skeleton-bar' }),
        el('div', { className: 'lazy-skeleton-bar' }),
        el('div', { className: 'lazy-skeleton-bar' }),
        el('div', { className: 'lazy-skeleton-bar' }),
      ),
    ),
  );
}

/**
 * Calm compact placeholder for embedded 3D stage or overlays while dynamically importing.
 */
export function createLazyStageSkeleton({ title, subtitle }) {
  return el(
    'div',
    {
      className: 'lazy-stage-skeleton',
      role: 'status',
      'aria-live': 'polite',
      'aria-busy': 'true',
    },
    el('p', { className: 'lazy-stage-skeleton-title' }, title),
    el('p', { className: 'lazy-stage-skeleton-sub' }, subtitle),
  );
}

/**
 * Accessible recovery panel when a dynamically imported view or 3D stage fails offline (audit-001 #8).
 */
export function createLazyErrorView({ title, subtitle, retryLabel, onRetry, compact = false }) {
  const panel = el(
    'section',
    {
      className: 'lazy-error-panel',
      role: 'alert',
    },
    el('h2', { className: 'lazy-error-title' }, title),
    el('p', { className: 'lazy-error-desc' }, subtitle),
    typeof onRetry === 'function'
      ? el(
          'button',
          {
            type: 'button',
            className: 'btn btn-accent-outline btn-sm',
            onClick: onRetry,
          },
          retryLabel,
        )
      : null,
  );
  return compact ? panel : el('div', { className: 'container' }, panel);
}
