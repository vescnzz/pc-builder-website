/**
 * Entry point utama Website PC Builder Indonesia (v1.2).
 *
 * Arsitektur v1.2 (Option C: Custom Enthusiast Showcase + Unified Single-Window + Slide-Over Drawer):
 * - Memuat katalog dari fetch('./data/components.json') dengan fallback stubData.js hanya jika gagal.
 * - Mengimpor seluruh aturan kompatibilitas, estimasi daya, codec URL, dan storage
 *   dari js/logic/* dan js/share/* sesuai docs/CONTRACT.md tanpa duplikasi logika.
 * - Menyimpan preferensi personalisasi di localStorage (pcbuilder_id_prefs_v1).
 * - Pembaruan DOM selektif menjaga posisi scroll halaman utama saat drawer dibuka/ditutup
 *   maupun saat komponen dipilih.
 */

import { CATEGORIES, MAX_STORAGE_ITEMS, createEmptyBuild } from './logic/constants.js';
import { checkCompatibility } from './logic/compatibility.js';
import { estimatePower } from './logic/power.js';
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
import { createBuildSheet } from './ui/buildSheet.js';
import { createChassisPreview } from './ui/chassisPreview.js';
import { renderPickerDrawer } from './ui/pickerDrawer.js';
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
  prefsOpen: false,
  build: createEmptyBuild(),
  drawer: null, // null | { category: string, storageReplaceIndex: number | null, triggerId: string | null }
  drawerFilters: {
    query: '',
    brand: 'all',
    quickChip: 'all',
    onlyCompatible: false,
    sort: 'compatible-first',
  },
  bannerNotice: null,
  sampleNoteDismissed: false,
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
  modal: document.getElementById('modal-root'),
};

/**
 * Memuat katalog dari ./data/components.json dengan fallback STUB_DB jika gagal.
 */
async function loadComponentDatabase() {
  try {
    const response = await fetch(DATA_URL, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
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

/**
 * Menormalkan objek Build terhadap katalog aktif menggunakan buildCodec.
 */
function sanitizeBuildAgainstDb(rawBuild) {
  const encoded = encodeBuild(rawBuild || createEmptyBuild());
  return encoded ? decodeBuild(encoded, state.db) : createEmptyBuild();
}

/**
 * Membaca hash URL (#build=...) dan memuat rakitan jika valid.
 */
function applyBuildFromHash(hash, { showFeedback = true } = {}) {
  const payload = extractBuildFromHash(hash || '');
  if (!payload) return false;

  const s = getStrings(state.prefs.lang);
  const decoded = decodeBuild(hash, state.db);
  const { totalItems } = countBuildSelection(decoded);

  if (totalItems > 0) {
    state.build = decoded;
    state.lastSyncedHash = hash;
    if (showFeedback) {
      const msg = s.toastHashLoaded(totalItems);
      state.bannerNotice = { type: 'ok', message: msg, dismissible: true };
      showToast(msg, 'ok', state.prefs.lang);
    }
    return true;
  }

  if (showFeedback) {
    const warnMsg = s.toastHashInvalid;
    state.bannerNotice = { type: 'warning', message: warnMsg, dismissible: true };
    showToast(warnMsg, 'warning', state.prefs.lang);
  }
  return false;
}

/**
 * Memperbarui hash URL di address bar tanpa merusak riwayat.
 */
function syncUrlHashWithBuild() {
  const nextHash = buildToHash(state.build);
  state.lastSyncedHash = nextHash;

  const baseUrl = window.location.href.split('#')[0];
  const fullUrl = nextHash ? `${baseUrl}${nextHash}` : baseUrl;

  try {
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState(null, '', fullUrl);
    } else if (nextHash) {
      window.location.hash = nextHash;
    }
  } catch {
    if (nextHash) {
      window.location.hash = nextHash;
    }
  }

  return fullUrl;
}

/**
 * Menyalin teks lewat Clipboard API dengan fallback execCommand('copy').
 */
async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut ke fallback execCommand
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

/* ==================== Aksi Personalisasi & Bahasa ==================== */

function updatePrefs(patch) {
  const prevLang = state.prefs.lang;
  const prevPrice = state.prefs.priceMode;
  const prevCompat = state.prefs.compatLock;

  state.prefs = savePrefs({ ...state.prefs, ...patch });
  applyPrefsToDocument(state.prefs);

  // Perbarui judul dokumen sesuai bahasa
  document.title =
    state.prefs.lang === 'en'
      ? 'PC Builder Indonesia | Custom PC Compatibility & Power Telemetry'
      : 'PC Builder Indonesia | Rakit PC Mudah & Kompatibel';

  // Jika hanya tema/aksen/kepadatan berubah, cukup render header & pertahankan scroll
  if (
    prevLang === state.prefs.lang &&
    prevPrice === state.prefs.priceMode &&
    prevCompat === state.prefs.compatLock
  ) {
    renderHeaderOnly();
    return;
  }

  renderAll();
}

function setPrefsOpen(open) {
  state.prefsOpen = Boolean(open);
  renderHeaderOnly();
}

/* ==================== Aksi Build & Slide-Over Drawer ==================== */

function openDrawer(category, storageReplaceIndex = null, triggerId = null) {
  if (!CATEGORIES.includes(category)) return;
  state.prefsOpen = false;
  state.drawer = { category, storageReplaceIndex, triggerId };
  state.drawerFilters = {
    query: '',
    brand: 'all',
    quickChip: 'all',
    onlyCompatible: false,
    sort: 'compatible-first',
  };
  renderHeaderOnly();
  renderWorkspaceOnly();
  renderDrawerOnly();
}

function closeDrawer() {
  state.drawer = null;
  renderWorkspaceOnly();
  renderDrawerOnly();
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
  const msg = s.presetLoadedToast(title);
  state.bannerNotice = { type: 'ok', message: msg, dismissible: true };
  showToast(msg, 'ok', state.prefs.lang);
  renderAll();
}

function selectSingleComponent(cat, componentId) {
  if (!CATEGORIES.includes(cat) || cat === 'storage') return;
  state.build = { ...state.build, [cat]: componentId };
  state.drawer = null;
  renderWorkspaceOnly();
  renderDrawerOnly();
}

function removeSingleComponent(cat) {
  if (!CATEGORIES.includes(cat) || cat === 'storage') return;
  state.build = { ...state.build, [cat]: null };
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

/* ==================== Aksi Simpan, Rename, Duplikat, Ekspor/Impor, Link, Reset ==================== */

async function handleCopyLink() {
  const s = getStrings(state.prefs.lang);
  const { totalItems } = countBuildSelection(state.build);
  if (totalItems === 0) {
    showToast(s.toastCopyEmpty, 'warning', state.prefs.lang);
    return;
  }

  const fullUrl = syncUrlHashWithBuild();
  const copied = await copyTextToClipboard(fullUrl);
  if (copied) {
    showToast(s.toastCopyOk, 'ok', state.prefs.lang);
  } else {
    state.modal = { type: 'copy-fallback', url: fullUrl };
    renderModalOnly();
  }
}

function openSaveModal() {
  state.prefsOpen = false;
  state.savedBuilds = loadBuilds();
  state.modal = {
    type: 'save',
    error: null,
    renamingName: null,
    importOpen: false,
    importError: null,
  };
  renderHeaderOnly();
  renderModalOnly();
}

function openResetModal() {
  state.prefsOpen = false;
  state.modal = { type: 'reset' };
  renderHeaderOnly();
  renderModalOnly();
}

function closeModal() {
  state.modal = null;
  renderModalOnly();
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

  state.modal = {
    type: 'save',
    error: null,
    renamingName: null,
    importOpen: false,
    importError: null,
  };
  showToast(s.toastSaved(name.trim()), 'ok', state.prefs.lang);
  renderAll();
}

function handleLoadSavedBuild(entry) {
  if (!entry || !entry.build) return;
  const s = getStrings(state.prefs.lang);
  state.build = sanitizeBuildAgainstDb(entry.build);
  state.drawer = null;
  state.modal = null;
  syncUrlHashWithBuild();
  const msg = s.toastLoaded(entry.name);
  state.bannerNotice = { type: 'info', message: msg, dismissible: true };
  showToast(msg, 'ok', state.prefs.lang);
  renderAll();
}

function handleDeleteSavedBuild(name) {
  const s = getStrings(state.prefs.lang);
  const result = deleteBuild(name);
  state.savedBuilds = Array.isArray(result.builds) ? result.builds : loadBuilds();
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
    a.download = 'pcbuilder-id-builds.json';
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
  state.bannerNotice = null;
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
    prefsOpen: state.prefsOpen,
    savedCount: state.savedBuilds.length,
    onTogglePrefsOpen: setPrefsOpen,
    onUpdatePrefs: updatePrefs,
    onOpenSaveModal: openSaveModal,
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
    bannerNotice: state.bannerNotice,
    sampleNoteDismissed: state.sampleNoteDismissed,
    dbNote: state.db.note || null,
    onDismissNotice: () => {
      state.bannerNotice = null;
      renderBannerAndFooter();
    },
    onDismissSampleNote: () => {
      state.sampleNoteDismissed = true;
      renderBannerAndFooter();
    },
  });

  renderFooter(mounts.footer, {
    lang: state.prefs.lang,
    totalComponents: state.db.components.length,
    usingStubData: state.usingStubData,
  });
}

function renderWorkspaceOnly() {
  if (!mounts.main) return;

  // Jaga posisi scroll halaman utama selama pembaruan DOM
  const prevScrollX = window.scrollX;
  const prevScrollY = window.scrollY;

  const compatResult = checkCompatibility(state.build, state.db);
  const issues = Array.isArray(compatResult?.issues) ? compatResult.issues : [];
  const power = estimatePower(state.build, state.db);

  clearEl(mounts.main);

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
    }),
    createSummaryPanel({
      build: state.build,
      componentsById: state.componentsById,
      issues,
      power,
      savedCount: state.savedBuilds.length,
      prefs: state.prefs,
      onOpenSaveModal: openSaveModal,
      onCopyLink: handleCopyLink,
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
  renderHeaderOnly();
  renderBannerAndFooter();
  renderWorkspaceOnly();
  renderDrawerOnly();
  renderModalOnly();
}

/* ==================== Bootstrap ==================== */

async function init() {
  applyPrefsToDocument(state.prefs);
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
    }
  });

  renderAll();
}

init();
