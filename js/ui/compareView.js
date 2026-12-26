/**
 * Lazy-Loaded Side-by-Side Build Comparison Overlay (#advisor-root, aPart City v4.2).
 *
 * Uses pure js/logic/compare.js to diff any two builds (Current Active Build,
 * Saved Builds, or Curated Presets) across Price, 16-Game FPS, Power, Airflow,
 * Compatibility, and all 9 Setup Slots. Desktop 2-col diff / Mobile 375px stacked cards.
 */

import { FPS_RESOLUTIONS } from '../logic/fps.js';
import { compareBuilds } from '../logic/compare.js';
import { ONBOARDING_PRESETS } from './presets.js';
import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { formatComponentTitle, formatOptionalPrice, formatCompactIdr } from './format.js';
import { attachSegmentedThumb } from './effects.js';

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

function buildCompareOptions({ activeBuild, savedBuilds, lang }) {
  const s = getStrings(lang);
  const adv = s.advisor;
  const options = [
    {
      key: '__active__',
      label: adv.currentBuildOption,
      build: activeBuild,
    },
  ];

  for (const entry of savedBuilds || []) {
    if (!entry || !entry.name || !entry.build) continue;
    options.push({
      key: `saved:${entry.name}`,
      label: `${adv.savedGroupPrefix} ${entry.name}`,
      build: entry.build,
    });
  }

  for (const preset of ONBOARDING_PRESETS) {
    const title = preset.title[lang] || preset.title.id;
    options.push({
      key: `preset:${preset.id}`,
      label: `${adv.presetGroupPrefix} ${title}`,
      build: preset.build,
    });
  }

  return options;
}

function formatSignedIdr(deltaIdr, lang) {
  if (!deltaIdr) return '0';
  const sign = deltaIdr > 0 ? '+' : '-';
  return `${sign}${formatCompactIdr(Math.abs(deltaIdr), lang)}`;
}

function formatSignedNum(val, unit = '') {
  if (val === null || val === undefined) return '-';
  if (val === 0) return `0${unit ? ` ${unit}` : ''}`;
  const sign = val > 0 ? '+' : '';
  return `${sign}${val}${unit ? ` ${unit}` : ''}`;
}

export function renderCompareView(root, advisorState, callbacks) {
  if (!root) return;
  detachListeners();

  const wasOpen = root.childNodes.length > 0;
  if (!advisorState) {
    clearEl(root);
    if (wasOpen && lastTriggerId) {
      const target = document.getElementById(lastTriggerId) || document.getElementById('app-main');
      lastTriggerId = null;
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    }
    return;
  }

  if (advisorState.triggerId) lastTriggerId = advisorState.triggerId;
  clearEl(root);

  const {
    activeBuild,
    savedBuilds,
    db,
    prefs,
    onClose,
    onUpdateAdvisor,
    onLoadComparedBuild,
  } = callbacks;

  const s = getStrings(prefs.lang);
  const adv = s.advisor;
  const priceMode = prefs.priceMode === 'off' ? 'idr' : prefs.priceMode;
  const allOptions = buildCompareOptions({ activeBuild, savedBuilds, lang: prefs.lang });
  const optByKey = new Map(allOptions.map((o) => [o.key, o]));

  const defaultKeyA = optByKey.has(advisorState.buildAKey) ? advisorState.buildAKey : '__active__';
  const optAForDefault = optByKey.get(defaultKeyA) || allOptions[0];

  function resolveContrastingDefaultB() {
    if (optByKey.has(advisorState.buildBKey)) return advisorState.buildBKey;
    const candidates = [
      ...(savedBuilds && savedBuilds.length > 0 ? [`saved:${savedBuilds[0].name}`] : []),
      'preset:gaming-balanced',
      'preset:gaming-high',
      'preset:gaming-budget',
      'preset:editing-balanced',
      ...allOptions.map((o) => o.key),
    ];
    for (const key of candidates) {
      if (key === defaultKeyA || !optByKey.has(key)) continue;
      const cand = optByKey.get(key);
      if (
        cand &&
        optAForDefault &&
        compareBuilds(optAForDefault.build, cand.build, db, { resolution: '1080p', quality: 'high' })
          .summary.changedSlotCount > 0
      ) {
        return key;
      }
    }
    return allOptions[Math.min(1, allOptions.length - 1)]?.key || '__active__';
  }

  const defaultKeyB = resolveContrastingDefaultB();

  let curCfg = {
    buildAKey: defaultKeyA,
    buildBKey: defaultKeyB,
    resolution: FPS_RESOLUTIONS.includes(advisorState.resolution) ? advisorState.resolution : '1080p',
    changedOnly: Boolean(advisorState.changedOnly),
  };

  const diffMount = el('div', { id: 'compare-diff-mount' });

  const renderDiff = (cfg) => {
    clearEl(diffMount);
    const optA = optByKey.get(cfg.buildAKey) || allOptions[0];
    const optB = optByKey.get(cfg.buildBKey) || allOptions[Math.min(1, allOptions.length - 1)];
    const report = compareBuilds(optA.build, optB.build, db, {
      resolution: cfg.resolution,
      quality: 'high',
      lang: prefs.lang,
    });

    const notice =
      report.summary.changedSlotCount === 0
        ? el(
            'div',
            { className: 'advisor-banner advisor-banner--warning', role: 'status' },
            createIcon('info', 16),
            el('span', {}, adv.sameBuildsNote),
          )
        : null;

    const deltaToneClass = (delta, lowerIsBetter = false) => {
      if (!delta) return 'compare-kpi-delta';
      const positive = lowerIsBetter ? delta < 0 : delta > 0;
      return positive
        ? 'compare-kpi-delta compare-kpi-delta--ok'
        : 'compare-kpi-delta compare-kpi-delta--warning';
    };

    const kpiGrid = el(
      'div',
      { className: 'compare-kpi-grid' },
      el(
        'div',
        { className: 'compare-kpi-card' },
        el('span', { className: 'advisor-metric-label' }, adv.kpiPrice),
        el(
          'span',
          { className: deltaToneClass(report.price.deltaIdr, true) },
          formatSignedIdr(report.price.deltaIdr, prefs.lang),
        ),
        el(
          'div',
          { className: 'compare-kpi-values' },
          el('span', {}, `A: ${formatOptionalPrice(report.price.aIdr, priceMode, prefs.lang) || '-'}`),
          el('span', {}, `B: ${formatOptionalPrice(report.price.bIdr, priceMode, prefs.lang) || '-'}`),
        ),
        report.price.winner
          ? el('span', { className: 'advisor-metric-sub' }, adv.winnerLabel(report.price.winner))
          : null,
      ),
      el(
        'div',
        { className: 'compare-kpi-card' },
        el('span', { className: 'advisor-metric-label' }, `${adv.kpiFps} ${cfg.resolution.toUpperCase()}`),
        el(
          'span',
          { className: deltaToneClass(report.fps.deltaAvg, false) },
          formatSignedNum(report.fps.deltaAvg, 'FPS'),
        ),
        el(
          'div',
          { className: 'compare-kpi-values' },
          el('span', {}, `A: ${report.fps.readyA ? `${report.fps.avgA} FPS` : '-'}`),
          el('span', {}, `B: ${report.fps.readyB ? `${report.fps.avgB} FPS` : '-'}`),
        ),
        report.fps.winner
          ? el('span', { className: 'advisor-metric-sub' }, adv.winnerLabel(report.fps.winner))
          : null,
      ),
      el(
        'div',
        { className: 'compare-kpi-card' },
        el('span', { className: 'advisor-metric-label' }, adv.kpiPower),
        el(
          'span',
          { className: deltaToneClass(report.power.deltaWatts, true) },
          formatSignedNum(report.power.deltaWatts, 'W'),
        ),
        el(
          'div',
          { className: 'compare-kpi-values' },
          el('span', {}, `A: ${report.power.aWatts} W | PSU >= ${report.power.aRecPsu} W`),
          el('span', {}, `B: ${report.power.bWatts} W | PSU >= ${report.power.bRecPsu} W`),
        ),
      ),
      el(
        'div',
        { className: 'compare-kpi-card' },
        el('span', { className: 'advisor-metric-label' }, adv.kpiAirflow),
        el(
          'span',
          { className: deltaToneClass(report.airflow.deltaScore, false) },
          formatSignedNum(report.airflow.deltaScore, 'pts'),
        ),
        el(
          'div',
          { className: 'compare-kpi-values' },
          el('span', {}, `A: ${report.airflow.aScore ?? '-'}/100 | Err ${report.compatibility.aErrors}`),
          el('span', {}, `B: ${report.airflow.bScore ?? '-'}/100 | Err ${report.compatibility.bErrors}`),
        ),
      ),
    );

    const visibleSlots = cfg.changedOnly
      ? report.slots.filter((sl) => sl.changed)
      : report.slots.filter((sl) => sl.partsA.length > 0 || sl.partsB.length > 0 || sl.category !== 'monitor');

    const slotRows = visibleSlots.map((sl) => {
      const catInfo = s.categories[sl.category] || { short: sl.category };
      const textA =
        sl.partsA.length > 0
          ? sl.partsA.map((p) => formatComponentTitle(p)).join(' + ')
          : adv.slotEmptyText;
      const textB =
        sl.partsB.length > 0
          ? sl.partsB.map((p) => formatComponentTitle(p)).join(' + ')
          : adv.slotEmptyText;

      return el(
        'div',
        { className: sl.changed ? 'compare-diff-row compare-diff-row--changed' : 'compare-diff-row' },
        el('span', { className: 'advisor-part-cat' }, catInfo.short),
        el(
          'div',
          { className: 'compare-slot-cell' },
          el('span', { className: 'compare-slot-tag' }, adv.buildALabel),
          el('span', { className: 'advisor-part-name' }, textA),
          sl.priceAIdr > 0
            ? el('span', { className: 'advisor-part-price' }, formatOptionalPrice(sl.priceAIdr, priceMode, prefs.lang))
            : null,
        ),
        el(
          'div',
          { className: 'compare-slot-cell' },
          el('span', { className: 'compare-slot-tag' }, adv.buildBLabel),
          el('span', { className: 'advisor-part-name' }, textB),
          sl.priceBIdr > 0
            ? el('span', { className: 'advisor-part-price' }, formatOptionalPrice(sl.priceBIdr, priceMode, prefs.lang))
            : null,
        ),
      );
    });

    const diffSection = el(
      'section',
      { className: 'advisor-section-box' },
      el('h3', { className: 'advisor-section-title' }, adv.diffHeading),
      el('div', { className: 'compare-diff-list' }, ...slotRows),
    );

    const gamesSection =
      report.fps.games.length > 0
        ? el(
            'section',
            { className: 'advisor-section-box' },
            el('h3', { className: 'advisor-section-title' }, `${adv.gamesHeading} · ${cfg.resolution.toUpperCase()} High`),
            el(
              'div',
              { className: 'compare-games-grid' },
              ...report.fps.games.map((g) => {
                const deltaClass =
                  g.delta > 0
                    ? 'compare-delta-pos'
                    : g.delta < 0
                      ? 'compare-delta-neg'
                      : 'compare-delta-zero';
                return el(
                  'div',
                  { className: 'compare-game-row' },
                  el('span', { className: 'compare-game-title' }, g.title),
                  el(
                    'span',
                    { className: 'compare-game-nums' },
                    el('span', {}, `${g.fpsA} vs ${g.fpsB}`),
                    el('span', { className: deltaClass }, formatSignedNum(g.delta)),
                  ),
                );
              }),
            ),
          )
        : null;

    const footerActions = el(
      'div',
      { className: 'advisor-footer-actions' },
      cfg.buildAKey !== '__active__'
        ? el(
            'button',
            {
              id: 'btn-compare-use-a',
              type: 'button',
              className: 'btn btn-accent-outline btn-sm',
              onClick: () => onLoadComparedBuild(optA.label, optA.build),
            },
            adv.useBuildABtn,
          )
        : null,
      cfg.buildBKey !== '__active__'
        ? el(
            'button',
            {
              id: 'btn-compare-use-b',
              type: 'button',
              className: 'btn btn-primary btn-sm',
              onClick: () => onLoadComparedBuild(optB.label, optB.build),
            },
            adv.useBuildBBtn,
          )
        : null,
      el(
        'button',
        { type: 'button', className: 'btn btn-ghost btn-sm', onClick: onClose },
        adv.closeBtn,
      ),
    );

    diffMount.append(
      ...[notice, kpiGrid, diffSection, gamesSection, footerActions].filter(Boolean),
    );
  };

  const selectA = el(
    'select',
    {
      id: 'compare-select-a',
      className: 'select-control',
      onChange: (e) => {
        curCfg = { ...curCfg, buildAKey: e.target.value };
        onUpdateAdvisor({ buildAKey: curCfg.buildAKey });
        renderDiff(curCfg);
      },
    },
    ...allOptions.map((o) =>
      el('option', { value: o.key, selected: o.key === curCfg.buildAKey }, o.label),
    ),
  );

  const selectB = el(
    'select',
    {
      id: 'compare-select-b',
      className: 'select-control',
      onChange: (e) => {
        curCfg = { ...curCfg, buildBKey: e.target.value };
        onUpdateAdvisor({ buildBKey: curCfg.buildBKey });
        renderDiff(curCfg);
      },
    },
    ...allOptions.map((o) =>
      el('option', { value: o.key, selected: o.key === curCfg.buildBKey }, o.label),
    ),
  );

  let syncResThumb = () => {};
  const resButtons = FPS_RESOLUTIONS.map((resKey) =>
    el(
      'button',
      {
        id: `compare-res-${resKey}`,
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(resKey === curCfg.resolution),
        onClick: () => {
          curCfg = { ...curCfg, resolution: resKey };
          onUpdateAdvisor({ resolution: resKey });
          for (const btn of resButtons) {
            btn.setAttribute('aria-pressed', String(btn.id === `compare-res-${resKey}`));
          }
          syncResThumb();
          renderDiff(curCfg);
        },
      },
      resKey.toUpperCase(),
    ),
  );
  const resGroup = el(
    'div',
    { className: 'segmented-control', role: 'group', 'aria-label': adv.resolutionLabel },
    ...resButtons,
  );
  syncResThumb = attachSegmentedThumb(resGroup, resButtons);

  const changedOnlyCheckbox = el('input', {
    id: 'compare-changed-only',
    type: 'checkbox',
    checked: curCfg.changedOnly,
    onChange: (e) => {
      curCfg = { ...curCfg, changedOnly: Boolean(e.target.checked) };
      onUpdateAdvisor({ changedOnly: curCfg.changedOnly });
      renderDiff(curCfg);
    },
  });

  const closeBtn = el(
    'button',
    {
      id: 'btn-advisor-close',
      type: 'button',
      className: 'btn btn-ghost btn-icon btn-sm',
      'aria-label': adv.closeBtn,
      onClick: onClose,
    },
    createIcon('close', 18),
  );

  const controlsCard = el(
    'div',
    { className: 'advisor-controls-card' },
    el(
      'div',
      { className: 'compare-selectors-grid' },
      el(
        'div',
        { className: 'field-group' },
        el('label', { className: 'field-label', for: 'compare-select-a' }, adv.buildALabel),
        selectA,
      ),
      el(
        'div',
        { className: 'field-group' },
        el('label', { className: 'field-label', for: 'compare-select-b' }, adv.buildBLabel),
        selectB,
      ),
    ),
    el(
      'div',
      { className: 'advisor-toggle-row' },
      resGroup,
      el('label', { className: 'checkbox-row', for: 'compare-changed-only' }, changedOnlyCheckbox, adv.changedOnlyToggle),
    ),
  );

  renderDiff(curCfg);

  const sheet = el(
    'div',
    {
      className: 'overlay-tab-sheet overlay-tab-sheet--compare',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'advisor-dialog-title',
    },
    el(
      'div',
      { className: 'overlay-tab-header' },
      el(
        'div',
        { className: 'overlay-tab-title-wrap' },
        createIcon('compare', 20),
        el(
          'div',
          { className: 'overlay-tab-title-copy' },
          el('h2', { id: 'advisor-dialog-title', className: 'overlay-tab-title' }, adv.compareTitle),
          el('p', { className: 'overlay-tab-sub' }, adv.compareSub),
        ),
      ),
      closeBtn,
    ),
    el('div', { className: 'overlay-tab-body' }, controlsCard, diffMount),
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
    if (document.querySelector('#modal-root .modal-dialog')) return;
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
