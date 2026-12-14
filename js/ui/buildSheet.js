/**
 * Unified Single-Window Long-Scroll Hardware Workbench (aPart City v3.0):
 * - Calm unified .build-hero at the top combining the interactive live PC cutaway,
 *   focal total price readout, slot count pill, compatibility tag, and compact starter presets.
 * - Tier 1 (CPU & GPU): 2-column featured visual cards with full-width xl hardware banners.
 * - Tier 2 (Motherboard, RAM, Storage): open borderless hairline list with 120x80 lg visuals.
 * - Tier 3 (PSU & Cooler): 2-column compact soft-tinted tiles with 120x80 lg visuals.
 * - Tier 4 (Your Case): full-width showcase card with case details + embedded 3D model and airflow.
 * - Honors prefs.showComponentDescriptions when toggled on in Settings.
 */

import { CATEGORIES, MAX_STORAGE_ITEMS } from '../logic/constants.js';
import { filterCompatibleOptions } from '../logic/compatibility.js';
import { calculateCaseVolumeLiters } from '../logic/airflow.js';
import { el, clearEl, createIcon } from './dom.js';
import { createPartVisual } from './partArt.js';
import { createChassisPreview } from './chassisPreview.js';
import {
  getLoadedModule,
  loadPcModel3d,
  createLazyStageSkeleton,
  createLazyErrorView,
} from './lazyLoader.js';
import { getStrings } from './i18n.js';
import { ONBOARDING_PURPOSES, getOnboardingPresetsByPurpose } from './presets.js';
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

function createHeroStatusTag(totalItems, issues, lang) {
  const s = getStrings(lang);
  if (totalItems === 0) {
    return el('span', { className: 'status-tag' }, createIcon('info', 13), s.statusEmpty);
  }
  const errorCount = Array.isArray(issues) ? issues.filter((i) => i.severity === 'error').length : 0;
  const warningCount = Array.isArray(issues) ? issues.filter((i) => i.severity === 'warning').length : 0;
  if (errorCount > 0) {
    return el('span', { className: 'status-tag status-tag--error' }, createIcon('error', 13), `${errorCount} ${s.statusError}`);
  }
  if (warningCount > 0) {
    return el('span', { className: 'status-tag status-tag--warning' }, createIcon('warning', 13), `${warningCount} ${s.statusWarning}`);
  }
  return el('span', { className: 'status-tag status-tag--ok' }, createIcon('check', 13), s.statusCompatible);
}

/**
 * Kotak deskripsi edukatif pemula (hanya tampil bila prefs.showComponentDescriptions === true).
 */
function createEduDescriptionBox(catInfo, showDescriptions) {
  if (!showDescriptions || !catInfo?.desc) return null;
  return el(
    'div',
    { className: 'component-edu-box' },
    catInfo.eduTitle ? el('span', { className: 'component-edu-title' }, catInfo.eduTitle) : null,
    document.createTextNode(catInfo.desc),
  );
}

/**
 * Tombol toko online besar & kontras tinggi (Tokopedia, Shopee, Blibli).
 */
function createShopButtonsBar(comp, lang) {
  const links = getMarketplaceLinks(comp);
  if (links.length === 0) return null;
  const s = getStrings(lang);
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

function getShortPresetSubtitle(preset, lang) {
  const raw = preset?.desc?.[lang] || preset?.desc?.id || '';
  return String(raw).split('|')[0].trim();
}

function isCategoryJustAdded(category, lastChangedCategory, filled) {
  if (!filled || !lastChangedCategory) return false;
  return lastChangedCategory === category || lastChangedCategory === 'all';
}

/**
 * Unified top Hero combining live interactive PC cutaway, focal total price,
 * slot count pill, compatibility tag, and compact starter preset chips.
 */
function createBuildHero({
  build,
  componentsById,
  issues,
  activeDrawerCategory,
  lastChangedCategory,
  purpose = 'gaming',
  prefs,
  onApplyPreset,
  onOpenPresetPicker,
  onOpenAutoBuilder,
  onOpenDrawer,
  onOpen3dViewer,
}) {
  const s = getStrings(prefs.lang);
  const { filledCategories, totalItems } = countBuildSelection(build);
  const priceStats = calculateBuildPriceStats(build, componentsById, prefs.priceMode, prefs.lang);

  const cutawayStage = createChassisPreview({
    build,
    componentsById,
    issues,
    activeDrawerCategory,
    lastChangedCategory,
    variant: 'hero',
    lang: prefs.lang,
    onOpenDrawer,
    onOpen3dViewer,
  });

  const priceBlock = priceStats.visible
    ? el(
        'div',
        { className: 'build-hero-price-block' },
        el('span', { className: 'hero-price-label' }, s.priceTotalLabel),
        el(
          'div',
          { className: 'hero-price-value tabular-nums' },
          priceStats.hasPrices ? priceStats.formattedTotal : '-',
        ),
        priceStats.formattedRange
          ? el('div', { className: 'hero-price-range' }, priceStats.formattedRange)
          : el('p', { className: 'hero-empty-cue' }, s.priceEmptyHint),
      )
    : el(
        'div',
        { className: 'build-hero-price-block' },
        el('span', { className: 'hero-price-label' }, s.heroTitle),
        el('div', { className: 'hero-price-value tabular-nums' }, `${filledCategories}/${CATEGORIES.length}`),
        el('p', { className: 'hero-empty-cue' }, s.summarySubtitle(filledCategories, CATEGORIES.length, totalItems)),
      );

  const readoutCol = el(
    'div',
    { className: 'build-hero-readout build-hero-readout--mobile-only' },
    el(
      'div',
      { className: 'build-hero-meta' },
      el('span', { className: 'hero-slots-pill mono' }, s.heroSlotsPill(filledCategories, CATEGORIES.length)),
      createHeroStatusTag(totalItems, issues, prefs.lang),
    ),
    priceBlock,
  );

  const autoBuilderBtn =
    typeof onOpenAutoBuilder === 'function'
      ? el(
          'button',
          {
            id: 'btn-open-autobuilder',
            type: 'button',
            className: 'btn btn-accent-outline btn-sm',
            'aria-haspopup': 'dialog',
            onClick: onOpenAutoBuilder,
          },
          createIcon('sliders', 14),
          s.advisor.heroAutoBuildBtn,
        )
      : null;

  const safePurpose = ONBOARDING_PURPOSES.includes(purpose) ? purpose : 'gaming';
  const purposeTitle = s.onboarding?.purposes?.[safePurpose]?.title || safePurpose;
  const matchingPresets = getOnboardingPresetsByPurpose(safePurpose);
  const presetHeadingText =
    typeof s.presetsHeadingForPurpose === 'function'
      ? s.presetsHeadingForPurpose(purposeTitle)
      : s.presetsHeading;

  const presetChips = matchingPresets.map((preset) => {
    const tierLabel = s.onboarding?.tiers?.[preset.tier] || preset.tier;
    return el(
      'button',
      {
        id: `preset-btn-${preset.id}`,
        type: 'button',
        className: 'preset-btn',
        onClick: () => onApplyPreset(preset),
      },
      el('span', { className: 'preset-btn-tier' }, tierLabel),
      el('span', { className: 'preset-btn-title' }, preset.title[prefs.lang] || preset.title.id),
      el('span', { className: 'preset-btn-desc' }, getShortPresetSubtitle(preset, prefs.lang)),
    );
  });

  presetChips.push(
    el(
      'button',
      {
        id: 'btn-hero-change-presets',
        type: 'button',
        className: 'preset-btn preset-btn--change',
        onClick: () => {
          if (typeof onOpenPresetPicker === 'function') onOpenPresetPicker();
        },
      },
      el('span', { className: 'preset-btn-title' }, createIcon('sliders', 15), s.heroChangePresetsTitle),
      el('span', { className: 'preset-btn-desc' }, s.heroChangePresetsDesc),
    ),
  );

  const presetsBar = el(
    'div',
    { className: 'build-hero-presets' },
    el(
      'div',
      { className: 'tier-header' },
      el('span', { className: 'presets-heading' }, presetHeadingText),
      autoBuilderBtn,
    ),
    el('div', { className: 'presets-grid' }, presetChips),
  );

  return el(
    'section',
    {
      className: 'build-hero',
      'aria-labelledby': 'hero-title',
      dataset: { revealKey: 'builder-hero' },
    },
    el('h2', { id: 'hero-title', className: 'sr-only' }, s.heroTitle),
    el('div', { className: 'build-hero-stage build-hero-stage--with-readout' }, cutawayStage, readoutCol),
    presetsBar,
  );
}

/** TIER 1: Featured 2-col visual showcase cards (CPU & GPU) */
function createCoreEngineSlot({
  category,
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  lastChangedCategory,
  prefs,
  onOpenDrawer,
  onInspectComponent,
  onRemoveComponent,
}) {
  const s = getStrings(prefs.lang);
  const catInfo = s.categories[category] || { label: category, short: category, pickPrompt: s.slotChooseCta(category), desc: '' };
  const promptText = catInfo.pickPrompt || s.slotChooseCta(catInfo.short);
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
          className: `core-slot-empty${isActive ? ' core-slot-empty--active' : ''}`,
          onClick: () => onOpenDrawer(category, null, triggerId),
        },
        createPartVisual(null, { size: 'xl', category, empty: true }),
        el(
          'div',
          { className: 'core-empty-body' },
          el(
            'div',
            { className: 'slot-empty-copy' },
            el('span', { className: 'slot-category-name' }, promptText),
            el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
          ),
          el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.drawerPickBtn),
        ),
        createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
      ),
    );
  }

  const severity = getPartIssueSeverity(comp.id, issues);
  const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);
  const snapIn = isCategoryJustAdded(category, lastChangedCategory, true);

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
    isActive ? 'core-slot-card--active' : '',
    severity ? `core-slot-card--${severity}` : '',
    snapIn ? 'slot-snap-in' : '',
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
        el('span', { className: 'slot-cat-label' }, catInfo.short),
        createSlotStatusTag(severity, prefs.lang),
      ),
      createPartVisual(comp, {
        size: 'xl',
        category,
        eager: category === 'gpu',
        onInspect: onInspectComponent,
        inspectLabel: s.inspectDetailBtn,
        inspectAriaLabel: `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
      }),
      el(
        'div',
        { className: 'slot-filled-info' },
        el('span', { className: 'slot-part-brand' }, comp.brand),
        el('h3', { className: 'core-part-title' }, comp.name),
      ),
      createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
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
            typeof onInspectComponent === 'function'
              ? el(
                  'button',
                  {
                    id: `slot-inspect-${category}`,
                    type: 'button',
                    className: 'btn btn-ghost btn-sm',
                    'aria-label': `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
                    onClick: () => onInspectComponent(comp, category, `slot-inspect-${category}`),
                  },
                  createIcon('eye', 14),
                  s.inspectDetailBtn,
                )
              : null,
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
        createShopButtonsBar(comp, prefs.lang),
      ),
    ),
  );
}

/** TIER 2: Open borderless hairline rows (Motherboard, RAM, Storage 0/3) */
function createPlatformRackSlot({
  category,
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  lastChangedCategory,
  prefs,
  onOpenDrawer,
  onInspectComponent,
  onRemoveComponent,
  onRemoveStorage,
}) {
  const s = getStrings(prefs.lang);
  const catInfo = s.categories[category] || { label: category, short: category, pickPrompt: s.slotChooseCta(category), desc: '' };
  const promptText = catInfo.pickPrompt || s.slotChooseCta(catInfo.short);
  const isActive = activeDrawerCategory === category;

  const evaluated = filterCompatibleOptions(category, build, db);
  const compatCount = evaluated.filter((o) => o.compatible).length;
  const totalCount = evaluated.length;

  if (category === 'storage') {
    const storageIds = Array.isArray(build.storage) ? build.storage : [];
    if (storageIds.length === 0) {
      return el(
        'li',
        { className: 'rack-row-item', dataset: { slot: category } },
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
            createPartVisual(null, { size: 'lg', category: 'storage', empty: true }),
            el(
              'div',
              { className: 'slot-empty-copy' },
              el(
                'div',
                { className: 'slot-category-row' },
                el('span', { className: 'slot-category-name' }, promptText),
                el('span', { className: 'slot-compat-count' }, `0/${MAX_STORAGE_ITEMS}`),
              ),
              el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
              createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
            ),
          ),
          el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.drawerAddBtn),
        ),
      );
    }

    let worstSeverity = null;
    for (const sid of storageIds) {
      const sev = getPartIssueSeverity(sid, issues);
      if (sev === 'error') {
        worstSeverity = 'error';
        break;
      }
      if (sev === 'warning') worstSeverity = 'warning';
    }

    const snapIn = isCategoryJustAdded('storage', lastChangedCategory, true);
    const rowClass = [
      'slot-filled-row',
      isActive ? 'slot-filled-row--active' : '',
      worstSeverity ? `slot-filled-row--${worstSeverity}` : '',
      snapIn ? 'slot-snap-in' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return el(
      'li',
      { className: 'rack-row-item', dataset: { slot: category } },
      el(
        'article',
        { className: rowClass, 'aria-label': catInfo.label },
        el(
          'div',
          { className: 'slot-filled-head' },
          el(
            'div',
            { className: 'slot-filled-label' },
            el('span', { className: 'slot-cat-label' }, `${catInfo.short} · ${storageIds.length}/${MAX_STORAGE_ITEMS}`),
          ),
          createSlotStatusTag(worstSeverity, prefs.lang),
        ),
        createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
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
                { className: 'storage-slot-top' },
                el(
                  'div',
                  { className: 'slot-filled-main' },
                  comp
                    ? createPartVisual(comp, {
                        size: 'lg',
                        category: 'storage',
                        onInspect: onInspectComponent,
                        inspectAriaLabel: `${s.inspectDetailBtn} ${title}`,
                      })
                    : createPartVisual(null, { size: 'lg', category: 'storage', empty: true }),
                  el(
                    'div',
                    { className: 'slot-filled-info' },
                    el(
                      'div',
                      { className: 'slot-category-row' },
                      el('span', { className: 'status-tag mono' }, `#${stoIdx + 1}`),
                      el('span', { className: 'slot-part-title' }, title),
                      priceText ? el('span', { className: 'slot-price-line' }, priceText) : null,
                    ),
                    specLine ? el('div', { className: 'slot-spec-line' }, specLine) : null,
                  ),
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
              ),
              comp ? createShopButtonsBar(comp, prefs.lang) : null,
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

  const selectedId = build[category];
  const comp = selectedId ? componentsById.get(selectedId) : null;
  const triggerId = `slot-trigger-${category}`;

  if (!comp) {
    return el(
      'li',
      { className: 'rack-row-item', dataset: { slot: category } },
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
          createPartVisual(null, { size: 'lg', category, empty: true }),
          el(
            'div',
            { className: 'slot-empty-copy' },
            el('span', { className: 'slot-category-name' }, promptText),
            el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
            createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
          ),
        ),
        el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.drawerPickBtn),
      ),
    );
  }

  const severity = getPartIssueSeverity(comp.id, issues);
  const specLine = formatSummarySpecLine(comp, prefs.lang);
  const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);
  const snapIn = isCategoryJustAdded(category, lastChangedCategory, true);

  const rowClass = [
    'slot-filled-row',
    isActive ? 'slot-filled-row--active' : '',
    severity ? `slot-filled-row--${severity}` : '',
    snapIn ? 'slot-snap-in' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return el(
    'li',
    { className: 'rack-row-item', dataset: { slot: category } },
    el(
      'article',
      { className: rowClass, 'aria-label': `${catInfo.label}: ${formatComponentTitle(comp)}` },
      el(
        'div',
        { className: 'slot-filled-head' },
        el('span', { className: 'slot-cat-label' }, catInfo.short),
        createSlotStatusTag(severity, prefs.lang),
      ),
      createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
      el(
        'div',
        { className: 'slot-filled-body' },
        el(
          'div',
          { className: 'slot-filled-main' },
          createPartVisual(comp, {
            size: 'lg',
            category,
            onInspect: onInspectComponent,
            inspectAriaLabel: `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
          }),
          el(
            'div',
            { className: 'slot-filled-info' },
            el('span', { className: 'slot-part-brand' }, comp.brand),
            el('h3', { className: 'slot-part-title' }, comp.name),
            specLine ? el('div', { className: 'slot-spec-line' }, specLine) : null,
            priceText ? el('div', { className: 'slot-price-line' }, priceText) : null,
          ),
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
      createShopButtonsBar(comp, prefs.lang),
    ),
  );
}

/** TIER 3: Compact soft-tinted tiles (PSU & Cooler) */
function createFoundationSlot({
  category,
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  lastChangedCategory,
  prefs,
  onOpenDrawer,
  onInspectComponent,
  onRemoveComponent,
}) {
  const s = getStrings(prefs.lang);
  const catInfo = s.categories[category] || { label: category, short: category, pickPrompt: s.slotChooseCta(category), desc: '' };
  const promptText = catInfo.pickPrompt || s.slotChooseCta(catInfo.short);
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
          { className: 'foundation-empty-top' },
          createPartVisual(null, { size: 'lg', category, empty: true }),
          el(
            'div',
            { className: 'slot-empty-copy' },
            el('span', { className: 'slot-category-name' }, promptText),
            el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
          ),
        ),
        createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
        el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.drawerPickBtn),
      ),
    );
  }

  const severity = getPartIssueSeverity(comp.id, issues);
  const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);
  const metricText = formatSummarySpecLine(comp, prefs.lang);
  const snapIn = isCategoryJustAdded(category, lastChangedCategory, true);

  const cardClass = [
    'foundation-card',
    isActive ? 'foundation-card--active' : '',
    severity ? `foundation-card--${severity}` : '',
    snapIn ? 'slot-snap-in' : '',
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
        el('span', { className: 'slot-cat-label' }, catInfo.short),
        createSlotStatusTag(severity, prefs.lang),
      ),
      createEduDescriptionBox(catInfo, prefs.showComponentDescriptions),
      el(
        'div',
        { className: 'foundation-identity' },
        createPartVisual(comp, {
          size: 'lg',
          category,
          onInspect: onInspectComponent,
          inspectAriaLabel: `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
        }),
        el(
          'div',
          { className: 'slot-filled-info' },
          el('span', { className: 'slot-part-brand' }, comp.brand),
          el('h3', { className: 'slot-part-title' }, comp.name),
        ),
      ),
      metricText ? el('div', { className: 'foundation-metric-chip' }, metricText) : null,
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
            typeof onInspectComponent === 'function'
              ? el(
                  'button',
                  {
                    id: `slot-inspect-${category}`,
                    type: 'button',
                    className: 'btn btn-ghost btn-sm',
                    'aria-label': `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
                    onClick: () => onInspectComponent(comp, category, `slot-inspect-${category}`),
                  },
                  createIcon('eye', 14),
                  s.inspectDetailBtn,
                )
              : null,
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
        createShopButtonsBar(comp, prefs.lang),
      ),
    ),
  );
}

/** TIER 4: Full-width Case showcase with embedded real-dimension 3D model and airflow */
function createCaseFinalTier({
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  lastChangedCategory,
  prefs,
  onOpenDrawer,
  onInspectComponent,
  onRemoveComponent,
}) {
  const s = getStrings(prefs.lang);
  const catInfo = s.categories.case || {
    label: 'Case',
    short: 'Case',
    pickPrompt: s.slotChooseCta('Case'),
    desc: '',
  };
  const promptText = catInfo.pickPrompt || s.slotChooseCta(catInfo.short);
  const triggerId = 'slot-trigger-case';
  const isActive = activeDrawerCategory === 'case';

  const evaluated = filterCompatibleOptions('case', build, db);
  const compatCount = evaluated.filter((o) => o.compatible).length;
  const totalCount = evaluated.length;

  const selectedId = build.case;
  const comp = selectedId ? componentsById.get(selectedId) : null;
  const severity = comp ? getPartIssueSeverity(comp.id, issues) : null;
  const snapIn = isCategoryJustAdded('case', lastChangedCategory, Boolean(comp));

  const cardClass = [
    'tier-case-card',
    comp ? 'tier-case-card--filled' : 'tier-case-card--empty',
    isActive ? 'tier-case-card--active' : '',
    severity ? `tier-case-card--${severity}` : '',
    snapIn ? 'slot-snap-in' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const cardChildren = [];

  if (!comp) {
    cardChildren.push(
      el(
        'button',
        {
          id: triggerId,
          type: 'button',
          className: `tier-case-empty-btn${isActive ? ' tier-case-empty-btn--active' : ''}`,
          onClick: () => onOpenDrawer('case', null, triggerId),
        },
        el(
          'div',
          { className: 'slot-empty-main' },
          createPartVisual(null, { size: 'lg', category: 'case', empty: true }),
          el(
            'div',
            { className: 'slot-empty-copy' },
            el('span', { className: 'slot-category-name' }, promptText),
            el('span', { className: 'slot-compat-count' }, s.slotCompatibleCount(compatCount, totalCount)),
          ),
        ),
        el('span', { className: 'slot-empty-cta' }, createIcon('plus', 14), s.drawerPickBtn),
      ),
    );
    const eduBox = createEduDescriptionBox(catInfo, prefs.showComponentDescriptions);
    if (eduBox) cardChildren.push(eduBox);
  } else {
    const specs = comp.specs || {};
    const priceText = formatOptionalPrice(comp.price_idr, prefs.priceMode, prefs.lang);
    const chips = [];

    const hasDims =
      typeof specs.height_mm === 'number' &&
      Number.isFinite(specs.height_mm) &&
      specs.height_mm > 0 &&
      typeof specs.width_mm === 'number' &&
      Number.isFinite(specs.width_mm) &&
      specs.width_mm > 0 &&
      typeof specs.depth_mm === 'number' &&
      Number.isFinite(specs.depth_mm) &&
      specs.depth_mm > 0;

    if (hasDims) {
      chips.push(s.caseDimensions(specs.height_mm, specs.width_mm, specs.depth_mm));
      const vol = calculateCaseVolumeLiters(comp);
      if (typeof vol === 'number') {
        chips.push(s.caseVolumeLiters(vol));
      }
    }

    if (specs.front_panel && s.caseFrontPanels?.[specs.front_panel]) {
      chips.push(s.caseFrontPanels[specs.front_panel]);
    }

    if (Array.isArray(specs.form_factors_supported) && specs.form_factors_supported.length > 0) {
      chips.push(specs.form_factors_supported.join('/'));
    }

    if (typeof specs.max_gpu_length_mm === 'number') {
      chips.push(s.pc3dClearanceGpu(specs.max_gpu_length_mm));
    }

    if (typeof specs.max_cooler_height_mm === 'number') {
      chips.push(s.pc3dClearanceCooler(specs.max_cooler_height_mm));
    }

    cardChildren.push(
      el(
        'div',
        { className: 'slot-filled-head' },
        el('span', { className: 'slot-cat-label' }, catInfo.short),
        createSlotStatusTag(severity, prefs.lang),
      ),
      el(
        'div',
        { className: 'tier-case-filled-body' },
        el(
          'div',
          { className: 'tier-case-identity' },
          createPartVisual(comp, {
            size: 'lg',
            category: 'case',
            onInspect: onInspectComponent,
            inspectAriaLabel: `${s.inspectDetailBtn} ${formatComponentTitle(comp)}`,
          }),
          el(
            'div',
            { className: 'slot-filled-info' },
            el('span', { className: 'slot-part-brand' }, comp.brand),
            el('h3', { className: 'tier-case-title' }, comp.name),
            chips.length > 0
              ? el(
                  'div',
                  { className: 'tier-case-chips' },
                  chips.map((txt) => el('span', { className: 'tier-case-chip' }, txt)),
                )
              : null,
            priceText ? el('div', { className: 'slot-price-strong' }, priceText) : null,
          ),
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
              onClick: () => onOpenDrawer('case', null, triggerId),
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
              onClick: () => onRemoveComponent('case'),
            },
            createIcon('trash', 14),
          ),
        ),
      ),
    );

    const eduBox = createEduDescriptionBox(catInfo, prefs.showComponentDescriptions);
    if (eduBox) cardChildren.push(eduBox);

    const shopBar = createShopButtonsBar(comp, prefs.lang);
    if (shopBar) cardChildren.push(shopBar);
  }

  const stageWrap = el('div', { className: 'tier-case-3d-wrap' });
  const cachedPc3d = getLoadedModule('pcModel3d');
  if (cachedPc3d && typeof cachedPc3d.createPcModel3d === 'function') {
    stageWrap.appendChild(
      cachedPc3d.createPcModel3d({
        build,
        db,
        componentsById,
        lang: prefs.lang,
        embedded: true,
      }),
    );
  } else {
    stageWrap.appendChild(
      createLazyStageSkeleton({
        title: s.lazyLoading3dTitle,
        subtitle: s.lazyLoading3dSub,
      }),
    );
    let triggered = false;
    const hydrateStage = () => {
      if (triggered) return;
      triggered = true;
      loadPcModel3d()
        .then((mod) => {
          if (!stageWrap.isConnected || !mod || typeof mod.createPcModel3d !== 'function') return;
          clearEl(stageWrap);
          stageWrap.appendChild(
            mod.createPcModel3d({
              build,
              db,
              componentsById,
              lang: prefs.lang,
              embedded: true,
            }),
          );
        })
        .catch(() => {
          if (!stageWrap.isConnected) return;
          clearEl(stageWrap);
          stageWrap.appendChild(
            createLazyErrorView({
              title: s.lazyLoadErrTitle,
              subtitle: s.lazyLoadErrDesc,
              retryLabel: s.lazyRetryBtn,
              compact: true,
              onRetry: () => {
                triggered = false;
                clearEl(stageWrap);
                stageWrap.appendChild(
                  createLazyStageSkeleton({
                    title: s.lazyLoading3dTitle,
                    subtitle: s.lazyLoading3dSub,
                  }),
                );
                hydrateStage();
              },
            }),
          );
        });
    };

    if (typeof IntersectionObserver === 'function') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            hydrateStage();
          }
        },
        { rootMargin: '240px 0px' },
      );
      observer.observe(stageWrap);
    } else {
      hydrateStage();
    }
  }

  cardChildren.push(stageWrap);

  return el(
    'section',
    {
      className: 'hardware-tier hardware-tier--case',
      'aria-labelledby': 'tier-4-heading',
      dataset: { slot: 'case', revealKey: 'builder-tier-4' },
    },
    el(
      'div',
      { className: 'tier-header' },
      el('h2', { id: 'tier-4-heading', className: 'tier-title' }, s.tier4Title),
    ),
    el(
      'article',
      {
        className: cardClass,
        'aria-label': comp ? `${catInfo.label}: ${formatComponentTitle(comp)}` : catInfo.label,
      },
      ...cardChildren,
    ),
  );
}

export function createBuildSheet({
  build,
  db,
  componentsById,
  issues,
  activeDrawerCategory,
  lastChangedCategory = null,
  purpose = 'gaming',
  prefs,
  onApplyPreset,
  onOpenPresetPicker,
  onOpenAutoBuilder,
  onOpenDrawer,
  onOpen3dViewer,
  onInspectComponent,
  onRemoveComponent,
  onRemoveStorage,
}) {
  const s = getStrings(prefs.lang);
  const fragment = document.createDocumentFragment();

  fragment.appendChild(
    createBuildHero({
      build,
      componentsById,
      issues,
      activeDrawerCategory,
      lastChangedCategory,
      purpose,
      prefs,
      onApplyPreset,
      onOpenPresetPicker,
      onOpenAutoBuilder,
      onOpenDrawer,
      onOpen3dViewer,
    }),
  );

  const common = {
    build,
    db,
    componentsById,
    issues,
    activeDrawerCategory,
    lastChangedCategory,
    prefs,
    onOpenDrawer,
    onInspectComponent,
    onRemoveComponent,
    onRemoveStorage,
  };

  const tier1 = el(
    'section',
    {
      className: 'hardware-tier hardware-tier--core',
      'aria-labelledby': 'tier-1-heading',
      dataset: { revealKey: 'builder-tier-1' },
    },
    el(
      'div',
      { className: 'tier-header' },
      el('h2', { id: 'tier-1-heading', className: 'tier-title' }, s.tier1Title),
    ),
    el(
      'ol',
      { className: 'tier-core-grid' },
      createCoreEngineSlot({ ...common, category: 'cpu' }),
      createCoreEngineSlot({ ...common, category: 'gpu' }),
    ),
  );

  const tier2 = el(
    'section',
    {
      className: 'hardware-tier hardware-tier--rack',
      'aria-labelledby': 'tier-2-heading',
      dataset: { revealKey: 'builder-tier-2' },
    },
    el(
      'div',
      { className: 'tier-header' },
      el('h2', { id: 'tier-2-heading', className: 'tier-title' }, s.tier2Title),
    ),
    el(
      'ol',
      { className: 'tier-rack-list' },
      createPlatformRackSlot({ ...common, category: 'motherboard' }),
      createPlatformRackSlot({ ...common, category: 'ram' }),
      createPlatformRackSlot({ ...common, category: 'storage' }),
    ),
  );

  const tier3 = el(
    'section',
    {
      className: 'hardware-tier hardware-tier--foundation',
      'aria-labelledby': 'tier-3-heading',
      dataset: { revealKey: 'builder-tier-3' },
    },
    el(
      'div',
      { className: 'tier-header' },
      el('h2', { id: 'tier-3-heading', className: 'tier-title' }, s.tier3Title),
    ),
    el(
      'ol',
      { className: 'tier-foundation-grid' },
      createFoundationSlot({ ...common, category: 'psu' }),
      createFoundationSlot({ ...common, category: 'cooler' }),
    ),
  );

  const tier4 = createCaseFinalTier(common);

  fragment.appendChild(el('div', { className: 'build-tiers' }, tier1, tier2, tier3, tier4));
  return fragment;
}
