/**
 * Jendela Utama #2: Monitor Setup Tab (js/ui/monitorView.js).
 *
 * Fitur v3.3:
 * - Menyempurnakan setup PC dengan katalog monitor Gaming High-Hz, OLED / QD-OLED,
 *   dan 4K Creator / Work dengan harga marketplace online Indonesia.
 * - Hero setup aktif di bagian atas: pratinjau visual monitor terpilih (atau siluet tenang saat kosong),
 *   total harga setup (PC + Monitor), pencocokan cerdas dengan GPU / tujuan PC,
 *   serta tombol sinkron langsung ke FPS Calculator sesuai resolusi monitor.
 * - 100% DOM native (el()), zero innerHTML, zero raw hex, zero dashed lines, zero em-dashes.
 */

import { canCalculateFps } from '../logic/fps.js';
import { el, createIcon } from './dom.js';
import { createPartVisual } from './partArt.js';
import { getStrings } from './i18n.js';
import {
  formatComponentTitle,
  formatSpecsChips,
  formatSummarySpecLine,
  formatOptionalPrice,
  calculateBuildPriceStats,
  getMarketplaceLinks,
  buildSearchableText,
} from './format.js';

export const MONITOR_QUICK_FILTERS = Object.freeze([
  'all',
  'gaming',
  'oled',
  'creator',
  '1080p',
  '1440p',
  '4k',
]);

/**
 * Menentukan rekomendasi target layar berdasarkan GPU aktif & tujuan onboarding pengguna.
 * Murni informatif (tidak pernah memblokir pilihan pengguna).
 */
export function resolveRecommendedMonitorProfile(build, componentsById, purpose = 'gaming') {
  const safeBuild = build && typeof build === 'object' ? build : {};
  const gpu = safeBuild.gpu ? componentsById.get(safeBuild.gpu) : null;
  const vram = typeof gpu?.specs?.vram_gb === 'number' ? gpu.specs.vram_gb : 0;
  const tgp = typeof gpu?.specs?.tgp_w === 'number' ? gpu.specs.tgp_w : 0;
  const isWorkstation = Boolean(gpu?.specs?.workstation);

  if (purpose === 'editing' || isWorkstation) {
    return {
      targetRes: vram >= 12 || !gpu ? '4k' : '1440p',
      preferOledOrCreator: true,
      profileKey: 'creator',
    };
  }
  if (purpose === 'work' && !gpu) {
    return {
      targetRes: '4k',
      preferOledOrCreator: false,
      profileKey: 'work',
    };
  }
  if (vram >= 16 && tgp >= 250) {
    return {
      targetRes: '4k',
      preferOledOrCreator: true,
      profileKey: '4k-gaming',
    };
  }
  if (vram >= 10 || tgp >= 180) {
    return {
      targetRes: '1440p',
      preferOledOrCreator: false,
      profileKey: '1440p-gaming',
    };
  }
  return {
    targetRes: '1080p',
    preferOledOrCreator: false,
    profileKey: '1080p-gaming',
  };
}

function isOledPanel(comp) {
  return String(comp?.specs?.panel_type || '').toUpperCase().includes('OLED');
}

function matchesMonitorFilter(comp, filterKey) {
  if (!filterKey || filterKey === 'all') return true;
  const specs = comp?.specs || {};
  const res = String(specs.resolution || '').toLowerCase();
  const purpose = String(specs.purpose || '').toLowerCase();

  switch (filterKey) {
    case 'gaming':
      return purpose === 'gaming' && Number(specs.refresh_hz) >= 165;
    case 'oled':
      return isOledPanel(comp);
    case 'creator':
      return purpose === 'creator' || purpose === 'work' || isOledPanel(comp);
    case '1080p':
    case '1440p':
    case '4k':
      return res === filterKey;
    default:
      return true;
  }
}

function scoreMonitorRecommendation(comp, rec) {
  const specs = comp?.specs || {};
  let score = 0;
  if (specs.resolution === rec.targetRes) score += 4;
  if (rec.profileKey === 'creator' && (specs.purpose === 'creator' || isOledPanel(comp))) score += 4;
  if (rec.profileKey === 'work' && (specs.purpose === 'work' || specs.purpose === 'creator')) score += 4;
  if (rec.profileKey.endsWith('gaming') && specs.purpose === 'gaming') score += 3;
  if (rec.preferOledOrCreator && isOledPanel(comp)) score += 2;
  return score;
}

function createShopLinksRow(comp, s) {
  const links = getMarketplaceLinks(comp);
  if (links.length === 0) return null;
  const title = formatComponentTitle(comp);
  return el(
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
        m.label,
        createIcon('externalLink', 12),
      ),
    ),
  );
}

export function createMonitorView({
  build,
  db,
  componentsById,
  prefs,
  purpose = 'gaming',
  filters = {},
  onFilterChange,
  onSelectMonitor,
  onClearMonitor,
  onInspectComponent,
  onOpenFpsWithResolution,
  onBackToBuilder,
}) {
  const s = getStrings(prefs.lang);
  const ms = s.monitorView;
  const allMonitors = (Array.isArray(db?.components) ? db.components : []).filter(
    (c) => c && c.category === 'monitor',
  );

  const selectedMonitor =
    typeof build?.monitor === 'string' && build.monitor
      ? componentsById.get(build.monitor) || null
      : null;

  const rec = resolveRecommendedMonitorProfile(build, componentsById, purpose);

  // Hitung total harga setup penuh vs PC saja
  const fullSetupPrice = calculateBuildPriceStats(build, componentsById, prefs.priceMode, prefs.lang);
  const towerOnlyBuild = { ...(build || {}), monitor: null };
  const towerPrice = calculateBuildPriceStats(towerOnlyBuild, componentsById, prefs.priceMode, prefs.lang);
  const selectedMonPrice = selectedMonitor
    ? formatOptionalPrice(selectedMonitor.price_idr, prefs.priceMode, prefs.lang)
    : null;

  const fpsReady = canCalculateFps(build, db).ready;
  const syncRes = selectedMonitor?.specs?.resolution || rec.targetRes || '1080p';

  // Hero bagian atas: Monitor terpilih + Total Setup Price
  const selectedVisualBox = selectedMonitor
    ? el(
        'div',
        { className: 'monitor-selected-card' },
        el(
          'div',
          { className: 'monitor-selected-media' },
          createPartVisual(selectedMonitor, {
            size: 'xl',
            category: 'monitor',
            eager: true,
            onInspect: onInspectComponent,
            inspectLabel: s.inspectDetailBtn,
            inspectAriaLabel: `${s.inspectDetailBtn} ${formatComponentTitle(selectedMonitor)}`,
          }),
        ),
        el(
          'div',
          { className: 'monitor-selected-info' },
          el(
            'div',
            { className: 'slot-category-row' },
            el('span', { className: 'status-tag status-tag--ok' }, createIcon('check', 12), s.statusSelected),
            selectedMonitor.price_is_custom
              ? el('span', { className: 'status-tag status-tag--accent' }, s.badgeCustomPrice)
              : null,
            isOledPanel(selectedMonitor)
              ? el('span', { className: 'monitor-panel-pill monitor-panel-pill--oled mono' }, selectedMonitor.specs.panel_type)
              : el('span', { className: 'monitor-panel-pill mono' }, selectedMonitor.specs?.panel_type || 'Monitor'),
          ),
          el('h3', { className: 'core-part-title' }, formatComponentTitle(selectedMonitor)),
          el('p', { className: 'slot-spec-line' }, formatSummarySpecLine(selectedMonitor, prefs.lang)),
          selectedMonPrice ? el('div', { className: 'slot-price-strong' }, selectedMonPrice) : null,
          createShopLinksRow(selectedMonitor, s),
          el(
            'div',
            { className: 'monitor-selected-actions' },
            fpsReady && typeof onOpenFpsWithResolution === 'function'
              ? el(
                  'button',
                  {
                    id: 'btn-monitor-sync-fps',
                    type: 'button',
                    className: 'btn btn-primary btn-sm',
                    onClick: () => onOpenFpsWithResolution(syncRes),
                  },
                  createIcon('fpsMeter', 15),
                  ms.testFpsBtn(String(syncRes).toUpperCase()),
                )
              : el(
                  'button',
                  {
                    id: 'btn-monitor-back-builder',
                    type: 'button',
                    className: 'btn btn-primary btn-sm',
                    onClick: onBackToBuilder,
                  },
                  createIcon('wrench', 15),
                  ms.completePcBtn,
                ),
            typeof onInspectComponent === 'function'
              ? el(
                  'button',
                  {
                    id: 'btn-monitor-inspect-selected',
                    type: 'button',
                    className: 'btn btn-ghost btn-sm',
                    onClick: () =>
                      onInspectComponent(selectedMonitor, 'monitor', 'btn-monitor-inspect-selected'),
                  },
                  createIcon('eye', 14),
                  s.inspectDetailBtn,
                )
              : null,
            el(
              'button',
              {
                id: 'btn-monitor-clear',
                type: 'button',
                className: 'btn btn-ghost btn-sm',
                onClick: onClearMonitor,
              },
              createIcon('trash', 14),
              s.slotRemove,
            ),
          ),
        ),
      )
    : el(
        'div',
        { className: 'monitor-empty-hero' },
        el(
          'div',
          { className: 'monitor-empty-visual' },
          createPartVisual(null, { size: 'lg', empty: true, category: 'monitor' }),
        ),
        el(
          'div',
          { className: 'monitor-empty-copy' },
          el('h3', { className: 'monitor-empty-title' }, ms.emptyTitle),
          el('p', { className: 'monitor-empty-desc' }, ms.emptyDesc),
        ),
      );

  const setupReadout = el(
    'div',
    { className: 'monitor-setup-summary' },
    el('h2', { id: 'monitor-view-title', className: 'masthead-title' }, ms.title),
    fullSetupPrice.visible
      ? el(
          'div',
          { className: 'monitor-price-box' },
          el('span', { className: 'hero-price-label' }, ms.setupTotalLabel),
          el(
            'div',
            { className: 'hero-price-value tabular-nums' },
            fullSetupPrice.hasPrices ? fullSetupPrice.formattedTotal : '-',
          ),
          el(
            'div',
            { className: 'monitor-price-breakdown mono' },
            ms.priceBreakdown(
              towerPrice.hasPrices ? towerPrice.formattedTotal : '-',
              selectedMonPrice || ms.noMonitorPrice,
            ),
          ),
        )
      : null,
    el(
      'div',
      { className: 'monitor-rec-strip' },
      createIcon('monitor', 16),
      el('span', {}, ms.recHints[rec.profileKey] || ms.emptyDesc),
    ),
  );

  const heroSection = el(
    'section',
    {
      className: 'monitor-hero',
      'aria-labelledby': 'monitor-view-title',
      dataset: { revealKey: 'monitor-hero' },
    },
    selectedVisualBox,
    setupReadout,
  );

  // Filter & Pencarian Monitor (pembaruan daftar in-place agar fokus input ketik tetap mulus)
  let currentFilters = {
    quickChip: MONITOR_QUICK_FILTERS.includes(filters.quickChip) ? filters.quickChip : 'all',
    brand: filters.brand || 'all',
    sort: filters.sort || 'recommended',
    query: filters.query || '',
  };

  const brands = Array.from(new Set(allMonitors.map((m) => m.brand).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'id-ID'),
  );

  const countLabelEl = el('p', { className: 'drawer-subtitle mono', 'aria-live': 'polite' });
  const gridMount = el('div', { className: 'monitor-grid-mount' });

  const chipButtons = MONITOR_QUICK_FILTERS.map((key) =>
    el(
      'button',
      {
        id: `mon-chip-${key}`,
        type: 'button',
        className: 'filter-chip-btn',
        dataset: { chipKey: key },
        'aria-pressed': String(currentFilters.quickChip === key),
        onClick: () => {
          currentFilters = onFilterChange({ quickChip: key }) || { ...currentFilters, quickChip: key };
          for (const btn of chipButtons) {
            btn.setAttribute('aria-pressed', String(btn.dataset.chipKey === key));
          }
          renderMonitorCards();
        },
      },
      ms.chips[key] || key,
    ),
  );

  const filterChipsBar = el(
    'div',
    { className: 'chip-filter-bar', role: 'group', 'aria-label': ms.filterAria },
    chipButtons,
  );

  const searchControls = el(
    'div',
    { className: 'monitor-controls-grid' },
    el(
      'div',
      { className: 'field-group' },
      el('label', { className: 'field-label', for: 'monitor-search-input' }, s.drawerSearchLabel),
      el('input', {
        id: 'monitor-search-input',
        type: 'search',
        className: 'input-control',
        placeholder: ms.searchPlaceholder,
        value: currentFilters.query,
        onInput: (e) => {
          const val = e.target.value;
          currentFilters = onFilterChange({ query: val }) || { ...currentFilters, query: val };
          renderMonitorCards();
        },
      }),
    ),
    el(
      'div',
      { className: 'field-group' },
      el('label', { className: 'field-label', for: 'monitor-brand-select' }, s.drawerBrandLabel),
      el(
        'select',
        {
          id: 'monitor-brand-select',
          className: 'select-control',
          onChange: (e) => {
            const val = e.target.value;
            currentFilters = onFilterChange({ brand: val }) || { ...currentFilters, brand: val };
            renderMonitorCards();
          },
        },
        el('option', { value: 'all', selected: currentFilters.brand === 'all' }, s.drawerAllBrands),
        ...brands.map((b) => el('option', { value: b, selected: currentFilters.brand === b }, b)),
      ),
    ),
    el(
      'div',
      { className: 'field-group' },
      el('label', { className: 'field-label', for: 'monitor-sort-select' }, s.drawerSortLabel),
      el(
        'select',
        {
          id: 'monitor-sort-select',
          className: 'select-control',
          onChange: (e) => {
            const val = e.target.value;
            currentFilters = onFilterChange({ sort: val }) || { ...currentFilters, sort: val };
            renderMonitorCards();
          },
        },
        el('option', { value: 'recommended', selected: currentFilters.sort === 'recommended' }, ms.sortRecommended),
        ...(prefs.priceMode !== 'off'
          ? [
              el('option', { value: 'price-asc', selected: currentFilters.sort === 'price-asc' }, s.drawerSortPriceAsc),
              el('option', { value: 'price-desc', selected: currentFilters.sort === 'price-desc' }, s.drawerSortPriceDesc),
            ]
          : []),
        el('option', { value: 'hz-desc', selected: currentFilters.sort === 'hz-desc' }, ms.sortHzDesc),
      ),
    ),
  );

  const verifiedMonCount = allMonitors.filter((m) => m.data_status === 'verified').length;
  const toolbarSection = el(
    'section',
    {
      className: 'panel monitor-toolbar',
      'aria-label': ms.filterAria,
      dataset: { revealKey: 'monitor-toolbar' },
    },
    filterChipsBar,
    searchControls,
    countLabelEl,
    db?.last_updated && verifiedMonCount > 0
      ? el(
          'p',
          { className: 'catalog-freshness-note mono' },
          s.catalogUpdatedNote(db.last_updated, verifiedMonCount),
        )
      : null,
  );

  function renderMonitorCards() {
    while (gridMount.firstChild) {
      gridMount.removeChild(gridMount.firstChild);
    }

    const activeChip = MONITOR_QUICK_FILTERS.includes(currentFilters.quickChip)
      ? currentFilters.quickChip
      : 'all';
    const activeBrand = currentFilters.brand || 'all';
    const activeSort = currentFilters.sort || 'recommended';
    const queryLower = (currentFilters.query || '').trim().toLowerCase();

    const filteredMonitors = allMonitors
      .filter((comp) => {
        if (activeBrand !== 'all' && comp.brand !== activeBrand) return false;
        if (!matchesMonitorFilter(comp, activeChip)) return false;
        if (queryLower && !buildSearchableText(comp).includes(queryLower)) return false;
        return true;
      })
      .sort((a, b) => {
        const priceA = typeof a.price_idr === 'number' ? a.price_idr : Number.MAX_SAFE_INTEGER;
        const priceB = typeof b.price_idr === 'number' ? b.price_idr : Number.MAX_SAFE_INTEGER;
        const hzA = Number(a.specs?.refresh_hz) || 0;
        const hzB = Number(b.specs?.refresh_hz) || 0;

        if (activeSort === 'price-asc') return priceA - priceB;
        if (activeSort === 'price-desc') return priceB - priceA;
        if (activeSort === 'hz-desc') return hzB !== hzA ? hzB - hzA : priceA - priceB;

        const selA = selectedMonitor?.id === a.id ? 1 : 0;
        const selB = selectedMonitor?.id === b.id ? 1 : 0;
        if (selA !== selB) return selB - selA;
        const scoreDiff = scoreMonitorRecommendation(b, rec) - scoreMonitorRecommendation(a, rec);
        if (scoreDiff !== 0) return scoreDiff;
        return priceA - priceB;
      });

    countLabelEl.textContent = ms.showingCount(filteredMonitors.length, allMonitors.length);

    if (filteredMonitors.length === 0) {
      gridMount.appendChild(el('div', { className: 'empty-state' }, s.drawerEmptyFilter));
      return;
    }

    gridMount.appendChild(
      el(
        'ul',
        { className: 'monitor-grid' },
        filteredMonitors.map((comp, idx) => {
          const isSelected = selectedMonitor?.id === comp.id;
          const oled = isOledPanel(comp);
          const purposeKey = comp.specs?.purpose || 'gaming';
          const purposeLabel = ms.purposeTags[purposeKey] || purposeKey;
          const chips = formatSpecsChips(comp, prefs.lang);
          const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);

          return el(
            'li',
            {
              className: isSelected ? 'monitor-card monitor-card--selected cascade-row' : 'monitor-card cascade-row',
              style: `--cascade-delay: ${Math.min(idx, 6) * 35}ms`,
              dataset: { monitorId: comp.id },
            },
            createPartVisual(comp, {
              size: 'xl',
              category: 'monitor',
              eager: idx < 2,
              onInspect: onInspectComponent,
              inspectLabel: s.inspectDetailBtn,
              inspectAriaLabel: `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
            }),
            el(
              'div',
              { className: 'monitor-card-body' },
              el(
                'div',
                { className: 'monitor-card-badges' },
                el(
                  'span',
                  {
                    className: oled
                      ? 'monitor-panel-pill monitor-panel-pill--oled mono'
                      : 'monitor-panel-pill mono',
                  },
                  comp.specs?.panel_type || 'IPS',
                ),
                el('span', { className: 'monitor-purpose-pill' }, purposeLabel),
                comp.price_is_custom
                  ? el('span', { className: 'status-tag status-tag--accent' }, s.badgeCustomPrice)
                  : null,
                comp.data_status === 'verified'
                  ? el(
                      'span',
                      { className: 'verified-badge', title: s.badgeVerifiedTitle },
                      createIcon('checkPlain', 11),
                      s.badgeVerified,
                    )
                  : null,
              ),
              el(
                'div',
                { className: 'monitor-card-head' },
                el('span', { className: 'slot-part-brand' }, comp.brand),
                el('h3', { className: 'slot-part-title' }, comp.name),
              ),
              el(
                'ul',
                { className: 'spec-chips' },
                chips.map((c) => el('li', { className: 'spec-chip' }, c)),
              ),
            ),
            el(
              'div',
              { className: 'monitor-card-footer' },
              el(
                'div',
                { className: 'slot-price-action-row' },
                priceText ? el('span', { className: 'slot-price-strong tabular-nums' }, priceText) : el('span'),
                el(
                  'div',
                  { className: 'slot-card-actions' },
                  typeof onInspectComponent === 'function'
                    ? el(
                        'button',
                        {
                          type: 'button',
                          className: 'btn btn-ghost btn-icon btn-sm',
                          'aria-label': `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
                          title: s.inspectDetailBtn,
                          onClick: () => onInspectComponent(comp, 'monitor', null),
                        },
                        createIcon('eye', 14),
                      )
                    : null,
                  isSelected
                    ? el(
                        'button',
                        {
                          type: 'button',
                          className: 'btn btn-toggle-active btn-sm',
                          onClick: onClearMonitor,
                        },
                        createIcon('check', 14),
                        s.statusSelected,
                      )
                    : el(
                        'button',
                        {
                          type: 'button',
                          className: 'btn btn-accent-outline btn-sm',
                          onClick: () => onSelectMonitor(comp.id),
                        },
                        createIcon('plus', 14),
                        s.drawerPickBtn,
                      ),
                ),
              ),
              createShopLinksRow(comp, s),
            ),
          );
        }),
      ),
    );
  }

  renderMonitorCards();

  return el('div', { className: 'container monitor-container' }, heroSection, toolbarSection, gridMount);
}
