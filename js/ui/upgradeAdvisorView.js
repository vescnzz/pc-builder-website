/**
 * Lazy-Loaded Smart Upgrade Advisor Overlay (#advisor-root, aPart City v4.2).
 *
 * Evaluates single-part & paired (GPU + PSU) compatible upgrades using pure
 * js/logic/upgradeAdvisor.js, showing visual before/after FPS diff bars,
 * bottleneck shifts, and 1-click Apply Upgrade (with undoable toast).
 */

import { FPS_RESOLUTIONS } from '../logic/fps.js';
import { AUTO_BUILD_PURPOSES } from '../logic/autoBuilder.js';
import { QUICK_UPGRADE_BUDGETS_IDR, recommendUpgrades } from '../logic/upgradeAdvisor.js';
import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { formatComponentTitle, formatOptionalPrice } from './format.js';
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

function formatBudgetChip(idr, lang) {
  const mil = Math.round(idr / 1_000_000);
  return lang === 'en' ? `${mil}M` : `${mil} Jt`;
}

function formatBottleneckLabel(key, lang) {
  if (key === 'gpu-bound') return lang === 'en' ? 'GPU-limited' : 'Batas GPU';
  if (key === 'cpu-bound') return lang === 'en' ? 'CPU-limited' : 'Batas CPU';
  return lang === 'en' ? 'Balanced' : 'Seimbang';
}

export function renderUpgradeAdvisorView(root, advisorState, callbacks) {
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
    build,
    db,
    componentsById,
    prefs,
    onClose,
    onUpdateAdvisor,
    onApplyUpgrade,
  } = callbacks;

  const s = getStrings(prefs.lang);
  const adv = s.advisor;
  const priceMode = prefs.priceMode === 'off' ? 'idr' : prefs.priceMode;

  const upgradeBudgetIdr =
    typeof advisorState.upgradeBudgetIdr === 'number' && advisorState.upgradeBudgetIdr > 0
      ? advisorState.upgradeBudgetIdr
      : 7_000_000;
  const resolution = FPS_RESOLUTIONS.includes(advisorState.resolution) ? advisorState.resolution : '1080p';
  const purpose = AUTO_BUILD_PURPOSES.includes(advisorState.purpose) ? advisorState.purpose : 'gaming';

  const resultsMount = el('div', { id: 'upgrade-results-mount' });

  const renderResults = (cfg) => {
    clearEl(resultsMount);
    const report = recommendUpgrades(
      {
        build,
        upgradeBudgetIdr: cfg.upgradeBudgetIdr,
        resolution: cfg.resolution,
        quality: 'high',
        purpose: cfg.purpose,
        maxResults: 3,
        lang: prefs.lang,
      },
      db,
    );

    if (!report.ready) {
      resultsMount.appendChild(
        el(
          'div',
          { className: 'empty-state' },
          el('h3', { className: 'advisor-section-title' }, adv.emptyBuildTitle),
          el('p', { className: 'metric-sub' }, adv.emptyBuildDesc),
        ),
      );
      return;
    }

    const cpuComp = build.cpu ? componentsById.get(build.cpu) : null;
    const gpuComp = build.gpu ? componentsById.get(build.gpu) : null;
    const baseAvg = report.baseline.fps.ready ? report.baseline.fps.averageFps : 0;

    const baselineStrip = el(
      'div',
      { className: 'upgrade-baseline-strip' },
      el(
        'div',
        { className: 'advisor-part-main' },
        el('span', { className: 'advisor-metric-label' }, adv.baselineHeading),
        el(
          'span',
          { className: 'advisor-part-name' },
          [
            cpuComp ? formatComponentTitle(cpuComp) : null,
            gpuComp ? formatComponentTitle(gpuComp) : null,
          ]
            .filter(Boolean)
            .join(' + ') || '-',
        ),
      ),
      el(
        'div',
        { className: 'upgrade-rank-group' },
        el('span', { className: 'status-tag mono' }, `${baseAvg} FPS`),
        el('span', { className: 'status-tag' }, formatBottleneckLabel(report.baseline.bottleneck, prefs.lang)),
        el('span', { className: 'status-tag mono' }, `${report.baseline.power.estimated_w} W`),
      ),
    );

    if (report.recommendations.length === 0) {
      resultsMount.append(
        baselineStrip,
        el(
          'div',
          { className: 'empty-state' },
          el('h3', { className: 'advisor-section-title' }, adv.noUpgradeTitle),
          el('p', { className: 'metric-sub' }, adv.noUpgradeDesc),
        ),
      );
      return;
    }

    const maxFpsScale = Math.max(
      120,
      ...report.recommendations.map((r) => Math.max(r.fpsBefore, r.fpsAfter)),
    );

    const cards = report.recommendations.map((rec) => {
      const swapRows = rec.changes.map((chg) => {
        const catInfo = s.categories[chg.category] || { short: chg.category };
        const fromComp = chg.fromId ? componentsById.get(chg.fromId) : null;
        const toComp = componentsById.get(chg.toId);
        return el(
          'li',
          { className: 'upgrade-swap-row' },
          el('span', { className: 'advisor-part-cat' }, catInfo.short),
          fromComp ? el('span', { className: 'upgrade-swap-from' }, formatComponentTitle(fromComp)) : null,
          fromComp ? el('span', { className: 'metric-sub' }, '->') : null,
          el('span', { className: 'upgrade-swap-to' }, toComp ? formatComponentTitle(toComp) : chg.toId),
        );
      });

      const reasonFn = adv.upgradeReasons?.[rec.reasonKey];
      const reasonText = typeof reasonFn === 'function' ? reasonFn(rec.reasonParams || {}) : '';
      const beforePct = Math.min(100, Math.round((rec.fpsBefore / maxFpsScale) * 100));
      const afterPct = Math.min(100, Math.round((rec.fpsAfter / maxFpsScale) * 100));

      const beforeBar = el('div', { className: 'upgrade-bar-fill--before' });
      beforeBar.style.width = `${beforePct}%`;
      const afterBar = el('div', { className: 'upgrade-bar-fill--after' });
      afterBar.style.width = `${afterPct}%`;

      return el(
        'article',
        {
          className: rec.rank === 1 ? 'upgrade-card upgrade-card--top' : 'upgrade-card',
          dataset: { upgradeId: rec.id },
        },
        el(
          'div',
          { className: 'upgrade-card-head' },
          el(
            'div',
            { className: 'upgrade-rank-group' },
            el('span', { className: 'upgrade-rank-pill' }, adv.rankTag(rec.rank)),
            rec.kind === 'paired'
              ? el(
                  'span',
                  { className: 'status-tag status-tag--accent' },
                  createIcon('trendingUp', 12),
                  rec.categories.includes('cpu') ? adv.pairedCpuPsuTag : adv.pairedPsuTag,
                )
              : null,
          ),
          el('span', { className: 'upgrade-cost-readout' }, formatOptionalPrice(rec.costIdr, priceMode, prefs.lang) || '-'),
        ),
        el('ul', { className: 'upgrade-swap-list' }, ...swapRows),
        rec.fpsDelta > 0
          ? el(
              'div',
              { className: 'upgrade-fps-diff' },
              el(
                'div',
                { className: 'upgrade-fps-head' },
                el('span', {}, adv.fpsBeforeAfter(rec.fpsBefore, rec.fpsAfter)),
                el('span', { className: 'upgrade-fps-gain' }, adv.fpsGainLabel(rec.fpsDelta, rec.fpsDeltaPct)),
              ),
              el(
                'div',
                { className: 'upgrade-bar-pair', 'aria-hidden': 'true' },
                el('div', { className: 'upgrade-bar-track' }, beforeBar),
                el('div', { className: 'upgrade-bar-track' }, afterBar),
              ),
              el(
                'div',
                { className: 'upgrade-fps-head' },
                el('span', { className: 'metric-sub' }, adv.fpsEfficiency(rec.fpsPerMillion)),
                el(
                  'span',
                  { className: 'metric-sub' },
                  adv.bottleneckShift(
                    formatBottleneckLabel(rec.bottleneckBefore, prefs.lang),
                    formatBottleneckLabel(rec.bottleneckAfter, prefs.lang),
                  ),
                ),
              ),
            )
          : null,
        reasonText ? el('p', { className: 'metric-sub' }, reasonText) : null,
        rec.warnings.length > 0
          ? el(
              'div',
              { className: 'advisor-banner advisor-banner--warning', role: 'status' },
              createIcon('warning', 14),
              el('span', {}, rec.warnings[0]),
            )
          : null,
        el(
          'div',
          { className: 'upgrade-card-foot' },
          el('span', { className: 'metric-sub mono' }, `${cfg.resolution.toUpperCase()} High`),
          el(
            'button',
            {
              id: `btn-apply-upgrade-${rec.rank}`,
              type: 'button',
              className: rec.rank === 1 ? 'btn btn-primary btn-sm' : 'btn btn-accent-outline btn-sm',
              onClick: () => onApplyUpgrade(rec),
            },
            createIcon('trendingUp', 14),
            adv.applyUpgradeBtn,
          ),
        ),
      );
    });

    resultsMount.append(baselineStrip, el('div', { className: 'upgrade-cards-list' }, ...cards));
  };

  let curCfg = { upgradeBudgetIdr, resolution, purpose };

  const budgetPreviewEl = el(
    'span',
    { id: 'upgrade-budget-preview', className: 'advisor-budget-preview', 'aria-live': 'polite' },
    formatOptionalPrice(upgradeBudgetIdr, 'idr', prefs.lang) || '',
  );

  const budgetInput = el('input', {
    id: 'upgrade-budget-input',
    type: 'number',
    className: 'input-control',
    min: '500000',
    max: '150000000',
    step: '500000',
    value: String(upgradeBudgetIdr),
    'aria-label': adv.budgetInputAria,
    onInput: (e) => {
      const val = Number(e.target.value);
      if (Number.isFinite(val) && val > 0) {
        budgetPreviewEl.textContent = formatOptionalPrice(Math.round(val), 'idr', prefs.lang) || '';
      }
      if (Number.isFinite(val) && val >= 500_000) {
        curCfg = { ...curCfg, upgradeBudgetIdr: Math.round(val) };
        onUpdateAdvisor({ upgradeBudgetIdr: curCfg.upgradeBudgetIdr });
        for (const btn of budgetChips) {
          btn.setAttribute('aria-pressed', String(Number(btn.dataset.budget) === curCfg.upgradeBudgetIdr));
        }
        renderResults(curCfg);
      }
    },
  });

  const budgetChips = QUICK_UPGRADE_BUDGETS_IDR.map((amt) =>
    el(
      'button',
      {
        id: `upgrade-chip-${Math.round(amt / 1_000_000)}m`,
        type: 'button',
        className: 'filter-chip-btn',
        dataset: { budget: String(amt) },
        'aria-pressed': String(amt === upgradeBudgetIdr),
        onClick: () => {
          curCfg = { ...curCfg, upgradeBudgetIdr: amt };
          budgetInput.value = String(amt);
          budgetPreviewEl.textContent = formatOptionalPrice(amt, 'idr', prefs.lang) || '';
          onUpdateAdvisor({ upgradeBudgetIdr: amt });
          for (const btn of budgetChips) {
            btn.setAttribute('aria-pressed', String(Number(btn.dataset.budget) === amt));
          }
          renderResults(curCfg);
        },
      },
      formatBudgetChip(amt, prefs.lang),
    ),
  );

  let syncResThumb = () => {};
  const resButtons = FPS_RESOLUTIONS.map((resKey) =>
    el(
      'button',
      {
        id: `upgrade-res-${resKey}`,
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(resKey === resolution),
        onClick: () => {
          curCfg = { ...curCfg, resolution: resKey };
          onUpdateAdvisor({ resolution: resKey });
          for (const btn of resButtons) {
            btn.setAttribute('aria-pressed', String(btn.id === `upgrade-res-${resKey}`));
          }
          syncResThumb();
          renderResults(curCfg);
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

  let syncPurposeThumb = () => {};
  const purposeButtons = AUTO_BUILD_PURPOSES.map((pKey) =>
    el(
      'button',
      {
        id: `upgrade-purpose-${pKey}`,
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(pKey === purpose),
        onClick: () => {
          curCfg = { ...curCfg, purpose: pKey };
          onUpdateAdvisor({ purpose: pKey });
          for (const btn of purposeButtons) {
            btn.setAttribute('aria-pressed', String(btn.id === `upgrade-purpose-${pKey}`));
          }
          syncPurposeThumb();
          renderResults(curCfg);
        },
      },
      s.onboarding?.purposes?.[pKey]?.title || pKey,
    ),
  );
  const purposeGroup = el(
    'div',
    { className: 'segmented-control', role: 'group', 'aria-label': adv.purposeLabel },
    ...purposeButtons,
  );
  syncPurposeThumb = attachSegmentedThumb(purposeGroup, purposeButtons);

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
      { className: 'advisor-row' },
      el('label', { className: 'field-label', for: 'upgrade-budget-input' }, adv.upgradeBudgetLabel),
      el('div', { className: 'chip-filter-bar', role: 'group', 'aria-label': adv.upgradeBudgetLabel }, ...budgetChips),
      el('div', { className: 'advisor-budget-input-row' }, budgetInput, budgetPreviewEl),
    ),
    el(
      'div',
      { className: 'advisor-row-grid' },
      el(
        'div',
        { className: 'advisor-row' },
        el('span', { className: 'field-label' }, adv.resolutionLabel),
        resGroup,
      ),
      el(
        'div',
        { className: 'advisor-row' },
        el('span', { className: 'field-label' }, adv.purposeLabel),
        purposeGroup,
      ),
    ),
  );

  renderResults(curCfg);

  const sheet = el(
    'div',
    {
      className: 'overlay-tab-sheet overlay-tab-sheet--advisor',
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
        createIcon('trendingUp', 20),
        el(
          'div',
          { className: 'overlay-tab-title-copy' },
          el('h2', { id: 'advisor-dialog-title', className: 'overlay-tab-title' }, adv.upgradeTitle),
          el('p', { className: 'overlay-tab-sub' }, adv.upgradeSub),
        ),
      ),
      closeBtn,
    ),
    el('div', { className: 'overlay-tab-body' }, controlsCard, resultsMount),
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
