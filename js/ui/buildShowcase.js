/**
 * Tab Build Tersimpan & Daftar Belanja Toko Online (#showcase-root).
 * Latar belakang buram (backdrop-filter: blur(8px)), aksesibel keyboard (Escape + focus trap).
 *
 * Pembaruan v2.1:
 * - Fokus pada switcher rakitan tersimpan, daftar lengkap 8 kategori + tombol besar Tokopedia,
 *   Shopee, dan Blibli, salin daftar belanja WA/Teks, salin link #build=...,
 *   plus tombol cepat "Buka Model 3D" yang memanggil overlay #model3d-root untuk rakitan terpilih.
 */

import { CATEGORIES, SETUP_CATEGORIES } from '../logic/constants.js';
import { checkCompatibility } from '../logic/compatibility.js';
import { estimatePower } from '../logic/power.js';
import { el, clearEl, createIcon } from './dom.js';
import { createPartVisual } from './partArt.js';
import { getStrings } from './i18n.js';
import {
  formatComponentTitle,
  formatSummarySpecLine,
  formatOptionalPrice,
  calculateBuildPriceStats,
  getMarketplaceLinks,
} from './format.js';
import { countBuildSelection } from './summaryPanel.js';

let activeKeydownHandler = null;
let lastTriggerId = null;

function detachListeners() {
  if (activeKeydownHandler) {
    document.removeEventListener('keydown', activeKeydownHandler);
    activeKeydownHandler = null;
  }
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

/**
 * Membangun teks daftar belanja ramah WhatsApp/Chat beserta link pencarian Tokopedia.
 */
export function buildShoppingListText({ name, build, componentsById, power, priceStats, lang }) {
  const s = getStrings(lang);
  const lines = [];
  lines.push(`=== ${name || s.showcaseActiveBuild} | aPart City ===`);

  for (const cat of SETUP_CATEGORIES) {
    const catLabel = s.categories[cat]?.short || cat;
    if (cat === 'storage') {
      const list = Array.isArray(build.storage) ? build.storage : [];
      list.forEach((id, idx) => {
        const comp = componentsById.get(id);
        if (!comp) return;
        const title = formatComponentTitle(comp);
        const price = formatOptionalPrice(comp.price_idr, 'idr', lang);
        const tokped = getMarketplaceLinks(comp)[0]?.url || '';
        lines.push(`- ${catLabel} #${idx + 1}: ${title}${price ? ` ~ ${price}` : ''}`);
        if (tokped) lines.push(`  Tokopedia: ${tokped}`);
      });
    } else if (build[cat]) {
      const comp = componentsById.get(build[cat]);
      if (!comp) continue;
      const title = formatComponentTitle(comp);
      const price = formatOptionalPrice(comp.price_idr, 'idr', lang);
      const tokped = getMarketplaceLinks(comp)[0]?.url || '';
      lines.push(`- ${catLabel}: ${title}${price ? ` ~ ${price}` : ''}`);
      if (tokped) lines.push(`  Tokopedia: ${tokped}`);
    }
  }

  if (priceStats.hasPrices) {
    lines.push('');
    lines.push(`${s.priceTotalLabel}: ${priceStats.formattedTotal}`);
    if (priceStats.formattedRange) lines.push(priceStats.formattedRange);
  }
  if (power.estimated_w > 0) {
    lines.push(`${s.summaryEstPower}: ~${power.estimated_w} W | ${s.summaryRecPsu}: >= ${power.recommended_psu_w} W`);
  }

  return lines.join('\n');
}

export function renderBuildShowcase(root, showcaseState, callbacks) {
  if (!root) return;
  detachListeners();

  const wasOpen = root.childNodes.length > 0;

  if (!showcaseState) {
    clearEl(root);
    if (wasOpen) {
      const target =
        document.getElementById(lastTriggerId || 'btn-open-showcase') ||
        document.getElementById('btn-open-save-modal') ||
        document.getElementById('app-main');
      lastTriggerId = null;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
    return;
  }

  if (showcaseState.triggerId) lastTriggerId = showcaseState.triggerId;
  clearEl(root);

  const {
    activeBuild,
    savedBuilds,
    db,
    componentsById,
    prefs,
    onClose,
    onSelectTarget,
    onLoadIntoWorkbench,
    onOpenSaveModal,
    onOpen3dViewer,
    onCopyShoppingList,
    onCopyBuildLink,
    onOpenUpgradeAdvisor,
    onOpenCompareBuilds,
  } = callbacks;

  const s = getStrings(prefs.lang);

  const selectedEntry =
    showcaseState.selectedName && showcaseState.selectedName !== '__active__'
      ? savedBuilds.find((b) => b.name === showcaseState.selectedName) || null
      : null;

  const viewBuild = selectedEntry ? selectedEntry.build : activeBuild;
  const viewName = selectedEntry ? selectedEntry.name : s.showcaseActiveBuild;

  const compatRaw = checkCompatibility(viewBuild, db, { lang: prefs.lang });
  const allIssues = Array.isArray(compatRaw?.issues) ? compatRaw.issues : [];
  const visibleIssues = prefs.showIgpuWarning
    ? allIssues
    : allIssues.filter((i) => i.id !== 'cpu-no-igpu-no-gpu');

  const power = estimatePower(viewBuild, db);
  const priceStats = calculateBuildPriceStats(viewBuild, componentsById, prefs.priceMode, prefs.lang);
  const { filledCategories, totalItems } = countBuildSelection(viewBuild);

  const closeBtn = el(
    'button',
    {
      id: 'showcase-close-btn',
      type: 'button',
      className: 'btn btn-ghost btn-icon btn-sm',
      'aria-label': s.modalClose,
      onClick: onClose,
    },
    createIcon('close', 18),
  );

  // Switcher rakitan aktif vs saved builds
  const switcherBar = el(
    'div',
    { className: 'showcase-switcher-bar' },
    el(
      'div',
      { className: 'showcase-switcher-tabs', role: 'tablist', 'aria-label': s.showcaseTabTitle },
      el(
        'button',
        {
          type: 'button',
          role: 'tab',
          className: !selectedEntry ? 'btn btn-primary btn-sm' : 'btn btn-sm',
          'aria-selected': String(!selectedEntry),
          onClick: () => onSelectTarget('__active__'),
        },
        s.showcaseActiveBuild,
      ),
      ...savedBuilds.map((entry) =>
        el(
          'button',
          {
            type: 'button',
            role: 'tab',
            className: selectedEntry && selectedEntry.name === entry.name ? 'btn btn-primary btn-sm' : 'btn btn-sm',
            'aria-selected': String(Boolean(selectedEntry && selectedEntry.name === entry.name)),
            onClick: () => onSelectTarget(entry.name),
          },
          entry.name,
        ),
      ),
    ),
    el(
      'div',
      { className: 'saved-toolbar-actions' },
      selectedEntry
        ? el(
            'button',
            {
              type: 'button',
              className: 'btn btn-accent-outline btn-sm',
              onClick: () => onLoadIntoWorkbench(selectedEntry),
            },
            s.modalLoadBtn,
          )
        : null,
      typeof onOpenUpgradeAdvisor === 'function'
        ? el(
            'button',
            {
              id: 'btn-showcase-upgrade',
              type: 'button',
              className: 'btn btn-accent-outline btn-sm',
              onClick: () => onOpenUpgradeAdvisor(viewBuild),
            },
            createIcon('trendingUp', 14),
            s.advisor.showcaseUpgradeBtn,
          )
        : null,
      typeof onOpenCompareBuilds === 'function'
        ? el(
            'button',
            {
              id: 'btn-showcase-compare',
              type: 'button',
              className: 'btn btn-sm',
              onClick: () => onOpenCompareBuilds(selectedEntry ? selectedEntry.name : '__active__'),
            },
            createIcon('compare', 14),
            s.advisor.showcaseCompareBtn,
          )
        : null,
      el(
        'button',
        {
          id: 'btn-showcase-manage',
          type: 'button',
          className: 'btn btn-sm',
          onClick: onOpenSaveModal,
        },
        createIcon('save', 14),
        s.showcaseSaveCurrentBtn,
      ),
    ),
  );

  // Daftar komponen & tombol toko online besar (termasuk Monitor bila terpilih)
  const partRows = [];
  for (const cat of SETUP_CATEGORIES) {
    const catInfo = s.categories[cat] || { label: cat, short: cat };
    const ids =
      cat === 'storage'
        ? Array.isArray(viewBuild.storage)
          ? viewBuild.storage
          : []
        : viewBuild[cat]
          ? [viewBuild[cat]]
          : [];

    ids.forEach((id, idx) => {
      const comp = componentsById.get(id);
      if (!comp) return;
      const title = formatComponentTitle(comp);
      const specLine = formatSummarySpecLine(comp, prefs.lang);
      const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);
      const links = getMarketplaceLinks(comp);

      partRows.push(
        el(
          'li',
          { className: 'showcase-part-item' },
          el(
            'div',
            { className: 'showcase-part-head-row' },
            createPartVisual(comp, { size: 'lg', category: cat }),
            el(
              'div',
              { className: 'showcase-part-details' },
              el(
                'div',
                { className: 'showcase-part-top' },
                el(
                  'div',
                  { className: 'slot-category-row' },
                  el('span', { className: 'status-tag mono' }, cat === 'storage' ? `${catInfo.short} #${idx + 1}` : catInfo.short),
                  el('span', { className: 'slot-part-title' }, title),
                ),
                priceText ? el('span', { className: 'slot-price-strong' }, priceText) : null,
              ),
              specLine ? el('div', { className: 'slot-spec-line' }, specLine) : null,
            ),
          ),
          el(
            'div',
            { className: 'shop-links-bar' },
            links.map((m) =>
              el(
                'a',
                {
                  href: m.url,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  className: `shop-link-btn shop-link-btn--${m.key}`,
                  'aria-label': s.marketCheckAria(m.label, title),
                },
                createIcon('store', 15),
                m.label,
                createIcon('externalLink', 12),
              ),
            ),
          ),
        ),
      );
    });
  }

  const errorCount = visibleIssues.filter((i) => i.severity === 'error').length;
  const warnCount = visibleIssues.filter((i) => i.severity === 'warning').length;
  const compatBadge =
    totalItems === 0
      ? el('span', { className: 'status-tag' }, createIcon('info', 13), s.statusEmpty)
      : errorCount > 0
        ? el('span', { className: 'status-tag status-tag--error' }, createIcon('error', 13), `${errorCount} ${s.statusError}`)
        : warnCount > 0
          ? el('span', { className: 'status-tag status-tag--warning' }, createIcon('warning', 13), `${warnCount} ${s.statusWarning}`)
          : el('span', { className: 'status-tag status-tag--ok' }, createIcon('check', 13), s.statusCompatible);

  const shoppingText = buildShoppingListText({
    name: viewName,
    build: viewBuild,
    componentsById,
    power,
    priceStats,
    lang: prefs.lang,
  });

  const partsColumn = el(
    'div',
    { className: 'showcase-parts-panel' },
    el(
      'div',
      { className: 'showcase-summary-strip' },
      el(
        'div',
        {},
        el('div', { className: 'telemetry-stat-label' }, s.priceTotalLabel),
        el(
          'div',
          { className: 'summary-price-total' },
          priceStats.visible && priceStats.hasPrices ? priceStats.formattedTotal : `${filledCategories}/${CATEGORIES.length} slot`,
        ),
        priceStats.formattedRange ? el('div', { className: 'summary-price-range' }, priceStats.formattedRange) : null,
        priceStats.visible ? el('div', { className: 'summary-price-disclaimer' }, s.priceRefDisclaimer) : null,
      ),
      el(
        'div',
        {},
        el('div', { className: 'slot-category-row' }, compatBadge),
        el(
          'div',
          { className: 'slot-spec-line', style: 'margin-top: 0.45rem;' },
          `${s.summaryEstPower}: ~${power.estimated_w} W`,
        ),
        el(
          'div',
          { className: 'slot-spec-line' },
          `${s.summaryRecPsu}: ${power.recommended_psu_w > 0 ? `>= ${power.recommended_psu_w} W` : '-'}`,
        ),
      ),
    ),
    el(
      'div',
      { className: 'showcase-actions-bar' },
      el(
        'button',
        {
          id: 'btn-showcase-open-3d',
          type: 'button',
          className: 'btn btn-accent-outline btn-sm',
          'aria-haspopup': 'dialog',
          onClick: () => onOpen3dViewer(viewBuild, viewName, 'btn-showcase-open-3d'),
        },
        createIcon('cube3d', 15),
        s.showcaseOpen3dBtn,
      ),
      el(
        'button',
        {
          id: 'btn-showcase-copy-list',
          type: 'button',
          className: 'btn btn-primary btn-sm',
          disabled: totalItems === 0,
          onClick: () => onCopyShoppingList(shoppingText),
        },
        createIcon('clipboardList', 15),
        s.showcaseCopyShopList,
      ),
      el(
        'button',
        {
          id: 'btn-showcase-copy-link',
          type: 'button',
          className: 'btn btn-sm',
          disabled: totalItems === 0,
          onClick: () => onCopyBuildLink(viewBuild),
        },
        createIcon('link', 14),
        s.summaryCopyLinkBtn,
      ),
    ),
    partRows.length > 0
      ? el('ul', { className: 'showcase-part-list' }, ...partRows)
      : el('div', { className: 'empty-state' }, s.showcaseEmptyNotice),
  );

  const sheet = el(
    'div',
    {
      className: 'overlay-tab-sheet overlay-tab-sheet--showcase',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'showcase-tab-title',
    },
    el(
      'div',
      { className: 'overlay-tab-header' },
      el(
        'div',
        { className: 'overlay-tab-title-wrap' },
        createIcon('save', 22),
        el(
          'div',
          {},
          el('h2', { id: 'showcase-tab-title', className: 'overlay-tab-title' }, `${s.showcaseTabTitle}: ${viewName}`),
          el('p', { className: 'overlay-tab-sub' }, s.showcaseTabSub),
        ),
      ),
      closeBtn,
    ),
    el('div', { className: 'overlay-tab-body' }, switcherBar, partsColumn),
  );

  const backdrop = el(
    'div',
    {
      className: 'overlay-tab-backdrop',
      onClick: (e) => {
        if (e.target === backdrop) onClose();
      },
    },
    sheet,
  );

  root.appendChild(backdrop);

  activeKeydownHandler = (e) => {
    if (document.querySelector('#modal-root .modal-dialog, #model3d-root .overlay-tab-sheet')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusableElements(sheet);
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
    closeBtn.focus({ preventScroll: true });
  });
}
