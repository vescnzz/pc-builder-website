/**
 * Unified Single-Window Long-Scroll Hardware Workbench (v1.3 RHYTHM 3):
 * - Hero Workbench Masthead (editorial display typography, live estimasi pasar Indonesia +
 *   kisaran Tokopedia/Shopee, dan 4 Starter Presets 1-Klik bergaya hardware chip).
 * - Tier 1: CORE ENGINE (2 Kartu Showcase Besar Bersebelahan di Desktop: 01 CPU & 02 GPU)
 * - Tier 2: PLATFORM & MEMORY (Baris Rak Spesifikasi Presisi: 03 Motherboard, 04 RAM, 05 Storage 0/3)
 * - Tier 3: FOUNDATION: POWER, CHASSIS & THERMAL (Grid 3 Kolom Terstruktur: 06 PSU, 07 Case, 08 Cooler)
 *
 * Setiap komponen terpilih menampilkan estimasi harga referensi (bila aktif) + tombol cek
 * langsung Tokopedia, Shopee, dan Blibli di tab baru. Seluruh hitungan kompatibilitas berasal
 * dari filterCompatibleOptions() & checkCompatibility() (tanpa duplikasi).
 */

import { CATEGORIES, MAX_STORAGE_ITEMS } from '../logic/constants.js';
import { filterCompatibleOptions } from '../logic/compatibility.js';
import { el, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { STARTER_PRESETS } from './presets.js';
import {
  formatComponentTitle,
  formatSummarySpecLine,
  formatOptionalPrice,
  calculateBuildPriceStats,
  getMarketplaceLinks,
} from './format.js';
import { countBuildSelection } from './summaryPanel.js';

function getPartIssueSeverity(partId, issues) {
  if (!partId || !Array.isArray(issues)) return null;
  let hasWarning = false;
  for (const issue of issues) {
    if (Array.isArray(issue.parts) && issue.parts.includes(partId)) {
      if (issue.severity === 'error') return 'error';
      if (issue.severity === 'warning') hasWarning = true;
    }
  }
  return hasWarning ? 'warning' : null;
}

function createSlotStatusTag(severity, lang) {
  const s = getStrings(lang);
  if (severity === 'error') {
    return el('span', { className: 'status-tag status-tag--error' }, createIcon('error', 13), s.statusError);
  }
  if (severity === 'warning') {
    return el('span', { className: 'status-tag status-tag--warning' }, createIcon('warning', 13), s.statusWarning);
  }
  return el('span', { className: 'status-tag status-tag--ok' }, createIcon('check', 13), s.statusCompatible);
}

/**
 * Membuat baris tombol cek harga live Tokopedia, Shopee, dan Blibli.
 */
function createMarketplaceLinksRow(comp, lang, { compact = false } = {}) {
  const links = getMarketplaceLinks(comp);
  if (links.length === 0) return null;
  const s = getStrings(lang);
  const title = formatComponentTitle(comp);
  const visibleLinks = compact ? links.slice(0, 2) : links;

  return el(
    'div',
    { className: 'market-links' },
    !compact ? el('span', { className: 'market-links-label' }, s.marketCheckLabel) : null,
    visibleLinks.map((m) =>
      el(
        'a',
        {
          href: m.url,
          target: '_blank',
          rel: 'noopener noreferrer',
          className: 'market-link-btn',
          'aria-label': s.marketCheckAria(m.label, title),
        },
        m.label,
        createIcon('externalLink', 11),
      ),
    ),
  );
}

/**
 * Hero Workbench Masthead Strip: Editorial judul + Total Estimasi Pasar Indonesia + Starter Presets.
 */
function createWorkbenchMasthead({ build, componentsById, prefs, onApplyPreset }) {
  const s = getStrings(prefs.lang);
  const { filledCategories, totalItems } = countBuildSelection(build);
  const priceStats = calculateBuildPriceStats(build, componentsById, prefs.priceMode, prefs.lang);

  const kpiBlock = priceStats.visible
    ? el(
        'div',
        { className: 'masthead-kpi-panel' },
        el(
          'div',
          { className: 'masthead-kpi-label-row' },
          el('span', {}, s.priceTotalLabel),
          el('span', { className: 'mono' }, `${filledCategories}/${CATEGORIES.length} slot`),
        ),
        el(
          'div',
          { className: 'masthead-price-value' },
          priceStats.hasPrices ? priceStats.formattedTotal : '-',
        ),
        priceStats.formattedRange
          ? el('div', { className: 'masthead-price-range' }, priceStats.formattedRange)
          : el('div', { className: 'masthead-price-note' }, s.priceEmptyHint),
        el('div', { className: 'masthead-price-note' }, s.priceRefDisclaimer),
      )
    : el(
        'div',
        { className: 'masthead-kpi-panel' },
        el('div', { className: 'masthead-kpi-label-row' }, el('span', {}, s.summaryTitle)),
        el('div', { className: 'masthead-price-value' }, `${filledCategories}/${CATEGORIES.length}`),
        el('div', { className: 'masthead-price-note' }, s.summarySubtitle(filledCategories, CATEGORIES.length, totalItems)),
      );

  return el(
    'section',
    { className: 'workbench-masthead corner-frame', 'aria-labelledby': 'masthead-title' },
    el(
      'div',
      { className: 'masthead-top' },
      el(
        'div',
        { className: 'masthead-heading-block' },
        el('span', { className: 'masthead-kicker' }, s.mastheadKicker),
        el('h2', { id: 'masthead-title', className: 'masthead-title' }, s.mastheadTitle),
        el('p', { className: 'masthead-desc' }, s.mastheadDesc),
      ),
      kpiBlock,
    ),
    el(
      'div',
      { className: 'masthead-presets' },
      el(
        'div',
        { className: 'presets-head-row' },
        el('h3', { className: 'presets-heading' }, s.presetsHeading),
        el('span', { className: 'tier-sub' }, s.presetsHint),
      ),
      el(
        'div',
        { className: 'presets-grid' },
        STARTER_PRESETS.map((preset) =>
          el(
            'button',
            {
              id: `preset-btn-${preset.id}`,
              type: 'button',
              className: 'preset-btn',
              onClick: () => onApplyPreset(preset),
            },
            el('span', { className: 'preset-btn-title' }, preset.title[prefs.lang] || preset.title.id),
            el('span', { className: 'preset-btn-desc' }, preset.desc[prefs.lang] || preset.desc.id),
          ),
        ),
      ),
    ),
  );
}

/**
 * TIER 1: CORE ENGINE Flagship Card (01 CPU & 02 GPU).
 */
function createCoreEngineSlot({
  category,
  slotNum,
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  prefs,
  onOpenDrawer,
  onRemoveComponent,
}) {
  const s = getStrings(prefs.lang);
  const catInfo = s.categories[category] || { label: category, short: category, desc: '' };
  const triggerId = `slot-trigger-${category}`;
  const isActive = activeDrawerCategory === category;
  const iconName = category === 'cpu' ? 'cpuChip' : 'gpuCard';

  const evaluated = filterCompatibleOptions(category, build, db);
  const compatCount = evaluated.filter((o) => o.compatible).length;
  const totalCount = evaluated.length;

  const selectedId = build[category];
  const comp = selectedId ? componentsById.get(selectedId) : null;

  if (!comp) {
    return el(
      'li',
      { dataset: { slot: category } },
      el(
        'button',
        {
          id: triggerId,
          type: 'button',
          className: `core-slot-empty${isActive ? ' core-slot-empty--active' : ''}`,
          onClick: () => onOpenDrawer(category, null, triggerId),
        },
        el(
          'div',
          { className: 'core-slot-head' },
          el(
            'div',
            { className: 'slot-filled-label' },
            el('span', { className: 'slot-number' }, slotNum),
            el('span', { className: 'slot-category-name' }, catInfo.label),
          ),
          el('span', { className: 'core-hardware-icon', 'aria-hidden': 'true' }, createIcon(iconName, 22)),
        ),
        el(
          'div',
          { className: 'slot-empty-copy' },
          el('p', { className: 'slot-guide-line' }, catInfo.desc),
          el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
        ),
        el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.slotChooseCta(catInfo.short)),
      ),
    );
  }

  const severity = getPartIssueSeverity(comp.id, issues);
  const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);

  // 3 KPI utama besar untuk kartu Core Engine
  const kpis =
    category === 'cpu'
      ? [
          { label: 'Socket', val: comp.specs.socket || '-' },
          { label: 'Core/Thread', val: `${comp.specs.cores}C/${comp.specs.threads}T` },
          { label: 'TDP', val: `${comp.specs.tdp_w}W` },
        ]
      : [
          { label: 'VRAM', val: `${comp.specs.vram_gb} GB` },
          { label: 'TGP', val: `${comp.specs.tgp_w}W` },
          { label: prefs.lang === 'en' ? 'Length' : 'Panjang', val: `${comp.specs.length_mm}mm` },
        ];

  const cardClass = [
    'core-slot-card',
    'core-slot-card--filled',
    'corner-frame',
    isActive ? 'core-slot-card--active' : '',
    severity ? `core-slot-card--${severity}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return el(
    'li',
    { dataset: { slot: category } },
    el(
      'article',
      { className: cardClass, 'aria-label': `${catInfo.label}: ${formatComponentTitle(comp)}` },
      el(
        'div',
        { className: 'core-slot-head' },
        el(
          'div',
          { className: 'slot-filled-label' },
          el('span', { className: 'slot-number' }, slotNum),
          el('span', { className: 'slot-category-name' }, catInfo.short),
        ),
        createSlotStatusTag(severity, prefs.lang),
      ),
      el(
        'div',
        { className: 'core-slot-head' },
        el(
          'div',
          { className: 'slot-filled-info' },
          el('span', { className: 'slot-part-brand' }, comp.brand),
          el('h3', { className: 'core-part-title' }, comp.name),
        ),
        el('span', { className: 'core-hardware-icon', 'aria-hidden': 'true' }, createIcon(iconName, 22)),
      ),
      el(
        'div',
        { className: 'core-kpi-row' },
        kpis.map((k) =>
          el(
            'div',
            { className: 'core-kpi-cell' },
            el('span', { className: 'core-kpi-label' }, k.label),
            el('span', { className: 'core-kpi-val' }, k.val),
          ),
        ),
      ),
      el(
        'div',
        { className: 'core-slot-footer' },
        el(
          'div',
          { className: 'slot-price-action-row' },
          priceText ? el('span', { className: 'slot-price-strong' }, priceText) : el('span', {}),
          el(
            'div',
            { className: 'slot-card-actions' },
            el(
              'button',
              {
                id: triggerId,
                type: 'button',
                className: 'btn btn-sm',
                'aria-label': `${s.slotReplace} ${catInfo.label}`,
                onClick: () => onOpenDrawer(category, null, triggerId),
              },
              s.slotReplace,
            ),
            el(
              'button',
              {
                type: 'button',
                className: 'btn btn-danger btn-icon btn-sm',
                'aria-label': `${s.slotRemove} ${catInfo.label}: ${formatComponentTitle(comp)}`,
                title: s.slotRemove,
                onClick: () => onRemoveComponent(category),
              },
              createIcon('trash', 14),
            ),
          ),
        ),
        createMarketplaceLinksRow(comp, prefs.lang),
      ),
    ),
  );
}

/**
 * TIER 2: PLATFORM & MEMORY Precision Rack Row (03 Motherboard, 04 RAM, 05 Storage 0/3).
 */
function createPlatformRackSlot({
  category,
  slotNum,
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  prefs,
  onOpenDrawer,
  onRemoveComponent,
  onRemoveStorage,
}) {
  const s = getStrings(prefs.lang);
  const catInfo = s.categories[category] || { label: category, short: category, desc: '' };
  const isActive = activeDrawerCategory === category;

  const evaluated = filterCompatibleOptions(category, build, db);
  const compatCount = evaluated.filter((o) => o.compatible).length;
  const totalCount = evaluated.length;

  // Storage multi-item rack bay
  if (category === 'storage') {
    const storageIds = Array.isArray(build.storage) ? build.storage : [];
    if (storageIds.length === 0) {
      return el(
        'li',
        { dataset: { slot: category } },
        el(
          'button',
          {
            id: 'slot-trigger-storage',
            type: 'button',
            className: `slot-empty-btn${isActive ? ' slot-empty-btn--active' : ''}`,
            onClick: () => onOpenDrawer('storage', null, 'slot-trigger-storage'),
          },
          el(
            'div',
            { className: 'slot-empty-main' },
            el('span', { className: 'slot-number' }, slotNum),
            el(
              'div',
              { className: 'slot-empty-copy' },
              el(
                'div',
                { className: 'slot-category-row' },
                el('span', { className: 'slot-category-name' }, `${catInfo.label} (0/${MAX_STORAGE_ITEMS})`),
                el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
              ),
              el('p', { className: 'slot-guide-line' }, catInfo.desc),
            ),
          ),
          el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.slotChooseCta(catInfo.short)),
        ),
      );
    }

    let worstSeverity = null;
    for (const sid of storageIds) {
      const sev = getPartIssueSeverity(sid, issues);
      if (sev === 'error') { worstSeverity = 'error'; break; }
      if (sev === 'warning') worstSeverity = 'warning';
    }

    const cardClass = [
      'slot-filled-card',
      isActive ? 'slot-filled-card--active' : '',
      worstSeverity ? `slot-filled-card--${worstSeverity}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return el(
      'li',
      { dataset: { slot: category } },
      el(
        'article',
        { className: cardClass, 'aria-label': catInfo.label },
        el(
          'div',
          { className: 'slot-filled-head' },
          el(
            'div',
            { className: 'slot-filled-label' },
            el('span', { className: 'slot-number' }, slotNum),
            el('span', { className: 'slot-category-name' }, `${catInfo.label} (${storageIds.length}/${MAX_STORAGE_ITEMS})`),
          ),
          createSlotStatusTag(worstSeverity, prefs.lang),
        ),
        el(
          'ul',
          { className: 'storage-slot-list' },
          storageIds.map((id, stoIdx) => {
            const comp = componentsById.get(id);
            const title = comp ? formatComponentTitle(comp) : id;
            const specLine = comp ? formatSummarySpecLine(comp, prefs.lang) : '';
            const priceText = comp ? formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang) : null;
            const triggerId = `slot-trigger-storage-${stoIdx}`;

            return el(
              'li',
              { className: 'storage-slot-item' },
              el(
                'div',
                { className: 'slot-filled-info' },
                el(
                  'div',
                  { className: 'slot-category-row' },
                  el('span', { className: 'status-tag status-tag--accent mono' }, `#${stoIdx + 1}`),
                  el('span', { className: 'slot-part-title' }, title),
                  priceText ? el('span', { className: 'slot-price-line' }, priceText) : null,
                ),
                specLine ? el('div', { className: 'slot-spec-line' }, specLine) : null,
                comp ? createMarketplaceLinksRow(comp, prefs.lang) : null,
              ),
              el(
                'div',
                { className: 'slot-card-actions' },
                el(
                  'button',
                  {
                    id: triggerId,
                    type: 'button',
                    className: 'btn btn-sm',
                    'aria-label': `${s.slotReplace} ${catInfo.short} #${stoIdx + 1}: ${title}`,
                    onClick: () => onOpenDrawer('storage', stoIdx, triggerId),
                  },
                  s.slotReplace,
                ),
                el(
                  'button',
                  {
                    type: 'button',
                    className: 'btn btn-danger btn-icon btn-sm',
                    'aria-label': `${s.slotRemove} ${catInfo.short} #${stoIdx + 1}: ${title}`,
                    title: s.slotRemove,
                    onClick: () => onRemoveStorage(stoIdx),
                  },
                  createIcon('trash', 14),
                ),
              ),
            );
          }),
        ),
        storageIds.length < MAX_STORAGE_ITEMS
          ? el(
              'button',
              {
                id: 'slot-trigger-storage',
                type: 'button',
                className: 'storage-add-btn',
                onClick: () => onOpenDrawer('storage', null, 'slot-trigger-storage'),
              },
              createIcon('plus', 14),
              s.slotAddStorage(storageIds.length, MAX_STORAGE_ITEMS),
            )
          : null,
      ),
    );
  }

  // Motherboard & RAM single rack rows
  const selectedId = build[category];
  const comp = selectedId ? componentsById.get(selectedId) : null;
  const triggerId = `slot-trigger-${category}`;

  if (!comp) {
    return el(
      'li',
      { dataset: { slot: category } },
      el(
        'button',
        {
          id: triggerId,
          type: 'button',
          className: `slot-empty-btn${isActive ? ' slot-empty-btn--active' : ''}`,
          onClick: () => onOpenDrawer(category, null, triggerId),
        },
        el(
          'div',
          { className: 'slot-empty-main' },
          el('span', { className: 'slot-number' }, slotNum),
          el(
            'div',
            { className: 'slot-empty-copy' },
            el(
              'div',
              { className: 'slot-category-row' },
              el('span', { className: 'slot-category-name' }, catInfo.label),
              el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
            ),
            el('p', { className: 'slot-guide-line' }, catInfo.desc),
          ),
        ),
        el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.slotChooseCta(catInfo.short)),
      ),
    );
  }

  const severity = getPartIssueSeverity(comp.id, issues);
  const specLine = formatSummarySpecLine(comp, prefs.lang);
  const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);

  const cardClass = [
    'slot-filled-card',
    isActive ? 'slot-filled-card--active' : '',
    severity ? `slot-filled-card--${severity}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return el(
    'li',
    { dataset: { slot: category } },
    el(
      'article',
      { className: cardClass, 'aria-label': `${catInfo.label}: ${formatComponentTitle(comp)}` },
      el(
        'div',
        { className: 'slot-filled-head' },
        el(
          'div',
          { className: 'slot-filled-label' },
          el('span', { className: 'slot-number' }, slotNum),
          el('span', { className: 'slot-category-name' }, catInfo.label),
        ),
        createSlotStatusTag(severity, prefs.lang),
      ),
      el(
        'div',
        { className: 'slot-filled-body' },
        el(
          'div',
          { className: 'slot-filled-info' },
          el('span', { className: 'slot-part-brand' }, comp.brand),
          el('h3', { className: 'slot-part-title' }, comp.name),
          specLine ? el('div', { className: 'slot-spec-line' }, specLine) : null,
          priceText ? el('div', { className: 'slot-price-line' }, priceText) : null,
          createMarketplaceLinksRow(comp, prefs.lang),
        ),
        el(
          'div',
          { className: 'slot-card-actions' },
          el(
            'button',
            {
              id: triggerId,
              type: 'button',
              className: 'btn btn-sm',
              'aria-label': `${s.slotReplace} ${catInfo.label}`,
              onClick: () => onOpenDrawer(category, null, triggerId),
            },
            s.slotReplace,
          ),
          el(
            'button',
            {
              type: 'button',
              className: 'btn btn-danger btn-icon btn-sm',
              'aria-label': `${s.slotRemove} ${catInfo.label}: ${formatComponentTitle(comp)}`,
              title: s.slotRemove,
              onClick: () => onRemoveComponent(category),
            },
            createIcon('trash', 14),
          ),
        ),
      ),
    ),
  );
}

/**
 * TIER 3: FOUNDATION 3-Column Module Card (06 PSU, 07 Case, 08 Cooler).
 */
function createFoundationSlot({
  category,
  slotNum,
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  prefs,
  onOpenDrawer,
  onRemoveComponent,
}) {
  const s = getStrings(prefs.lang);
  const catInfo = s.categories[category] || { label: category, short: category, desc: '' };
  const triggerId = `slot-trigger-${category}`;
  const isActive = activeDrawerCategory === category;

  const evaluated = filterCompatibleOptions(category, build, db);
  const compatCount = evaluated.filter((o) => o.compatible).length;
  const totalCount = evaluated.length;

  const selectedId = build[category];
  const comp = selectedId ? componentsById.get(selectedId) : null;

  if (!comp) {
    return el(
      'li',
      { dataset: { slot: category } },
      el(
        'button',
        {
          id: triggerId,
          type: 'button',
          className: `foundation-empty-btn${isActive ? ' foundation-empty-btn--active' : ''}`,
          onClick: () => onOpenDrawer(category, null, triggerId),
        },
        el(
          'div',
          { className: 'slot-filled-label' },
          el('span', { className: 'slot-number' }, slotNum),
          el('span', { className: 'slot-category-name' }, catInfo.short),
        ),
        el(
          'div',
          { className: 'slot-empty-copy' },
          el('p', { className: 'slot-guide-line' }, catInfo.desc),
          el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
        ),
        el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.slotChooseCta(catInfo.short)),
      ),
    );
  }

  const severity = getPartIssueSeverity(comp.id, issues);
  const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);
  const metricText = formatSummarySpecLine(comp, prefs.lang);

  const cardClass = [
    'foundation-card',
    isActive ? 'foundation-card--active' : '',
    severity ? `foundation-card--${severity}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return el(
    'li',
    { dataset: { slot: category } },
    el(
      'article',
      { className: cardClass, 'aria-label': `${catInfo.label}: ${formatComponentTitle(comp)}` },
      el(
        'div',
        { className: 'slot-filled-head' },
        el(
          'div',
          { className: 'slot-filled-label' },
          el('span', { className: 'slot-number' }, slotNum),
          el('span', { className: 'slot-category-name' }, catInfo.short),
        ),
        createSlotStatusTag(severity, prefs.lang),
      ),
      el(
        'div',
        { className: 'slot-filled-info' },
        el('span', { className: 'slot-part-brand' }, comp.brand),
        el('h3', { className: 'slot-part-title' }, comp.name),
        metricText ? el('div', { className: 'foundation-metric-chip' }, metricText) : null,
      ),
      el(
        'div',
        { className: 'core-slot-footer' },
        el(
          'div',
          { className: 'slot-price-action-row' },
          priceText ? el('span', { className: 'slot-price-line' }, priceText) : el('span', {}),
          el(
            'div',
            { className: 'slot-card-actions' },
            el(
              'button',
              {
                id: triggerId,
                type: 'button',
                className: 'btn btn-sm',
                'aria-label': `${s.slotReplace} ${catInfo.label}`,
                onClick: () => onOpenDrawer(category, null, triggerId),
              },
              s.slotReplace,
            ),
            el(
              'button',
              {
                type: 'button',
                className: 'btn btn-danger btn-icon btn-sm',
                'aria-label': `${s.slotRemove} ${catInfo.label}: ${formatComponentTitle(comp)}`,
                title: s.slotRemove,
                onClick: () => onRemoveComponent(category),
              },
              createIcon('trash', 14),
            ),
          ),
        ),
        createMarketplaceLinksRow(comp, prefs.lang, { compact: true }),
      ),
    ),
  );
}

/**
 * Merender Unified Single-Window 3-Tier Build Sheet.
 */
export function createBuildSheet({
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  prefs,
  onApplyPreset,
  onOpenDrawer,
  onRemoveComponent,
  onRemoveStorage,
}) {
  const s = getStrings(prefs.lang);
  const fragment = document.createDocumentFragment();

  fragment.appendChild(createWorkbenchMasthead({ build, componentsById, prefs, onApplyPreset }));

  const common = {
    build,
    db,
    componentsById,
    issues,
    activeDrawerCategory,
    prefs,
    onOpenDrawer,
    onRemoveComponent,
    onRemoveStorage,
  };

  // Tier 1: Core Engine (01 CPU & 02 GPU)
  const tier1 = el(
    'section',
    { className: 'hardware-tier', 'aria-labelledby': 'tier-1-heading' },
    el(
      'div',
      { className: 'tier-header' },
      el(
        'div',
        { className: 'tier-title-wrap' },
        el('span', { className: 'tier-index' }, 'TIER 01'),
        el('h2', { id: 'tier-1-heading', className: 'tier-title' }, s.tier1Title),
      ),
      el('span', { className: 'tier-sub' }, s.tier1Sub),
    ),
    el(
      'ol',
      { className: 'tier-core-grid' },
      createCoreEngineSlot({ ...common, category: 'cpu', slotNum: '01' }),
      createCoreEngineSlot({ ...common, category: 'gpu', slotNum: '02' }),
    ),
  );

  // Tier 2: Platform & Memory (03 Motherboard, 04 RAM, 05 Storage 0/3)
  const tier2 = el(
    'section',
    { className: 'hardware-tier', 'aria-labelledby': 'tier-2-heading' },
    el(
      'div',
      { className: 'tier-header' },
      el(
        'div',
        { className: 'tier-title-wrap' },
        el('span', { className: 'tier-index' }, 'TIER 02'),
        el('h2', { id: 'tier-2-heading', className: 'tier-title' }, s.tier2Title),
      ),
      el('span', { className: 'tier-sub' }, s.tier2Sub),
    ),
    el(
      'ol',
      { className: 'tier-rack-list' },
      createPlatformRackSlot({ ...common, category: 'motherboard', slotNum: '03' }),
      createPlatformRackSlot({ ...common, category: 'ram', slotNum: '04' }),
      createPlatformRackSlot({ ...common, category: 'storage', slotNum: '05' }),
    ),
  );

  // Tier 3: Foundation (06 PSU, 07 Case, 08 Cooler)
  const tier3 = el(
    'section',
    { className: 'hardware-tier', 'aria-labelledby': 'tier-3-heading' },
    el(
      'div',
      { className: 'tier-header' },
      el(
        'div',
        { className: 'tier-title-wrap' },
        el('span', { className: 'tier-index' }, 'TIER 03'),
        el('h2', { id: 'tier-3-heading', className: 'tier-title' }, s.tier3Title),
      ),
      el('span', { className: 'tier-sub' }, s.tier3Sub),
    ),
    el(
      'ol',
      { className: 'tier-foundation-grid' },
      createFoundationSlot({ ...common, category: 'psu', slotNum: '06' }),
      createFoundationSlot({ ...common, category: 'case', slotNum: '07' }),
      createFoundationSlot({ ...common, category: 'cooler', slotNum: '08' }),
    ),
  );

  fragment.appendChild(el('div', { className: 'build-tiers' }, tier1, tier2, tier3));
  return fragment;
}
