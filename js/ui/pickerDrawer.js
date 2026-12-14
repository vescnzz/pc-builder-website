/**
 * Slide-Over Catalog Drawer di #drawer-root (v2.0).
 *
 * Pembaruan v2.0:
 * - Latar belakang buram (backdrop-filter: blur(8px)).
 * - Mendukung filter soket baru LGA1151 & LGA1851 di CPU & Motherboard.
 * - Menampilkan deskripsi edukatif pemula saat `prefs.showComponentDescriptions === true`.
 * - Mematuhi `prefs.showIgpuWarning` untuk menyembunyikan peringatan iGPU di lapisan tampilan.
 * - Tombol toko online besar & kontras tinggi (Tokopedia, Shopee, Blibli) di setiap baris katalog.
 */

import { MAX_STORAGE_ITEMS } from '../logic/constants.js';
import { filterCompatibleOptions } from '../logic/compatibility.js';
import { VALUE_CATEGORIES, evaluateCategoryValue } from '../logic/value.js';
import { el, clearEl, createIcon } from './dom.js';
import { createPartVisual } from './partArt.js';
import { getStrings } from './i18n.js';
import {
  formatComponentTitle,
  formatSpecsChips,
  formatOptionalPrice,
  getMarketplaceLinks,
  getCategoryQuickChips,
  matchesQuickChip,
  buildSearchableText,
} from './format.js';

let activeKeydownHandler = null;
let lastTriggerId = null;

function detachDrawerListeners() {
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

function applyDrawerFilters(evaluatedOptions, filters, priceMode, valueMap = null) {
  const query = (filters.query || '').trim().toLowerCase();
  const brand = filters.brand || 'all';
  const quickChip = filters.quickChip || 'all';
  const onlyCompatible = Boolean(filters.onlyCompatible);
  let sort = filters.sort || 'compatible-first';
  if (priceMode === 'off' && (sort === 'price-asc' || sort === 'price-desc' || sort === 'best-value')) {
    sort = 'compatible-first';
  }
  if (!valueMap && sort === 'best-value') {
    sort = 'compatible-first';
  }

  const filtered = evaluatedOptions.filter((opt) => {
    if (onlyCompatible && !opt.compatible) return false;
    if (brand !== 'all' && opt.component.brand !== brand) return false;
    if (!matchesQuickChip(opt.component, quickChip)) return false;
    if (query && !buildSearchableText(opt.component).includes(query)) return false;
    return true;
  });

  filtered.sort((a, b) => {
    const titleA = formatComponentTitle(a.component);
    const titleB = formatComponentTitle(b.component);
    const priceA = typeof a.component.price_idr === 'number' ? a.component.price_idr : Number.MAX_SAFE_INTEGER;
    const priceB = typeof b.component.price_idr === 'number' ? b.component.price_idr : Number.MAX_SAFE_INTEGER;

    switch (sort) {
      case 'best-value': {
        const valA = valueMap ? valueMap.get(a.component.id) : null;
        const valB = valueMap ? valueMap.get(b.component.id) : null;
        const rawA = valA ? valA.rawValue : -1;
        const rawB = valB ? valB.rawValue : -1;
        if (rawB !== rawA) return rawB - rawA;
        if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
        const perfA = valA ? valA.perfScore : -1;
        const perfB = valB ? valB.perfScore : -1;
        if (perfB !== perfA) return perfB - perfA;
        return priceA !== priceB ? priceA - priceB : titleA.localeCompare(titleB, 'id-ID');
      }
      case 'price-asc':
        return priceA !== priceB ? priceA - priceB : titleA.localeCompare(titleB, 'id-ID');
      case 'price-desc':
        return priceB !== priceA ? priceB - priceA : titleA.localeCompare(titleB, 'id-ID');
      case 'name-asc':
        return titleA.localeCompare(titleB, 'id-ID');
      case 'name-desc':
        return titleB.localeCompare(titleA, 'id-ID');
      case 'compatible-first':
      default:
        if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
        return titleA.localeCompare(titleB, 'id-ID');
    }
  });

  return filtered;
}

function renderCatalogRows(listMount, countEl, props) {
  clearEl(listMount);

  const {
    category,
    build,
    evaluatedOptions,
    valueMap,
    filters,
    prefs,
    storageReplaceIndex,
    onSelectComponent,
    onRemoveComponent,
    onAddStorage,
  } = props;

  const s = getStrings(prefs.lang);
  const showValue = prefs.priceMode !== 'off' && Boolean(valueMap);
  const filtered = applyDrawerFilters(evaluatedOptions, filters, prefs.priceMode, showValue ? valueMap : null);

  if (countEl) {
    countEl.textContent = s.drawerShowing(filtered.length, evaluatedOptions.length);
  }

  if (evaluatedOptions.length === 0) {
    listMount.appendChild(el('div', { className: 'empty-state' }, s.drawerEmptyCatalog));
    return;
  }

  if (filtered.length === 0) {
    listMount.appendChild(el('div', { className: 'empty-state' }, s.drawerEmptyFilter));
    return;
  }

  const isStorage = category === 'storage';
  const storageIds = Array.isArray(build.storage) ? build.storage : [];
  const isReplacing = isStorage && storageReplaceIndex !== null;
  const storageAtMax = isStorage && storageIds.length >= MAX_STORAGE_ITEMS && !isReplacing;
  const strictLock = prefs.compatLock === 'strict';

  const ul = el(
    'ul',
    { className: 'catalog-list' },
    filtered.map((opt) => {
      const { component, compatible, reasons } = opt;
      // Filter tampilan peringatan iGPU bila user mematikan showIgpuWarning di Pengaturan
      const rawWarnings = Array.isArray(opt.warnings) ? opt.warnings : [];
      const warnings = prefs.showIgpuWarning
        ? rawWarnings
        : rawWarnings.filter((w) => !/igpu|grafis bawaan/i.test(String(w)));

      const isSelected = isStorage
        ? isReplacing
          ? storageIds[storageReplaceIndex] === component.id
          : false
        : build[category] === component.id;

      const storageUsageCount = isStorage
        ? storageIds.filter((id) => id === component.id).length
        : 0;

      let statusTag;
      if (isSelected) {
        statusTag = el('span', { className: 'status-tag status-tag--accent' }, createIcon('check', 12), s.statusSelected);
      } else if (!compatible) {
        statusTag = el('span', { className: 'status-tag status-tag--error' }, createIcon('error', 12), s.statusIncompatible);
      } else if (warnings.length > 0) {
        statusTag = el('span', { className: 'status-tag status-tag--warning' }, createIcon('warning', 12), s.statusWarning);
      } else {
        statusTag = el(
          'span',
          { className: 'status-tag status-tag--ok' },
          createIcon('check', 12),
          storageUsageCount > 0 ? s.statusUsedCount(storageUsageCount) : s.statusCompatible,
        );
      }

      const notes = [];
      if (!compatible && Array.isArray(reasons)) {
        for (const r of reasons) {
          notes.push(
            el(
              'li',
              { className: 'catalog-note catalog-note--error' },
              createIcon('error', 13),
              el('span', {}, el('strong', {}, `${s.statusError}: `), r),
            ),
          );
        }
      }
      for (const w of warnings) {
        notes.push(
          el(
            'li',
            { className: 'catalog-note catalog-note--warning' },
            createIcon('warning', 13),
            el('span', {}, el('strong', {}, `${s.statusWarning}: `), w),
          ),
        );
      }

      let actionBtn;
      if (isStorage) {
        if (storageAtMax) {
          actionBtn = el(
            'button',
            { type: 'button', className: 'btn btn-sm', disabled: true, 'aria-disabled': 'true' },
            s.drawerSlotFullBtn(MAX_STORAGE_ITEMS),
          );
        } else if (!compatible && strictLock) {
          actionBtn = el(
            'button',
            { type: 'button', className: 'btn btn-sm', disabled: true, 'aria-disabled': 'true' },
            createIcon('error', 13),
            s.drawerDisabledBtn,
          );
        } else {
          const btnText = isReplacing
            ? compatible
              ? s.drawerReplaceSlotBtn(storageReplaceIndex)
              : s.drawerReplaceForcedBtn(storageReplaceIndex)
            : compatible
              ? storageUsageCount > 0
                ? s.drawerAddAgainBtn(storageUsageCount)
                : s.drawerAddBtn
              : s.drawerAddForcedBtn;

          actionBtn = el(
            'button',
            {
              type: 'button',
              className: compatible ? 'btn btn-primary btn-sm' : 'btn btn-warning-outline btn-sm',
              onClick: () => onAddStorage(component.id),
            },
            createIcon(compatible ? 'plus' : 'warning', 13),
            btnText,
          );
        }
      } else if (isSelected) {
        actionBtn = el(
          'button',
          {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            onClick: () => onRemoveComponent(category),
          },
          createIcon('trash', 13),
          s.slotRemove,
        );
      } else if (!compatible && strictLock) {
        actionBtn = el(
          'button',
          { type: 'button', className: 'btn btn-sm', disabled: true, 'aria-disabled': 'true' },
          createIcon('error', 13),
          s.drawerDisabledBtn,
        );
      } else {
        actionBtn = el(
          'button',
          {
            type: 'button',
            className: compatible ? 'btn btn-primary btn-sm' : 'btn btn-warning-outline btn-sm',
            onClick: () => onSelectComponent(category, component.id),
          },
          createIcon(compatible ? 'checkPlain' : 'warning', 13),
          compatible ? s.drawerPickBtn : s.drawerPickForcedBtn,
        );
      }

      const chips = formatSpecsChips(component, prefs.lang);
      const priceText = formatOptionalPrice(component.price_idr, prefs.priceMode, prefs.lang);
      const partTitle = formatComponentTitle(component);
      const marketLinks = getMarketplaceLinks(component);
      const valueInfo = showValue && valueMap ? valueMap.get(component.id) : null;

      const rowClass = [
        'catalog-row',
        isSelected ? 'catalog-row--selected' : '',
        !compatible && !isSelected ? 'catalog-row--incompatible' : '',
      ]
        .filter(Boolean)
        .join(' ');

      return el(
        'li',
        { className: rowClass, dataset: { partId: component.id } },
        el(
          'div',
          { className: 'catalog-row-main' },
          el(
            'div',
            { className: 'catalog-row-identity' },
            createPartVisual(component, { size: 'md', category, className: 'catalog-part-visual' }),
            el(
              'div',
              { className: 'catalog-row-summary' },
              el(
                'div',
                { className: 'catalog-row-head' },
                el('span', { className: 'catalog-brand' }, component.brand),
                el('h3', { className: 'catalog-name' }, component.name),
                component.data_status === 'verified'
                  ? el(
                      'span',
                      {
                        className: 'verified-badge',
                        title: s.badgeVerifiedTitle,
                      },
                      createIcon('checkPlain', 11),
                      s.badgeVerified,
                    )
                  : null,
                valueInfo?.isBestValue
                  ? el(
                      'span',
                      {
                        className: 'value-badge',
                        'aria-label': s.badgeBestValueAria(valueInfo.valueScore),
                        title: s.badgeBestValueAria(valueInfo.valueScore),
                      },
                      createIcon('trendingUp', 12),
                      s.badgeBestValue,
                    )
                  : null,
              ),
              el(
                'ul',
                { className: 'spec-chips' },
                chips.map((c) => el('li', { className: 'spec-chip' }, c)),
              ),
              priceText ? el('div', { className: 'slot-price-line' }, priceText) : null,
            ),
          ),
          el(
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
                createIcon('store', 14),
                m.label,
                createIcon('externalLink', 12),
              ),
            ),
          ),
          notes.length > 0 ? el('ul', { className: 'catalog-notes' }, ...notes) : null,
        ),
        el('div', { className: 'catalog-row-aside' }, statusTag, actionBtn),
      );
    }),
  );

  listMount.appendChild(ul);
}

export function renderPickerDrawer(root, drawerState, props) {
  if (!root) return;
  detachDrawerListeners();

  const wasOpen = root.childNodes.length > 0;

  if (!drawerState) {
    clearEl(root);
    if (wasOpen && lastTriggerId) {
      const target = document.getElementById(lastTriggerId) || document.getElementById('app-main');
      lastTriggerId = null;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
    return;
  }

  if (drawerState.triggerId) {
    lastTriggerId = drawerState.triggerId;
  }

  clearEl(root);

  const {
    build,
    db,
    componentsById,
    filters,
    prefs,
    onClose,
    onFilterChange,
    onCompatLockChange,
    onCancelReplaceStorage,
    onSelectComponent,
    onRemoveComponent,
    onAddStorage,
  } = props;

  const { category, storageReplaceIndex } = drawerState;
  const s = getStrings(prefs.lang);
  const catInfo = s.categories[category] || { label: category, short: category, desc: '' };

  const filterOpts =
    category === 'storage' && storageReplaceIndex !== null
      ? { replaceIndex: storageReplaceIndex, lang: prefs.lang }
      : { lang: prefs.lang };
  const evaluatedOptions = filterCompatibleOptions(category, build, db, filterOpts);
  const supportsValue = prefs.priceMode !== 'off' && VALUE_CATEGORIES.includes(category);
  const valueMap = supportsValue ? evaluateCategoryValue(category, db) : null;

  const brands = Array.from(
    new Set(evaluatedOptions.map((o) => o.component.brand).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, 'id-ID'));

  const quickChips = getCategoryQuickChips(category, prefs.lang);

  const countEl = el('p', {
    id: 'drawer-count-label',
    className: 'drawer-subtitle mono',
    'aria-live': 'polite',
  });
  const listMount = el('div', { id: 'drawer-catalog-mount' });

  const refreshListOnly = (nextFilters, nextPrefs = prefs) => {
    renderCatalogRows(listMount, countEl, {
      category,
      build,
      evaluatedOptions,
      valueMap,
      filters: nextFilters,
      prefs: nextPrefs,
      storageReplaceIndex,
      onSelectComponent,
      onRemoveComponent,
      onAddStorage,
    });
  };

  const searchInput = el('input', {
    id: 'drawer-search-input',
    type: 'search',
    className: 'input-control',
    placeholder: s.drawerSearchPlaceholder(catInfo.short),
    value: filters.query || '',
    onInput: (e) => {
      const next = onFilterChange({ query: e.target.value });
      refreshListOnly(next);
    },
  });

  const brandSelect = el(
    'select',
    {
      id: 'drawer-brand-select',
      className: 'select-control',
      onChange: (e) => {
        const next = onFilterChange({ brand: e.target.value });
        refreshListOnly(next);
      },
    },
    el('option', { value: 'all', selected: filters.brand === 'all' }, s.drawerAllBrands),
    ...brands.map((b) => el('option', { value: b, selected: filters.brand === b }, b)),
  );

  const sortOptions = [
    el('option', { value: 'compatible-first', selected: filters.sort === 'compatible-first' }, s.drawerSortCompat),
  ];
  if (supportsValue) {
    sortOptions.push(
      el('option', { value: 'best-value', selected: filters.sort === 'best-value' }, s.drawerSortBestValue),
    );
  }
  if (prefs.priceMode !== 'off') {
    sortOptions.push(
      el('option', { value: 'price-asc', selected: filters.sort === 'price-asc' }, s.drawerSortPriceAsc),
      el('option', { value: 'price-desc', selected: filters.sort === 'price-desc' }, s.drawerSortPriceDesc),
    );
  }
  sortOptions.push(
    el('option', { value: 'name-asc', selected: filters.sort === 'name-asc' }, s.drawerSortAsc),
    el('option', { value: 'name-desc', selected: filters.sort === 'name-desc' }, s.drawerSortDesc),
  );

  const sortSelect = el(
    'select',
    {
      id: 'drawer-sort-select',
      className: 'select-control',
      onChange: (e) => {
        const next = onFilterChange({ sort: e.target.value });
        refreshListOnly(next);
      },
    },
    ...sortOptions,
  );

  const chipButtons = quickChips.map((chip) =>
    el(
      'button',
      {
        type: 'button',
        className: 'filter-chip-btn',
        dataset: { chipKey: chip.key },
        'aria-pressed': String((filters.quickChip || 'all') === chip.key),
        onClick: (e) => {
          const next = onFilterChange({ quickChip: chip.key });
          for (const btn of chipButtons) {
            btn.setAttribute('aria-pressed', String(btn.dataset.chipKey === chip.key));
          }
          refreshListOnly(next);
          e.currentTarget.focus();
        },
      },
      chip.label,
    ),
  );

  const onlyCompatCheckbox = el('input', {
    id: 'drawer-only-compatible',
    type: 'checkbox',
    checked: Boolean(filters.onlyCompatible),
    onChange: (e) => {
      const next = onFilterChange({ onlyCompatible: e.target.checked });
      refreshListOnly(next);
    },
  });

  const strictModeBtn = el(
    'button',
    {
      id: 'drawer-mode-strict',
      type: 'button',
      className: 'segmented-btn',
      'aria-pressed': String(prefs.compatLock === 'strict'),
      onClick: () => {
        if (prefs.compatLock !== 'strict') onCompatLockChange('strict');
      },
    },
    createIcon('lock', 13),
    s.drawerStrictMode,
  );

  const freeModeBtn = el(
    'button',
    {
      id: 'drawer-mode-free',
      type: 'button',
      className: 'segmented-btn',
      'aria-pressed': String(prefs.compatLock === 'free'),
      onClick: () => {
        if (prefs.compatLock !== 'free') onCompatLockChange('free');
      },
    },
    createIcon('unlock', 13),
    s.drawerFreeMode,
  );

  const closeBtn = el(
    'button',
    {
      id: 'drawer-close-btn',
      type: 'button',
      className: 'btn btn-ghost btn-icon btn-sm',
      'aria-label': s.drawerClose,
      onClick: onClose,
    },
    createIcon('close', 18),
  );

  let replaceBanner = null;
  if (
    category === 'storage' &&
    storageReplaceIndex !== null &&
    Array.isArray(build.storage) &&
    build.storage[storageReplaceIndex]
  ) {
    const oldComp = componentsById.get(build.storage[storageReplaceIndex]);
    const oldName = oldComp ? formatComponentTitle(oldComp) : build.storage[storageReplaceIndex];
    replaceBanner = el(
      'div',
      { className: 'drawer-replace-banner', role: 'status' },
      el('span', {}, s.drawerReplaceBanner(storageReplaceIndex, oldName)),
      el(
        'button',
        { type: 'button', className: 'btn btn-ghost btn-sm', onClick: onCancelReplaceStorage },
        s.drawerCancelReplace,
      ),
    );
  }

  refreshListOnly(filters);

  const drawerEduBox =
    prefs.showComponentDescriptions && catInfo.desc
      ? el(
          'div',
          { className: 'component-edu-box' },
          catInfo.eduTitle ? el('span', { className: 'component-edu-title' }, catInfo.eduTitle) : null,
          document.createTextNode(catInfo.desc),
        )
      : null;

  const drawerPanel = el(
    'div',
    {
      className: 'drawer-panel',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'drawer-title',
    },
    el(
      'div',
      { className: 'drawer-header' },
      el(
        'div',
        { className: 'drawer-title-wrap' },
        el('h2', { id: 'drawer-title', className: 'drawer-title' }, catInfo.label),
        countEl,
      ),
      closeBtn,
    ),
    el(
      'div',
      { className: 'drawer-toolbar' },
      drawerEduBox,
      el(
        'div',
        { className: 'drawer-search-grid' },
        el(
          'div',
          { className: 'field-group' },
          el('label', { className: 'field-label', for: 'drawer-search-input' }, s.drawerSearchLabel),
          searchInput,
        ),
        el(
          'div',
          { className: 'field-group' },
          el('label', { className: 'field-label', for: 'drawer-brand-select' }, s.drawerBrandLabel),
          brandSelect,
        ),
        el(
          'div',
          { className: 'field-group' },
          el('label', { className: 'field-label', for: 'drawer-sort-select' }, s.drawerSortLabel),
          sortSelect,
        ),
      ),
      quickChips.length > 1
        ? el('div', { className: 'chip-filter-bar', role: 'group', 'aria-label': catInfo.short }, ...chipButtons)
        : null,
      el(
        'div',
        { className: 'drawer-toggles-row' },
        el('label', { className: 'checkbox-row', for: 'drawer-only-compatible' }, onlyCompatCheckbox, s.drawerOnlyCompat),
        el(
          'div',
          { className: 'segmented-control', role: 'group', 'aria-label': s.drawerCompatLockLabel },
          strictModeBtn,
          freeModeBtn,
        ),
      ),
      el(
        'p',
        { className: 'drawer-subtitle' },
        prefs.compatLock === 'strict' ? s.drawerStrictHint : s.drawerFreeHint,
      ),
      db?.last_updated
        ? el(
            'p',
            { className: 'catalog-freshness-note mono' },
            s.catalogUpdatedNote(
              db.last_updated,
              evaluatedOptions.filter((o) => o.component.data_status === 'verified').length,
            ),
          )
        : null,
    ),
    el('div', { className: 'drawer-body' }, replaceBanner, listMount),
  );

  const backdrop = el(
    'div',
    {
      className: 'drawer-backdrop',
      onClick: (e) => {
        if (e.target === backdrop) onClose();
      },
    },
    drawerPanel,
  );

  root.appendChild(backdrop);

  activeKeydownHandler = (e) => {
    if (document.querySelector('#modal-root .modal-dialog, #model3d-root .overlay-tab-sheet, #settings-root .overlay-tab-sheet, #showcase-root .overlay-tab-sheet')) {
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = getFocusableElements(drawerPanel);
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
    searchInput.focus({ preventScroll: true });
  });
}
