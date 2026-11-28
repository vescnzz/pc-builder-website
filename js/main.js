/**
 * Entry point utama PartCraft (v2.1: PC Builder, Model 3D Terpisah & FPS Calculator).
 *
 * Arsitektur v2.1:
 * - Memuat katalog dari fetch('./data/components.json') dengan fallback stubData.js hanya jika gagal.
 * - Mengimpor seluruh aturan kompatibilitas, estimasi daya, estimasi FPS, codec URL, dan storage
 *   dari js/logic/* dan js/share/* sesuai docs/CONTRACT.md tanpa duplikasi logika.
 * - Mendukung 2 Jendela Utama (PC Builder & FPS Calculator), Tab Pengaturan Gear (#settings-root),
 *   Overlay Model 3D Terpisah (#model3d-root), Tab Build Tersimpan & Toko (#showcase-root),
 *   Slide-Over Catalog Drawer (#drawer-root), Side Rails 1440px, dan bubble toast pojok kanan bawah.
 */

import { CATEGORIES, MAX_STORAGE_ITEMS, createEmptyBuild } from './logic/constants.js';
import { checkCompatibility } from './logic/compatibility.js';
import { estimatePower } from './logic/power.js';
import { canCalculateFps } from './logic/fps.js';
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
import { formatComponentTitle } from './ui/format.js';
import { renderHeader, renderBanner, renderFooter } from './ui/header.js';
import { renderSideRails } from './ui/sideRails.js';
import { createBuildSheet } from './ui/buildSheet.js';
import { createChassisPreview } from './ui/chassisPreview.js';
import { renderModel3dOverlay } from './ui/model3dOverlay.js';
import { renderPickerDrawer } from './ui/pickerDrawer.js';
import { renderSettingsTab } from './ui/settingsTab.js';
import { renderBuildShowcase } from './ui/buildShowcase.js';
import { createFpsView } from './ui/fpsView.js';
import {
  createMobileSummaryBar,
  createSummaryPanel,
  countBuildSelection,
} from './ui/summaryPanel.js';
import { renderModal } from './ui/modals.js';
import { showToast } from './ui/toast.js';

const DATA_URL = './data/components.json';

const state = {
  db: { schema_version: 1, currency: 'IDR', components: [] },
  componentsById: new Map(),
  usingStubData: false,
  loadError: null,
  prefs: loadPrefs(),
  activeWindow: 'builder', // 'builder' | 'fps'
  fpsResolution: '1080p',
  fpsQuality: 'high',
  model3dOverlay: null, // null | { build, title: string | null, triggerId: string | null }
  settingsTab: null, // null | { triggerId: string | null }
  showcaseTab: null, // null | { selectedName: string, triggerId: string | null }
  build: createEmptyBuild(),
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
};

const mounts = {
  header: document.getElementById('app-header'),
  banner: document.getElementById('app-banner'),
  main: document.getElementById('app-main'),
  footer: document.getElementById('app-footer'),
  drawer: document.getElementById('drawer-root'),
  model3d: document.getElementById('model3d-root'),
  settings: document.getElementById('settings-root'),
  showcase: document.getElementById('showcase-root'),
  modal: document.getElementById('modal-root'),
};

function syncBodyOverlayLock() {
  const anyOpen = Boolean(
    state.drawer ||
      state.model3dOverlay ||
      state.settingsTab ||
      state.showcaseTab ||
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

function sanitizeBuildAgainstDb(rawBuild) {
  const encoded = encodeBuild(rawBuild || createEmptyBuild());
  return encoded ? decodeBuild(encoded, state.db) : createEmptyBuild();
}

function ensureValidActiveWindow() {
  if (state.activeWindow === 'fps' && !canCalculateFps(state.build, state.db).ready) {
    state.activeWindow = 'builder';
  }
}

function applyBuildFromHash(hash, { showFeedback = true } = {}) {
  const payload = extractBuildFromHash(hash || '');
  if (!payload) return false;

  const s = getStrings(state.prefs.lang);
  const decoded = decodeBuild(hash, state.db);
  const { totalItems } = countBuildSelection(decoded);

  if (totalItems > 0) {
    state.build = decoded;
    state.lastSyncedHash = hash;
    ensureValidActiveWindow();
    if (showFeedback) {
      showToast(s.toastHashLoaded(totalItems), 'ok', state.prefs.lang);
    }
    return true;
  }

  state.build = createEmptyBuild();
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

/* ==================== Navigasi 2 Jendela (PC Builder | FPS Calculator) ==================== */

function switchWindow(nextWindow) {
  const s = getStrings(state.prefs.lang);
  if (nextWindow === 'fps') {
    const status = canCalculateFps(state.build, state.db);
    if (!status.ready) {
      // Tetap di PC Builder dan tampilkan bubble merah di pojok kanan bawah
      showToast(s.fpsNotReadyToast, 'error', state.prefs.lang, 3800);
      return;
    }
    state.drawer = null;
    state.activeWindow = 'fps';
    renderHeaderOnly();
    renderWorkspaceOnly();
    renderDrawerOnly();
    syncBodyOverlayLock();
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }

  state.activeWindow = 'builder';
  renderHeaderOnly();
  renderWorkspaceOnly();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/* ==================== Personalisasi, Model 3D, Settings Tab & Showcase Tab ==================== */

function updatePrefs(patch) {
  const prev = state.prefs;
  state.prefs = savePrefs({ ...state.prefs, ...patch });
  applyPrefsToDocument(state.prefs);

  document.title = 'PartCraft | PC Builder & FPS Calculator';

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
  state.showcaseTab = { selectedName, triggerId };
  renderHeaderOnly();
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
  state.build = sanitizeBuildAgainstDb(preset.build);
  state.drawer = null;
  syncUrlHashWithBuild();
  const title = preset.title[state.prefs.lang] || preset.title.id;
  showToast(s.presetLoadedToast(title), 'ok', state.prefs.lang);
  renderAll();
}

function selectSingleComponent(cat, componentId) {
  if (!CATEGORIES.includes(cat) || cat === 'storage') return;
  state.build = { ...state.build, [cat]: componentId };
  state.drawer = null;
  renderWorkspaceOnly();
  renderDrawerOnly();
  syncBodyOverlayLock();
}

function removeSingleComponent(cat) {
  if (!CATEGORIES.includes(cat) || cat === 'storage') return;
  state.build = { ...state.build, [cat]: null };
  ensureValidActiveWindow();
  renderHeaderOnly();
  renderWorkspaceOnly();
  if (state.drawer) renderDrawerOnly();
}

function addOrReplaceStorage(componentId) {
  const s = getStrings(state.prefs.lang);
  const current = Array.isArray(state.build.storage) ? [...state.build.storage] : [];
  const replaceIdx = state.drawer ? state.drawer.storageReplaceIndex : null;

  if (replaceIdx !== null && replaceIdx >= 0 && replaceIdx < current.length) {
    current[replaceIdx] = componentId;
    state.build = { ...state.build, storage: current };
    state.drawer = null;
    renderWorkspaceOnly();
    renderDrawerOnly();
    syncBodyOverlayLock();
    return;
  }

  if (current.length >= MAX_STORAGE_ITEMS) {
    showToast(s.toastStorageFull(MAX_STORAGE_ITEMS), 'warning', state.prefs.lang);
    return;
  }

  current.push(componentId);
  state.build = { ...state.build, storage: current };
  const comp = state.componentsById.get(componentId);
  showToast(
    s.toastStorageAdded(comp ? formatComponentTitle(comp) : componentId, current.length, MAX_STORAGE_ITEMS),
    'ok',
    state.prefs.lang,
  );
  state.drawer = null;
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
  current.splice(index, 1);
  state.build = { ...state.build, storage: current };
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

function openSaveModal() {
  state.savedBuilds = loadBuilds();
  state.modal = {
    type: 'save',
    error: null,
    renamingName: null,
    importOpen: false,
    importError: null,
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
      error: result.error || 'Nama build tidak boleh kosong.',
    };
    renderModalOnly();
    return;
  }

  const savedName = name.trim();
  state.modal = null;
  state.showcaseTab = { selectedName: savedName, triggerId: 'btn-open-save-modal' };
  showToast(s.toastSaved(savedName), 'ok', state.prefs.lang);
  renderAll();
}

function handleLoadSavedBuild(entry) {
  if (!entry || !entry.build) return;
  const s = getStrings(state.prefs.lang);
  state.build = sanitizeBuildAgainstDb(entry.build);
  state.drawer = null;
  state.modal = null;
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
  if (result.ok) {
    showToast(s.toastDeleted(name), 'info', state.prefs.lang);
  } else {
    showToast(result.error || 'Error', 'error', state.prefs.lang);
  }
  renderAll();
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
  state.modal = { ...state.modal, renamingName: null, error: null };
  showToast(s.toastRenamed(oldName, newName), 'ok', state.prefs.lang);
  renderAll();
}

function handleDuplicateSavedBuild(entry) {
  if (!entry || !entry.build) return;
  const s = getStrings(state.prefs.lang);
  const existingNames = new Set(state.savedBuilds.map((b) => b.name));
  const suffix = state.prefs.lang === 'en' ? 'Copy' : 'Salinan';
  let candidate = `${entry.name} (${suffix})`;
  let counter = 2;
  while (existingNames.has(candidate)) {
    candidate = `${entry.name} (${suffix} ${counter})`;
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
    a.download = 'partcraft-builds.json';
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
  state.build = createEmptyBuild();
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

  renderHeader(mounts.header, {
    prefs: state.prefs,
    activeWindow: state.activeWindow,
    settingsOpen: Boolean(state.settingsTab),
    showcaseOpen: Boolean(state.showcaseTab),
    savedCount: state.savedBuilds.length,
    onSwitchWindow: switchWindow,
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

  clearEl(mounts.main);

  // Jendela 2: FPS Calculator
  if (state.activeWindow === 'fps') {
    mounts.main.appendChild(
      createFpsView({
        build: state.build,
        db: state.db,
        prefs: state.prefs,
        resolution: state.fpsResolution,
        quality: state.fpsQuality,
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
        onBackToBuilder: () => switchWindow('builder'),
      }),
    );

    if (window.scrollX !== prevScrollX || window.scrollY !== prevScrollY) {
      window.scrollTo(prevScrollX, prevScrollY);
    }
    return;
  }

  // Jendela 1: PC Builder
  const issues = getVisibleCompatibilityIssues(state.build);
  const power = estimatePower(state.build, state.db);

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
      prefs: state.prefs,
      onApplyPreset: applyPreset,
      onOpenDrawer: openDrawer,
      onRemoveComponent: removeSingleComponent,
      onRemoveStorage: removeStorageAt,
    }),
  );

  const summaryCol = el(
    'div',
    { className: 'summary-column' },
    createChassisPreview({
      build: state.build,
      componentsById: state.componentsById,
      issues,
      activeDrawerCategory: state.drawer ? state.drawer.category : null,
      lang: state.prefs.lang,
      onOpenDrawer: openDrawer,
      onOpen3dViewer: openModel3dViewer,
    }),
    createSummaryPanel({
      build: state.build,
      componentsById: state.componentsById,
      issues,
      power,
      savedCount: state.savedBuilds.length,
      prefs: state.prefs,
      onOpenSaveModal: openSaveModal,
      onCopyLink: () => handleCopyLink(state.build),
      onOpenResetModal: openResetModal,
    }),
  );

  mounts.main.appendChild(
    el('div', { className: 'container workspace-grid' }, builderCol, summaryCol),
  );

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
  });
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
  renderBannerAndFooter();
  renderWorkspaceOnly();
  renderDrawerOnly();
  renderModel3dOnly();
  renderSettingsOnly();
  renderShowcaseOnly();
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
  document.title = 'PartCraft | PC Builder & FPS Calculator';
  renderSideRails();
  setupButtonClickPopAnimation();

  await loadComponentDatabase();
  state.savedBuilds = loadBuilds();

  if (window.location.hash) {
    applyBuildFromHash(window.location.hash, { showFeedback: true });
  }

  window.addEventListener('hashchange', () => {
    const currentHash = window.location.hash || '';
    if (currentHash === state.lastSyncedHash) return;
    if (extractBuildFromHash(currentHash)) {
      applyBuildFromHash(currentHash, { showFeedback: true });
      renderAll();
    } else if (!currentHash) {
      state.build = createEmptyBuild();
      state.lastSyncedHash = '';
      ensureValidActiveWindow();
      renderAll();
    }
  });

  renderAll();
}

init();
