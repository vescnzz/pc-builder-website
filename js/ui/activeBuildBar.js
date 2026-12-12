/**
 * Bar Status Rakitan Aktif terpisah (#active-build-window) untuk aPart City.
 * Ditempatkan tepat di bawah #app-header dan di atas #app-banner, tetap tampil
 * di jendela PC Builder maupun FPS Calculator.
 *
 * Fitur:
 * - Nama rakitan besar & tegas (atau "Rakitan baru" / "Untitled build" lembut saat kosong/belum dinamai)
 * - Titik status solid non-pulsing + status 1 kata ("Tersimpan"/"Diubah" | "Saved"/"Edited") saat ada part
 * - Tombol pensil >=44px (#btn-active-bar-rename) untuk ganti nama inline (Enter simpan, Escape batal)
 * - Kontrol simpan/kelola non-primary agar tombol Save Build di panel ringkasan tetap satu-satunya CTA utama
 */

import { CATEGORIES } from '../logic/constants.js';
import { encodeBuild } from '../share/buildCodec.js';
import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { STARTER_PRESETS, ONBOARDING_PRESETS } from './presets.js';
import { countBuildSelection } from './summaryPanel.js';

export function createEmptyActiveBuildMeta() {
  return {
    source: 'empty',
    sourceId: null,
    name: null,
    isRenamed: false,
    baselineEncoded: '',
    detachedFrom: null,
  };
}

function getOriginBadge(source, s) {
  switch (source) {
    case 'preset':
      return s.activeBarSourcePreset;
    case 'saved':
      return s.activeBarSourceSaved;
    case 'shared':
      return s.activeBarSourceShared;
    case 'custom':
      return s.activeBarSourceCustom;
    case 'empty':
    default:
      return s.activeBarSourceEmpty;
  }
}

function getExplicitName(meta) {
  return meta && typeof meta.name === 'string' ? meta.name.trim() : '';
}

function isBuildUnnamed(source, meta) {
  const explicitName = getExplicitName(meta);
  if (source === 'empty') {
    return explicitName.length === 0;
  }
  if (source === 'custom') {
    return explicitName.length === 0 && !meta.detachedFrom;
  }
  return false;
}

function resolveDisplayName(source, meta, lang, s) {
  const explicitName = getExplicitName(meta);

  if (source === 'empty') {
    return explicitName || s.activeBarEmptyName;
  }
  if (source === 'preset') {
    if (meta.isRenamed && explicitName) {
      return explicitName;
    }
    const preset = meta.sourceId
      ? STARTER_PRESETS.find((p) => p.id === meta.sourceId) ||
        ONBOARDING_PRESETS.find((p) => p.id === meta.sourceId)
      : null;
    if (preset && preset.title) {
      return preset.title[lang] || preset.title.id;
    }
    return explicitName || s.activeBarEmptyName;
  }
  if (source === 'saved') {
    return explicitName || s.activeBarEmptyName;
  }
  if (source === 'shared') {
    return explicitName || s.activeBarSharedName;
  }
  if (explicitName) {
    return explicitName;
  }
  if (meta.detachedFrom) {
    return s.activeBarDetachedName(meta.detachedFrom);
  }
  return s.activeBarEmptyName;
}

/**
 * Pure view-model resolver for #active-build-window across all 5 states.
 */
export function resolveActiveBuildViewModel({
  build,
  activeBuildMeta,
  savedCount = 0,
  lang = 'id',
}) {
  const s = getStrings(lang);
  const meta = activeBuildMeta && typeof activeBuildMeta === 'object'
    ? activeBuildMeta
    : createEmptyActiveBuildMeta();
  const { filledCategories, totalItems } = countBuildSelection(build || {});

  if (totalItems === 0) {
    const unnamed = isBuildUnnamed('empty', meta);
    const displayName = resolveDisplayName('empty', meta, lang, s);
    return {
      stateKey: 'empty',
      source: 'empty',
      isEmpty: true,
      isUnnamed: unnamed,
      isDirty: false,
      statusKind: 'none',
      statusLabel: '',
      filledCategories,
      totalCategories: CATEGORIES.length,
      totalItems,
      originBadge: getOriginBadge('empty', s),
      displayName,
      renameInitialValue: unnamed ? '' : displayName,
      dirtyLabel: s.activeBarDirtyLabel,
      slotsText: s.activeBarSlots(filledCategories, CATEGORIES.length),
      showSave: false,
      saveLabel: s.activeBarSaveBtn,
      savePrefillName: unnamed ? '' : displayName,
      showSwitch: savedCount > 0,
      switchLabel: s.activeBarLoadSavedBtn,
      switchTarget: '__first_saved__',
      switchClassName: 'btn btn-accent-outline',
      ariaLabel: s.activeBarAriaLabel,
    };
  }

  const effectiveSource = meta.source === 'empty' ? 'custom' : meta.source;
  const currentEncoded = encodeBuild(build || {});
  const baseline = typeof meta.baselineEncoded === 'string' ? meta.baselineEncoded : '';
  const isDirty = effectiveSource === 'custom' || currentEncoded !== baseline;
  const stateKey = isDirty ? 'dirty' : effectiveSource;
  const unnamed = isBuildUnnamed(effectiveSource, meta);
  const displayName = resolveDisplayName(effectiveSource, meta, lang, s);
  const explicitName = getExplicitName(meta);

  const isSavedClean = effectiveSource === 'saved' && !isDirty;
  const statusKind = isSavedClean ? 'saved' : 'edited';
  const statusLabel = isSavedClean ? s.activeBarStatusSaved : s.activeBarStatusEdited;

  const showSave =
    isDirty ||
    effectiveSource === 'preset' ||
    effectiveSource === 'shared' ||
    effectiveSource === 'custom';

  const saveLabel =
    effectiveSource === 'saved' && isDirty ? s.activeBarUpdateBtn : s.activeBarSaveBtn;

  const savePrefillName =
    effectiveSource === 'saved' && explicitName
      ? explicitName
      : (meta.isRenamed || effectiveSource === 'custom') && explicitName
        ? explicitName
        : effectiveSource === 'custom' && meta.detachedFrom
          ? meta.detachedFrom
          : '';

  const showSwitch =
    savedCount > 0 || effectiveSource === 'saved' || effectiveSource === 'preset';

  const switchLabel =
    effectiveSource === 'preset' && !isDirty ? s.activeBarSavedBuildsBtn : s.activeBarManageBtn;

  const switchTarget =
    effectiveSource === 'saved' && !isDirty && explicitName ? explicitName : '__active__';

  return {
    stateKey,
    source: effectiveSource,
    isEmpty: false,
    isUnnamed: unnamed,
    isDirty,
    statusKind,
    statusLabel,
    filledCategories,
    totalCategories: CATEGORIES.length,
    totalItems,
    originBadge: getOriginBadge(effectiveSource, s),
    displayName,
    renameInitialValue: unnamed ? '' : displayName,
    dirtyLabel: s.activeBarDirtyLabel,
    slotsText: s.activeBarSlots(filledCategories, CATEGORIES.length),
    showSave,
    saveLabel,
    savePrefillName,
    showSwitch,
    switchLabel,
    switchTarget,
    switchClassName: 'btn',
    ariaLabel: s.activeBarAriaLabel,
  };
}

function mountActiveBuildBar(container, opts, isEditing) {
  const {
    build,
    activeBuildMeta,
    savedCount = 0,
    lang = 'id',
    onOpenSaveModal,
    onOpenShowcase,
    onRenameActiveBuild,
  } = opts;

  clearEl(container);

  const s = getStrings(lang);
  const vm = resolveActiveBuildViewModel({ build, activeBuildMeta, savedCount, lang });

  container.setAttribute('aria-label', vm.ariaLabel);
  container.dataset.buildState = vm.stateKey;
  container.dataset.buildSource = vm.source;
  container.dataset.dirty = String(vm.isDirty);

  const focusRenameTrigger = () => {
    const trigger = container.querySelector('#btn-active-bar-rename');
    if (trigger && typeof trigger.focus === 'function') {
      trigger.focus({ preventScroll: true });
    }
  };

  let mainIdentityContent;

  if (isEditing) {
    const inputEl = el('input', {
      id: 'active-build-rename-input',
      type: 'text',
      className: 'input-control active-build-rename-input',
      maxlength: '60',
      value: vm.renameInitialValue,
      placeholder: s.activeBarRenamePlaceholder,
      'aria-label': s.activeBarRenameLabel,
      onKeydown: (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          mountActiveBuildBar(container, opts, false);
          focusRenameTrigger();
        }
      },
    });

    const handleCancel = () => {
      mountActiveBuildBar(container, opts, false);
      focusRenameTrigger();
    };

    const renameForm = el(
      'form',
      {
        className: 'active-build-rename-form',
        onSubmit: (e) => {
          e.preventDefault();
          const result =
            typeof onRenameActiveBuild === 'function'
              ? onRenameActiveBuild(inputEl.value)
              : { ok: true };
          if (result === false || (result && result.ok === false)) {
            inputEl.focus({ preventScroll: true });
            return;
          }
          if (container.querySelector('#active-build-rename-input')) {
            mountActiveBuildBar(container, opts, false);
            focusRenameTrigger();
          }
        },
      },
      el('label', { className: 'sr-only', for: 'active-build-rename-input' }, s.activeBarRenameLabel),
      inputEl,
      el(
        'button',
        {
          id: 'btn-active-bar-rename-save',
          type: 'submit',
          className: 'btn btn-accent-outline active-build-rename-confirm',
        },
        createIcon('checkPlain', 15),
        s.activeBarRenameConfirm,
      ),
      el(
        'button',
        {
          id: 'btn-active-bar-rename-cancel',
          type: 'button',
          className: 'btn btn-ghost btn-icon',
          'aria-label': s.modalCancel,
          title: s.modalCancel,
          onClick: handleCancel,
        },
        createIcon('close', 16),
      ),
    );

    mainIdentityContent = el('div', { className: 'active-build-main active-build-main--editing' }, renameForm);

    const focusInput = () => {
      inputEl.focus({ preventScroll: true });
      if (inputEl.value) {
        inputEl.select();
      }
    };
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(focusInput);
    } else {
      focusInput();
    }
  } else {
    const renameBtn = el(
      'button',
      {
        id: 'btn-active-bar-rename',
        type: 'button',
        className: 'btn btn-ghost btn-icon active-build-rename-btn',
        'aria-label': s.activeBarRenameAria,
        title: s.activeBarRenameAria,
        onClick: () => mountActiveBuildBar(container, opts, true),
      },
      createIcon('pencil', 16),
    );

    mainIdentityContent = el(
      'div',
      { className: 'active-build-main' },
      el(
        'span',
        {
          className: vm.isUnnamed ? 'active-build-name active-build-name--empty' : 'active-build-name',
          title: vm.displayName,
        },
        vm.displayName,
      ),
      renameBtn,
    );
  }

  const statusPill =
    !vm.isEmpty && vm.statusLabel
      ? el(
          'span',
          {
            className:
              vm.statusKind === 'saved'
                ? 'active-build-status active-build-status--saved'
                : 'active-build-status active-build-status--edited',
          },
          el('span', {
            className:
              vm.statusKind === 'saved'
                ? 'active-build-status-dot active-build-status-dot--saved'
                : 'active-build-status-dot active-build-status-dot--edited',
            'aria-hidden': 'true',
          }),
          vm.statusLabel,
        )
      : null;

  const identityEl = el(
    'div',
    { className: 'active-build-identity' },
    mainIdentityContent,
    statusPill,
  );

  const actionsEl =
    vm.showSave || vm.showSwitch
      ? el(
          'div',
          { className: 'active-build-actions' },
          vm.showSave
            ? el(
                'button',
                {
                  id: 'btn-active-bar-save',
                  type: 'button',
                  className: 'btn btn-accent-outline',
                  'aria-haspopup': 'dialog',
                  onClick: () => {
                    if (typeof onOpenSaveModal === 'function') {
                      onOpenSaveModal(vm.savePrefillName);
                    }
                  },
                },
                createIcon('save', 15),
                vm.saveLabel,
              )
            : null,
          vm.showSwitch
            ? el(
                'button',
                {
                  id: 'btn-active-bar-switch',
                  type: 'button',
                  className: vm.switchClassName,
                  'aria-haspopup': 'dialog',
                  onClick: () => {
                    if (typeof onOpenShowcase === 'function') {
                      onOpenShowcase(vm.switchTarget, 'btn-active-bar-switch');
                    }
                  },
                },
                vm.switchLabel,
              )
            : null,
        )
      : null;

  const controlsEl = el(
    'div',
    { className: 'active-build-controls' },
    el('span', { className: 'active-build-slots' }, vm.slotsText),
    actionsEl,
  );

  container.appendChild(
    el('div', { className: 'container active-build-inner' }, identityEl, controlsEl),
  );
}

export function renderActiveBuildBar(container, opts = {}) {
  if (!container) return;
  mountActiveBuildBar(container, opts, false);
}
