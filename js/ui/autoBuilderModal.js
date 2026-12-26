/**
 * Lazy-Loaded Budget-First Auto-Builder Overlay (#advisor-root, aPart City v4.1).
 *
 * Calls pure js/logic/autoBuilder.js at 0ms offline, renders live preview of parts,
 * rationale, FPS, power, and airflow, and hands final build selection to Safeguard 1.
 */

import { SETUP_CATEGORIES } from '../logic/constants.js';
import {
  AUTO_BUILD_PURPOSES,
  QUICK_BUDGET_PRESETS_IDR,
  generateBudgetBuild,
} from '../logic/autoBuilder.js';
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

function formatBudgetChip(idr, lang) {
  const mil = Math.round(idr / 1_000_000);
  return lang === 'en' ? `${mil}M` : `${mil} Jt`;
}

export function renderAutoBuilderModal(root, advisorState, callbacks) {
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
    db,
    componentsById,
    prefs,
    onClose,
    onUpdateAdvisor,
    onEnsureMonitors,
    onApplyAutoBuild,
  } = callbacks;

  const s = getStrings(prefs.lang);
  const adv = s.advisor;
  const priceMode = prefs.priceMode === 'off' ? 'idr' : prefs.priceMode;

  const budgetIdr = typeof advisorState.budgetIdr === 'number' && advisorState.budgetIdr > 0
    ? advisorState.budgetIdr
    : 15_000_000;
  const purpose = AUTO_BUILD_PURPOSES.includes(advisorState.purpose) ? advisorState.purpose : 'gaming';
  const includeMonitor = Boolean(advisorState.includeMonitor);
  const preferCompact = Boolean(advisorState.preferCompact);

  const previewMount = el('div', { id: 'autobuilder-preview-mount' });
  let latestResult = null;

  const renderPreview = (nextCfg) => {
    clearEl(previewMount);
    const result = generateBudgetBuild({ ...nextCfg, lang: prefs.lang }, db);
    latestResult = result;

    if (!result.ok) {
      previewMount.appendChild(
        el('div', { className: 'empty-state' }, s.drawerEmptyCatalog),
      );
      return;
    }

    const totalFormatted = formatOptionalPrice(result.totalIdr, priceMode, prefs.lang) || '-';
    const statusBanner = result.withinBudget
      ? el(
          'div',
          { className: 'advisor-banner advisor-banner--ok', role: 'status' },
          createIcon('check', 16),
          el('span', {}, adv.withinBudgetMsg(formatCompactIdr(result.remainingIdr, prefs.lang))),
        )
      : el(
          'div',
          { className: 'advisor-banner advisor-banner--warning', role: 'alert' },
          createIcon('warning', 16),
          el(
            'span',
            {},
            adv.underMinMsg(
              formatCompactIdr(result.minBudgetIdr, prefs.lang),
              formatCompactIdr(result.shortfallIdr, prefs.lang),
            ),
          ),
        );

    const afLabel = result.airflow?.rating && s.airflowRatings?.[result.airflow.rating]
      ? s.airflowRatings[result.airflow.rating]
      : '-';

    const metricsGrid = el(
      'div',
      { className: 'advisor-metrics-grid' },
      el(
        'div',
        { className: 'advisor-metric-card' },
        el('span', { className: 'advisor-metric-label' }, adv.metricTotal),
        el('span', { className: 'advisor-metric-value' }, totalFormatted),
        el('span', { className: 'advisor-metric-sub' }, result.includeMonitor ? 'PC + Monitor' : 'PC'),
      ),
      el(
        'div',
        { className: 'advisor-metric-card' },
        el('span', { className: 'advisor-metric-label' }, adv.metricFps),
        el('span', { className: 'advisor-metric-value' }, result.fps.ready ? `${result.fps.averageFps} FPS` : '-'),
        el('span', { className: 'advisor-metric-sub' }, `${result.targetResolution.toUpperCase()} High`),
      ),
      el(
        'div',
        { className: 'advisor-metric-card' },
        el('span', { className: 'advisor-metric-label' }, adv.metricPower),
        el('span', { className: 'advisor-metric-value' }, `${result.power.estimated_w} W`),
        el('span', { className: 'advisor-metric-sub' }, `PSU >= ${result.power.recommended_psu_w} W`),
      ),
      el(
        'div',
        { className: 'advisor-metric-card' },
        el('span', { className: 'advisor-metric-label' }, adv.metricAirflow),
        el('span', { className: 'advisor-metric-value' }, result.airflow?.hasCase ? `${result.airflow.score}/100` : '-'),
        el('span', { className: 'advisor-metric-sub' }, afLabel),
      ),
    );

    const partRows = [];
    for (const cat of SETUP_CATEGORIES) {
      const ids =
        cat === 'storage'
          ? Array.isArray(result.build.storage)
            ? result.build.storage
            : []
          : result.build[cat]
            ? [result.build[cat]]
            : [];
      for (const id of ids) {
        const comp = componentsById.get(id);
        if (!comp) continue;
        const catInfo = s.categories[cat] || { short: cat };
        partRows.push(
          el(
            'li',
            { className: 'advisor-part-row' },
            el(
              'div',
              { className: 'advisor-part-main' },
              el('span', { className: 'advisor-part-cat' }, catInfo.short),
              el('span', { className: 'advisor-part-name' }, formatComponentTitle(comp)),
            ),
            el(
              'span',
              { className: 'advisor-part-price' },
              formatOptionalPrice(comp.price_idr, priceMode, prefs.lang) || '-',
            ),
          ),
        );
      }
    }

    const rationaleItems = result.rationale.map((r) => {
      const fn = adv.rationale?.[r.key];
      const text = typeof fn === 'function' ? fn(r.params || {}) : '';
      if (!text) return null;
      return el('li', { className: 'advisor-rationale-item' }, createIcon('check', 14), el('span', {}, text));
    });

    const split = el(
      'div',
      { className: 'advisor-split-layout' },
      el(
        'section',
        { className: 'advisor-section-box' },
        el('h3', { className: 'advisor-section-title' }, adv.partsHeading),
        el('ul', { className: 'advisor-parts-list' }, ...partRows),
      ),
      el(
        'section',
        { className: 'advisor-section-box' },
        el('h3', { className: 'advisor-section-title' }, adv.whyHeading),
        el('ul', { className: 'advisor-rationale-list' }, ...rationaleItems),
      ),
    );

    const footerActions = el(
      'div',
      { className: 'advisor-footer-actions' },
      el(
        'button',
        { type: 'button', className: 'btn btn-ghost', onClick: onClose },
        adv.closeBtn,
      ),
      el(
        'button',
        {
          id: 'btn-autobuilder-apply',
          type: 'button',
          className: 'btn btn-primary',
          onClick: () => {
            if (latestResult && latestResult.ok) {
              onApplyAutoBuild(latestResult);
            }
          },
        },
        createIcon('sliders', 15),
        adv.useBuildBtn,
      ),
    );

    previewMount.append(
      ...[statusBanner, metricsGrid, split, footerActions].filter(Boolean),
    );
  };

  let curCfg = { budgetIdr, purpose, includeMonitor, preferCompact };

  const budgetPreviewEl = el(
    'span',
    { id: 'autobuilder-budget-preview', className: 'advisor-budget-preview', 'aria-live': 'polite' },
    formatOptionalPrice(budgetIdr, 'idr', prefs.lang) || '',
  );

  const budgetInput = el('input', {
    id: 'autobuilder-budget-input',
    type: 'number',
    className: 'input-control',
    min: '4000000',
    max: '250000000',
    step: '500000',
    value: String(budgetIdr),
    'aria-label': adv.budgetInputAria,
    onInput: (e) => {
      const parsed = Number(e.target.value);
      if (Number.isFinite(parsed) && parsed > 0) {
        budgetPreviewEl.textContent = formatOptionalPrice(Math.round(parsed), 'idr', prefs.lang) || '';
      }
      if (Number.isFinite(parsed) && parsed >= 1_000_000) {
        curCfg = { ...curCfg, budgetIdr: Math.round(parsed) };
        onUpdateAdvisor({ budgetIdr: curCfg.budgetIdr });
        for (const btn of budgetChips) {
          btn.setAttribute('aria-pressed', String(Number(btn.dataset.budget) === curCfg.budgetIdr));
        }
        renderPreview(curCfg);
      }
    },
  });

  const budgetChips = QUICK_BUDGET_PRESETS_IDR.map((amt) =>
    el(
      'button',
      {
        id: `autobuilder-chip-${Math.round(amt / 1_000_000)}m`,
        type: 'button',
        className: 'filter-chip-btn',
        dataset: { budget: String(amt) },
        'aria-pressed': String(amt === budgetIdr),
        onClick: () => {
          curCfg = { ...curCfg, budgetIdr: amt };
          budgetInput.value = String(amt);
          budgetPreviewEl.textContent = formatOptionalPrice(amt, 'idr', prefs.lang) || '';
          onUpdateAdvisor({ budgetIdr: amt });
          for (const btn of budgetChips) {
            btn.setAttribute('aria-pressed', String(Number(btn.dataset.budget) === amt));
          }
          renderPreview(curCfg);
        },
      },
      formatBudgetChip(amt, prefs.lang),
    ),
  );

  let syncPurposeThumb = () => {};
  const purposeButtons = AUTO_BUILD_PURPOSES.map((pKey) => {
    const label = s.onboarding?.purposes?.[pKey]?.title || pKey;
    return el(
      'button',
      {
        id: `autobuilder-purpose-${pKey}`,
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(pKey === purpose),
        onClick: () => {
          curCfg = { ...curCfg, purpose: pKey };
          onUpdateAdvisor({ purpose: pKey });
          for (const btn of purposeButtons) {
            btn.setAttribute('aria-pressed', String(btn.id === `autobuilder-purpose-${pKey}`));
          }
          syncPurposeThumb();
          renderPreview(curCfg);
        },
      },
      label,
    );
  });
  const purposeGroup = el(
    'div',
    { className: 'segmented-control', role: 'group', 'aria-label': adv.purposeLabel },
    ...purposeButtons,
  );
  syncPurposeThumb = attachSegmentedThumb(purposeGroup, purposeButtons);

  const monitorCheckbox = el('input', {
    id: 'autobuilder-include-monitor',
    type: 'checkbox',
    checked: includeMonitor,
    onChange: async (e) => {
      const checked = Boolean(e.target.checked);
      curCfg = { ...curCfg, includeMonitor: checked };
      onUpdateAdvisor({ includeMonitor: checked });
      if (checked && typeof onEnsureMonitors === 'function') {
        const rerendered = await onEnsureMonitors();
        if (!rerendered) renderPreview(curCfg);
      } else {
        renderPreview(curCfg);
      }
    },
  });

  const compactCheckbox = el('input', {
    id: 'autobuilder-prefer-compact',
    type: 'checkbox',
    checked: preferCompact,
    onChange: (e) => {
      curCfg = { ...curCfg, preferCompact: Boolean(e.target.checked) };
      onUpdateAdvisor({ preferCompact: curCfg.preferCompact });
      renderPreview(curCfg);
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
      { className: 'advisor-row' },
      el('label', { className: 'field-label', for: 'autobuilder-budget-input' }, adv.budgetLabel),
      el('div', { className: 'chip-filter-bar', role: 'group', 'aria-label': adv.budgetLabel }, ...budgetChips),
      el('div', { className: 'advisor-budget-input-row' }, budgetInput, budgetPreviewEl),
    ),
    el(
      'div',
      { className: 'advisor-row' },
      el('span', { className: 'field-label' }, adv.purposeLabel),
      purposeGroup,
    ),
    el(
      'div',
      { className: 'advisor-toggle-row' },
      el('label', { className: 'checkbox-row', for: 'autobuilder-include-monitor' }, monitorCheckbox, adv.includeMonitorLabel),
      el('label', { className: 'checkbox-row', for: 'autobuilder-prefer-compact' }, compactCheckbox, adv.preferCompactLabel),
    ),
  );

  renderPreview(curCfg);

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
        createIcon('sliders', 20),
        el(
          'div',
          { className: 'overlay-tab-title-copy' },
          el('h2', { id: 'advisor-dialog-title', className: 'overlay-tab-title' }, adv.autoTitle),
          el('p', { className: 'overlay-tab-sub' }, adv.autoSub),
        ),
      ),
      closeBtn,
    ),
    el('div', { className: 'overlay-tab-body' }, controlsCard, previewMount),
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
