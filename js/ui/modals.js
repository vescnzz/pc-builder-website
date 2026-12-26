/**
 * Dialog modal aksesibel di #modal-root (v1.2 dwibahasa ID/EN):
 * - Manajer Build Tersimpan Upgrade: Simpan, Muat, Ganti Nama (inline), Duplikat, Hapus,
 *   Ekspor JSON (file .json), dan Impor JSON (tempel teks atau pilih file .json, divalidasi aman).
 * - Fallback Salin Link (input siap salin jika Clipboard API tidak tersedia).
 * - Konfirmasi Reset Rakitan.
 *
 * Mendukung Escape untuk menutup, focus trap Tab/Shift+Tab, dan pemulihan fokus saat ditutup.
 */

import { CATEGORIES } from '../logic/constants.js';
import { el, clearEl, createIcon } from './dom.js';
import { createPartVisual } from './partArt.js';
import { getStrings } from './i18n.js';
import {
  formatDate,
  formatComponentTitle,
  formatSpecsChips,
  formatOptionalPrice,
  getMarketplaceLinks,
} from './format.js';
import { countBuildSelection } from './summaryPanel.js';

let activeKeydownHandler = null;
let previouslyFocusedEl = null;
let previouslyFocusedId = null;

function isFocusableTarget(node) {
  return Boolean(
    node &&
      node instanceof HTMLElement &&
      node !== document.body &&
      node !== document.documentElement &&
      node.isConnected &&
      typeof node.focus === 'function' &&
      !('disabled' in node && node.disabled),
  );
}

function resolveRestoreFocusTarget(savedEl, savedId) {
  if (isFocusableTarget(savedEl)) return savedEl;
  if (savedId) {
    const byId = document.getElementById(savedId);
    if (isFocusableTarget(byId)) return byId;
  }
  const fallbackSaveBtn = document.getElementById('btn-open-save-modal');
  if (isFocusableTarget(fallbackSaveBtn)) return fallbackSaveBtn;
  const mainEl = document.getElementById('app-main');
  if (isFocusableTarget(mainEl)) return mainEl;
  return null;
}

function detachModalListeners() {
  if (activeKeydownHandler) {
    document.removeEventListener('keydown', activeKeydownHandler);
    activeKeydownHandler = null;
  }
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

/**
 * Merender modal ke #modal-root atau mengosongkannya jika modalState === null.
 */
export function renderModal(root, modalState, callbacks) {
  if (!root) return;
  detachModalListeners();

  const wasOpen = root.childNodes.length > 0;

  if (!modalState) {
    clearEl(root);
    if (
      !document.querySelector(
        '#drawer-root > *, #model3d-root > *, #settings-root > *, #showcase-root > *, #onboarding-root > *',
      )
    ) {
      document.body.classList.remove('overlay-open');
    }
    const savedEl = previouslyFocusedEl;
    const savedId = previouslyFocusedId;
    previouslyFocusedEl = null;
    previouslyFocusedId = null;

    if (wasOpen || savedEl || savedId) {
      const target = resolveRestoreFocusTarget(savedEl, savedId);
      if (target) {
        target.focus({ preventScroll: true });
      }
    }
    return;
  }

  if (
    !previouslyFocusedEl &&
    !previouslyFocusedId &&
    document.activeElement instanceof HTMLElement &&
    document.activeElement !== document.body &&
    document.activeElement !== document.documentElement
  ) {
    previouslyFocusedEl = document.activeElement;
    previouslyFocusedId = document.activeElement.id || null;
  }

  document.body.classList.add('overlay-open');
  clearEl(root);

  const s = getStrings(callbacks.lang);
  let titleText = '';
  let bodyContent = [];
  let footerContent = [];
  let initialFocusEl = null;

  if (modalState.type === 'save') {
    titleText = s.modalSaveTitle;
    const { totalItems } = countBuildSelection(callbacks.build);
    const nameInput = el('input', {
      type: 'text',
      id: 'save-build-name',
      className: 'input-control',
      value: typeof modalState.initialName === 'string' ? modalState.initialName : '',
      placeholder: s.modalSavePlaceholder,
      maxlength: '80',
      required: true,
      'aria-describedby': modalState.error ? 'save-build-error' : null,
    });
    initialFocusEl = nameInput;

    const saveForm = el(
      'form',
      {
        className: 'save-form',
        novalidate: true,
        onSubmit: (e) => {
          e.preventDefault();
          callbacks.onSaveBuild(nameInput.value);
        },
      },
      el('label', { className: 'field-label', for: 'save-build-name' }, s.modalSaveLabel),
      el(
        'div',
        { className: 'save-form-row' },
        nameInput,
        el(
          'button',
          { type: 'submit', className: 'btn btn-primary' },
          createIcon('save', 15),
          s.modalSaveBtn,
        ),
      ),
      modalState.error
        ? el('p', { id: 'save-build-error', className: 'form-error', role: 'alert' }, modalState.error)
        : modalState.afterSaveLabel
          ? el('p', { className: 'metric-sub' }, s.modalSaveBeforeSwitchHint(modalState.afterSaveLabel))
          : el('p', { className: 'metric-sub' }, s.modalSaveHint(totalItems)),
    );

    // Panel Impor JSON opsional (tampil saat user menekan tombol Impor JSON)
    let importPanel = null;
    if (modalState.importOpen) {
      const importTextarea = el('textarea', {
        id: 'import-json-textarea',
        className: 'textarea-control',
        placeholder: s.modalImportPlaceholder,
        'aria-label': s.modalImportLabel,
      });

      const fileInput = el('input', {
        id: 'import-json-file',
        type: 'file',
        accept: '.json,application/json',
        className: 'sr-only',
        onChange: (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          if (typeof file.size === 'number' && file.size > 262144) {
            callbacks.onImportBuildsJson('');
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              importTextarea.value = reader.result;
              callbacks.onImportBuildsJson(reader.result);
            }
          };
          reader.readAsText(file);
        },
      });

      importPanel = el(
        'div',
        { className: 'import-box' },
        el('label', { className: 'field-label', for: 'import-json-textarea' }, s.modalImportLabel),
        importTextarea,
        modalState.importError
          ? el('p', { className: 'form-error', role: 'alert' }, modalState.importError)
          : null,
        el(
          'div',
          { className: 'saved-toolbar-actions' },
          el(
            'button',
            {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              onClick: () => callbacks.onImportBuildsJson(importTextarea.value),
            },
            createIcon('upload', 14),
            s.modalImportApply,
          ),
          el(
            'label',
            { className: 'btn btn-sm', for: 'import-json-file' },
            s.modalImportFile,
          ),
          fileInput,
          el(
            'button',
            {
              type: 'button',
              className: 'btn btn-ghost btn-sm',
              onClick: () => callbacks.onToggleImportBox(false),
            },
            s.modalCancel,
          ),
        ),
      );
      initialFocusEl = importTextarea;
    }

    const savedToolbar = el(
      'div',
      { className: 'saved-toolbar' },
      el('h3', { className: 'summary-section-label' }, s.modalSavedListTitle(callbacks.savedBuilds.length)),
      el(
        'div',
        { className: 'saved-toolbar-actions' },
        el(
          'button',
          {
            id: 'btn-export-builds',
            type: 'button',
            className: 'btn btn-sm',
            disabled: callbacks.savedBuilds.length === 0,
            onClick: callbacks.onExportBuildsJson,
          },
          createIcon('download', 13),
          s.modalExportBtn,
        ),
        el(
          'button',
          {
            id: 'btn-toggle-import',
            type: 'button',
            className: 'btn btn-sm',
            onClick: () => callbacks.onToggleImportBox(!modalState.importOpen),
          },
          createIcon('upload', 13),
          s.modalImportBtn,
        ),
      ),
    );

    const savedListEl =
      callbacks.savedBuilds.length === 0
        ? el('p', { className: 'metric-sub' }, s.modalSavedEmpty)
        : el(
            'ul',
            { className: 'saved-list' },
            callbacks.savedBuilds.map((entry) => {
              const entryStats = countBuildSelection(entry.build || {});
              const isRenaming = modalState.renamingName === entry.name;

              let renameForm = null;
              if (isRenaming) {
                const renameInput = el('input', {
                  type: 'text',
                  id: 'rename-build-input',
                  className: 'input-control',
                  value: entry.name,
                  placeholder: s.modalRenamePlaceholder,
                  maxlength: '80',
                });
                initialFocusEl = renameInput;

                renameForm = el(
                  'form',
                  {
                    className: 'rename-inline-form',
                    novalidate: true,
                    onSubmit: (e) => {
                      e.preventDefault();
                      callbacks.onCommitRenameBuild(entry.name, renameInput.value);
                    },
                  },
                  renameInput,
                  el(
                    'button',
                    { type: 'submit', className: 'btn btn-primary btn-sm' },
                    s.modalRenameSave,
                  ),
                  el(
                    'button',
                    {
                      type: 'button',
                      className: 'btn btn-ghost btn-sm',
                      onClick: () => callbacks.onStartRenameBuild(null),
                    },
                    s.modalCancel,
                  ),
                );
              }

              return el(
                'li',
                { className: 'saved-item' },
                el(
                  'div',
                  { className: 'saved-item-top' },
                  el(
                    'div',
                    { className: 'saved-item-meta' },
                    el('span', { className: 'saved-item-name' }, entry.name),
                    el(
                      'span',
                      { className: 'saved-item-sub mono' },
                      s.modalSavedMeta(
                        entryStats.filledCategories,
                        CATEGORIES.length,
                        entryStats.totalItems,
                        formatDate(entry.updatedAt, callbacks.lang),
                      ),
                    ),
                  ),
                  el(
                    'div',
                    { className: 'saved-item-actions' },
                    el(
                      'button',
                      {
                        type: 'button',
                        className: 'btn btn-accent-outline btn-sm',
                        onClick: () => callbacks.onLoadSavedBuild(entry),
                      },
                      s.modalLoadBtn,
                    ),
                    el(
                      'button',
                      {
                        type: 'button',
                        className: 'btn btn-sm',
                        onClick: () => callbacks.onStartRenameBuild(isRenaming ? null : entry.name),
                      },
                      createIcon('edit', 13),
                      s.modalRenameBtn,
                    ),
                    el(
                      'button',
                      {
                        type: 'button',
                        className: 'btn btn-sm',
                        onClick: () => callbacks.onDuplicateSavedBuild(entry),
                      },
                      createIcon('copy', 13),
                      s.modalDuplicateBtn,
                    ),
                    el(
                      'button',
                      {
                        type: 'button',
                        className: 'btn btn-danger btn-sm',
                        'aria-label': `${s.modalDeleteBtn} ${entry.name}`,
                        onClick: () => callbacks.onDeleteSavedBuild(entry.name),
                      },
                      createIcon('trash', 13),
                      s.modalDeleteBtn,
                    ),
                  ),
                ),
                renameForm,
              );
            }),
          );

    const savedSection = el('div', {}, savedToolbar, importPanel, savedListEl);

    bodyContent = [saveForm, savedSection];
    footerContent = [
      el('button', { type: 'button', className: 'btn', onClick: callbacks.onClose }, s.modalClose),
    ];
  } else if (modalState.type === 'reset') {
    titleText = s.modalResetTitle;
    const confirmBtn = el(
      'button',
      {
        type: 'button',
        className: 'btn btn-danger',
        onClick: callbacks.onConfirmReset,
      },
      createIcon('reset', 15),
      s.modalResetConfirm,
    );
    const cancelBtn = el(
      'button',
      { type: 'button', className: 'btn', onClick: callbacks.onClose },
      s.modalCancel,
    );
    initialFocusEl = cancelBtn;

    bodyContent = [
      el(
        'div',
        { className: 'issue-item issue-item--warning', role: 'alert' },
        createIcon('warning', 18),
        el(
          'div',
          {},
          el('span', { className: 'issue-type-tag' }, s.statusWarning),
          document.createTextNode(s.modalResetWarn),
        ),
      ),
    ];
    footerContent = [cancelBtn, confirmBtn];
  } else if (modalState.type === 'confirm-overwrite') {
    titleText = s.modalOverwriteTitle;
    const pickedCount =
      typeof modalState.totalItems === 'number'
        ? modalState.totalItems
        : countBuildSelection(callbacks.build).totalItems;

    const keepBtn = el(
      'button',
      {
        id: 'btn-overwrite-keep',
        type: 'button',
        className: 'btn',
        onClick: callbacks.onClose,
      },
      s.modalOverwriteKeep,
    );
    const saveFirstBtn = el(
      'button',
      {
        id: 'btn-overwrite-save-first',
        type: 'button',
        className: 'btn btn-accent-outline',
        onClick: callbacks.onSaveBeforeOverwrite,
      },
      createIcon('save', 15),
      s.modalOverwriteSaveFirst,
    );
    const confirmBtn = el(
      'button',
      {
        id: 'btn-overwrite-confirm',
        type: 'button',
        className: 'btn btn-primary',
        onClick: callbacks.onConfirmOverwrite,
      },
      s.modalOverwriteConfirm,
    );
    initialFocusEl = keepBtn;

    bodyContent = [
      el(
        'div',
        { id: 'modal-overwrite-desc', className: 'issue-item issue-item--warning', role: 'alert' },
        createIcon('warning', 18),
        el(
          'div',
          {},
          el('span', { className: 'issue-type-tag' }, s.statusWarning),
          document.createTextNode(s.modalOverwriteDesc(pickedCount, modalState.targetLabel || '')),
        ),
      ),
    ];
    footerContent = [keepBtn, saveFirstBtn, confirmBtn];
  } else if (modalState.type === 'copy-fallback') {
    titleText = s.modalCopyTitle;
    const urlInput = el('input', {
      type: 'text',
      id: 'copy-fallback-input',
      className: 'input-control copy-url-input',
      value: modalState.url || '',
      readOnly: true,
      onFocus: (e) => e.target.select(),
    });
    initialFocusEl = urlInput;

    bodyContent = [
      el('p', { className: 'metric-sub' }, s.modalCopyDesc),
      el(
        'div',
        { className: 'field-group' },
        el('label', { className: 'field-label', for: 'copy-fallback-input' }, s.modalCopyFieldLabel),
        urlInput,
      ),
    ];
    footerContent = [
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn-primary',
          onClick: () => callbacks.onRetryCopyUrl(modalState.url, urlInput),
        },
        createIcon('copy', 15),
        s.modalCopyRetry,
      ),
      el('button', { type: 'button', className: 'btn', onClick: callbacks.onClose }, s.modalClose),
    ];
  } else if (modalState.type === 'inspect' && modalState.component) {
    const comp = modalState.component;
    const category = modalState.category || comp.category || 'gpu';
    const prefs = callbacks.prefs || { lang: callbacks.lang || 'id', priceMode: 'idr' };
    const catInfo = s.categories[category] || { label: category, short: category, desc: '' };
    const partTitle = formatComponentTitle(comp);
    const chips = formatSpecsChips(comp, prefs.lang);
    const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);
    const marketLinks = getMarketplaceLinks(comp);

    titleText = partTitle;

    const specCells = chips.map((chip) => {
      const colonIdx = String(chip).indexOf(':');
      if (colonIdx > 0) {
        const label = String(chip).slice(0, colonIdx).trim();
        const val = String(chip).slice(colonIdx + 1).trim();
        return el(
          'div',
          { className: 'core-kpi-cell' },
          el('span', { className: 'core-kpi-label' }, label),
          el('span', { className: 'core-kpi-val' }, val),
        );
      }
      return el(
        'div',
        { className: 'core-kpi-cell' },
        el('span', { className: 'core-kpi-val' }, chip),
      );
    });

    const customPricePreview = el(
      'span',
      { id: 'inspect-custom-price-preview', className: 'advisor-budget-preview', 'aria-live': 'polite' },
      formatOptionalPrice(comp.price_idr, 'idr', prefs.lang) || '',
    );

    const customPriceInput = el('input', {
      id: 'inspect-custom-price-input',
      type: 'number',
      className: 'input-control',
      min: '1000',
      max: '500000000',
      step: '50000',
      value: typeof comp.price_idr === 'number' ? String(comp.price_idr) : '',
      placeholder: s.customPricePlaceholder,
      'aria-label': s.customPriceLabel,
      onInput: (e) => {
        const val = Number(e.target.value);
        customPricePreview.textContent =
          Number.isFinite(val) && val >= 1000
            ? formatOptionalPrice(Math.round(val), 'idr', prefs.lang) || ''
            : '';
      },
    });

    const customPriceForm =
      typeof callbacks.onSetCustomPrice === 'function'
        ? el(
            'form',
            {
              className: 'inspect-custom-price-box',
              novalidate: true,
              onSubmit: (e) => {
                e.preventDefault();
                callbacks.onSetCustomPrice(comp.id, customPriceInput.value);
              },
            },
            el(
              'div',
              { className: 'inspect-custom-price-head' },
              el('label', { className: 'field-label', for: 'inspect-custom-price-input' }, s.customPriceLabel),
              customPricePreview,
            ),
            el(
              'div',
              { className: 'inspect-custom-price-row' },
              customPriceInput,
              el(
                'button',
                { id: 'btn-inspect-save-price', type: 'submit', className: 'btn btn-accent-outline btn-sm' },
                s.customPriceSaveBtn,
              ),
              comp.price_is_custom && typeof callbacks.onResetCustomPrice === 'function'
                ? el(
                    'button',
                    {
                      id: 'btn-inspect-reset-price',
                      type: 'button',
                      className: 'btn btn-ghost btn-sm',
                      onClick: () => callbacks.onResetCustomPrice(comp.id),
                    },
                    s.customPriceResetBtn,
                  )
                : null,
            ),
            el('p', { className: 'metric-sub' }, s.customPriceHint),
          )
        : null;

    bodyContent = [
      createPartVisual(comp, { size: 'xl', category, eager: true }),
      el(
        'div',
        { className: 'slot-price-action-row' },
        el(
          'div',
          { className: 'build-hero-meta' },
          el('span', { className: 'hero-slots-pill mono' }, catInfo.short || category.toUpperCase()),
          comp.market_tier === 'legacy'
            ? el('span', { className: 'status-tag mono' }, s.badgeLegacy)
            : null,
          comp.price_is_custom
            ? el('span', { className: 'status-tag status-tag--accent' }, s.badgeCustomPrice)
            : null,
          comp.data_status === 'verified'
            ? el('span', { className: 'verified-badge', title: s.badgeVerifiedTitle }, createIcon('checkPlain', 11), s.badgeVerified)
            : null,
        ),
        priceText ? el('span', { className: 'slot-price-strong' }, priceText) : null,
      ),
      specCells.length > 0 ? el('div', { className: 'inspect-spec-grid' }, ...specCells) : null,
      customPriceForm,
      el('p', { className: 'inspect-compat-note' }, catInfo.desc || s.inspectCompatOk),
      marketLinks.length > 0
        ? el(
            'div',
            { className: 'shop-links-bar' },
            marketLinks.map((m) =>
              el(
                'a',
                {
                  href: m.url,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  className: `shop-link-btn shop-link-btn--${m.key}`,
                  'aria-label': s.marketCheckAria(m.label, partTitle),
                },
                m.label,
                createIcon('externalLink', 12),
              ),
            ),
          )
        : null,
    ].filter(Boolean);

    const closeBtn = el(
      'button',
      { type: 'button', className: 'btn', onClick: callbacks.onClose },
      s.modalClose,
    );
    const replaceBtn =
      category !== 'monitor' && typeof callbacks.onReplaceFromInspect === 'function'
        ? el(
            'button',
            {
              id: 'btn-inspect-replace',
              type: 'button',
              className: 'btn btn-accent-outline',
              onClick: () => callbacks.onReplaceFromInspect(category),
            },
            s.inspectReplaceBtn,
          )
        : null;
    initialFocusEl = replaceBtn || closeBtn;
    footerContent = replaceBtn ? [closeBtn, replaceBtn] : [closeBtn];
  }

  const closeIconBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-ghost btn-icon btn-sm',
      'aria-label': s.modalClose,
      onClick: callbacks.onClose,
    },
    createIcon('close', 16),
  );

  const dialog = el(
    'div',
    {
      className: 'modal-dialog',
      role: modalState.type === 'confirm-overwrite' ? 'alertdialog' : 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'modal-dialog-title',
      'aria-describedby': modalState.type === 'confirm-overwrite' ? 'modal-overwrite-desc' : null,
    },
    el(
      'div',
      { className: 'modal-header' },
      el('h2', { id: 'modal-dialog-title', className: 'modal-title' }, titleText),
      closeIconBtn,
    ),
    el('div', { className: 'modal-body' }, ...bodyContent),
    el('div', { className: 'modal-footer' }, ...footerContent),
  );

  const backdrop = el(
    'div',
    {
      className: 'modal-backdrop',
      onClick: (e) => {
        if (e.target === backdrop) callbacks.onClose();
      },
    },
    dialog,
  );

  root.appendChild(backdrop);

  activeKeydownHandler = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      callbacks.onClose();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = getFocusableElements(dialog);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  document.addEventListener('keydown', activeKeydownHandler);

  window.requestAnimationFrame(() => {
    const target = initialFocusEl || closeIconBtn;
    if (target && typeof target.focus === 'function') {
      target.focus({ preventScroll: true });
      if (
        target instanceof HTMLInputElement &&
        (target.readOnly ||
          target.id === 'rename-build-input' ||
          (target.id === 'save-build-name' && target.value))
      ) {
        target.select();
      }
    }
  });
}
