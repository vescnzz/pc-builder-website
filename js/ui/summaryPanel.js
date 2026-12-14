/**
 * Panel Ringkasan & Telemetri Build yang selalu terlihat (sticky desktop + bar ringkas mobile).
 *
 * Fitur v1.3:
 * - Estimasi Total (Pasar Indonesia) + Kisaran Tokopedia/Shopee (±6%) dengan label jujur
 *   "Estimasi referensi, bukan harga live" saat priceMode !== 'off'.
 * - Progres slot (X/8), PSU Wattage Headroom Telemetry Bar visual (label "Perkiraan kasar"),
 *   daftar masalah kompatibilitas (teks + ikon SVG), dan tombol aksi.
 * - Seluruh issue & estimasi daya datang langsung dari checkCompatibility() dan estimatePower().
 */

import { CATEGORIES } from '../logic/constants.js';
import { el, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { calculateBuildPriceStats } from './format.js';

export function countBuildSelection(build) {
  const safe = build && typeof build === 'object' ? build : {};
  let filledCategories = 0;
  let totalItems = 0;
  for (const cat of CATEGORIES) {
    if (cat === 'storage') {
      const len = Array.isArray(safe.storage) ? safe.storage.length : 0;
      if (len > 0) filledCategories += 1;
      totalItems += len;
    } else if (safe[cat]) {
      filledCategories += 1;
      totalItems += 1;
    }
  }
  const hasMonitor = Boolean(typeof safe.monitor === 'string' && safe.monitor.trim());
  if (hasMonitor) {
    totalItems += 1;
  }
  return { filledCategories, totalItems, hasMonitor };
}

export function createMobileSummaryBar({ build, componentsById, issues, power, prefs }) {
  const s = getStrings(prefs.lang);
  const { filledCategories } = countBuildSelection(build);
  const priceStats = calculateBuildPriceStats(build, componentsById, prefs.priceMode, prefs.lang);
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  let statusTag;
  if (errorCount > 0) {
    statusTag = el('span', { className: 'status-tag status-tag--error' }, createIcon('error', 13), `${errorCount} ${s.statusError}`);
  } else if (warningCount > 0) {
    statusTag = el('span', { className: 'status-tag status-tag--warning' }, createIcon('warning', 13), `${warningCount} ${s.statusWarning}`);
  } else {
    statusTag = el('span', { className: 'status-tag status-tag--ok' }, createIcon('check', 13), s.statusCompatible);
  }

  return el(
    'div',
    { className: 'mobile-summary-bar', 'aria-label': s.summaryTitle },
    el(
      'div',
      { className: 'mobile-summary-stats' },
      el(
        'span',
        { className: 'mobile-summary-count mono' },
        priceStats.visible && priceStats.hasPrices
          ? priceStats.formattedTotal
          : s.mobileProgress(filledCategories, CATEGORIES.length),
      ),
      el('span', { className: 'metric-sub mono' }, s.mobilePower(power.estimated_w, power.recommended_psu_w)),
      statusTag,
    ),
    el('a', { href: '#build-summary-panel', className: 'btn btn-accent-outline btn-sm' }, s.summaryJumpBtn),
  );
}

export function createSummaryPanel({
  build,
  componentsById,
  issues,
  power,
  savedCount,
  prefs,
  lastUpdated = null,
  prevPsuLoadPct = null,
  reducedMotion = false,
  onOpenSaveModal,
  onCopyLink,
  onOpenResetModal,
  onOpenUpgradeAdvisor,
  onOpenCompareBuilds,
}) {
  const s = getStrings(prefs.lang);
  const { filledCategories, totalItems } = countBuildSelection(build);
  const priceStats = calculateBuildPriceStats(build, componentsById, prefs.priceMode, prefs.lang);

  const sortedIssues = [...issues].sort((a, b) => {
    if (a.severity === b.severity) return 0;
    return a.severity === 'error' ? -1 : 1;
  });

  const errorCount = sortedIssues.filter((i) => i.severity === 'error').length;
  const warningCount = sortedIssues.filter((i) => i.severity === 'warning').length;

  let headerStatusTag;
  if (totalItems === 0) {
    headerStatusTag = el('span', { className: 'status-tag' }, createIcon('info', 13), s.statusEmpty);
  } else if (errorCount > 0) {
    headerStatusTag = el('span', { className: 'status-tag status-tag--error' }, createIcon('error', 13), `${errorCount} ${s.statusError}`);
  } else if (warningCount > 0) {
    headerStatusTag = el('span', { className: 'status-tag status-tag--warning' }, createIcon('warning', 13), `${warningCount} ${s.statusWarning}`);
  } else {
    headerStatusTag = el('span', { className: 'status-tag status-tag--ok' }, createIcon('check', 13), s.statusCompatible);
  }

  // Blok Estimasi Total Harga (tampil bila priceMode !== 'off', tanpa teks disclaimer panjang)
  const priceSection = priceStats.visible
    ? el(
        'section',
        { className: 'summary-price-panel', 'aria-labelledby': 'summary-price-heading' },
        el(
          'div',
          { className: 'summary-price-head' },
          el('span', { id: 'summary-price-heading' }, s.priceTotalLabel),
        ),
        el(
          'div',
          { className: 'summary-price-total tabular-nums' },
          priceStats.hasPrices ? priceStats.formattedTotal : priceStats.formattedTotal || '-',
        ),
        priceStats.formattedRange
          ? el('div', { className: 'summary-price-range' }, priceStats.formattedRange)
          : null,
      )
    : null;

  // Telemetri PSU Wattage Headroom Bar
  const selectedPsu = build.psu ? componentsById.get(build.psu) : null;
  const selectedPsuWatts =
    selectedPsu && typeof selectedPsu.specs?.wattage === 'number' ? selectedPsu.specs.wattage : 0;
  const capacityBase = selectedPsuWatts > 0 ? selectedPsuWatts : power.recommended_psu_w;
  const loadPct =
    power.estimated_w > 0 && capacityBase > 0
      ? Math.round((power.estimated_w / capacityBase) * 100)
      : 0;
  const clampedWidth = Math.min(100, Math.max(0, loadPct));

  const hasPsuError = sortedIssues.some((i) => i.id === 'psu-wattage-insufficient');
  const hasPsuWarn = sortedIssues.some((i) => i.id === 'psu-wattage-low-headroom');

  let fillClass = 'telemetry-bar-fill';
  if (hasPsuError) fillClass = 'telemetry-bar-fill telemetry-bar-fill--error';
  else if (hasPsuWarn) fillClass = 'telemetry-bar-fill telemetry-bar-fill--warning';
  else if (selectedPsuWatts > 0 && power.estimated_w > 0) fillClass = 'telemetry-bar-fill telemetry-bar-fill--ok';

  const barFill = el('div', { className: fillClass });
  const hasPrevLoad =
    typeof prevPsuLoadPct === 'number' && Number.isFinite(prevPsuLoadPct);
  const startWidth = hasPrevLoad ? Math.min(100, Math.max(0, prevPsuLoadPct)) : clampedWidth;
  if (!reducedMotion && hasPrevLoad && startWidth !== clampedWidth && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    barFill.style.width = `${startWidth}%`;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        barFill.style.width = `${clampedWidth}%`;
      });
    });
  } else {
    barFill.style.width = `${clampedWidth}%`;
  }

  const telemetrySection = el(
    'section',
    { className: 'summary-telemetry', 'aria-labelledby': 'summary-telemetry-heading' },
    el(
      'div',
      { className: 'telemetry-top' },
      el('h3', { id: 'summary-telemetry-heading', className: 'telemetry-title' }, s.summaryTelemetryTitle),
      el('span', { className: 'telemetry-rough-note' }, s.summaryRoughEstimate),
    ),
    el(
      'div',
      { className: 'telemetry-readout' },
      el(
        'div',
        { className: 'telemetry-stat' },
        el('span', { className: 'telemetry-stat-label' }, s.summaryEstPower),
        el('span', { className: 'telemetry-stat-value' }, createIcon('gauge', 15), `${power.estimated_w} W`),
      ),
      el(
        'div',
        { className: 'telemetry-stat' },
        el('span', { className: 'telemetry-stat-label' }, s.summaryRecPsu),
        el('span', { className: 'telemetry-stat-value' }, power.recommended_psu_w > 0 ? `>= ${power.recommended_psu_w} W` : '-'),
      ),
    ),
    el(
      'div',
      { className: 'telemetry-bar-wrap' },
      el(
        'div',
        {
          className: 'telemetry-bar-track',
          role: 'progressbar',
          'aria-label': s.summaryTelemetryTitle,
          'aria-valuemin': '0',
          'aria-valuemax': String(capacityBase || 100),
          'aria-valuenow': String(power.estimated_w),
        },
        barFill,
      ),
      el(
        'div',
        { className: 'telemetry-bar-caption' },
        el(
          'span',
          {},
          selectedPsuWatts > 0
            ? s.summarySelectedPsu(selectedPsuWatts)
            : power.recommended_psu_w > 0
              ? s.summaryTargetPsu(power.recommended_psu_w)
              : '0 W',
        ),
        el('span', {}, power.estimated_w > 0 ? s.summaryLoadPct(loadPct) : '0%'),
      ),
    ),
    el(
      'p',
      { className: 'power-breakdown' },
      power.estimated_w > 0
        ? s.summaryPowerBreakdown(power.breakdown.cpu_w, power.breakdown.gpu_w, power.breakdown.base_system_w)
        : s.summaryPowerEmpty,
    ),
  );

  // Daftar Masalah Kompatibilitas (wajib teks + ikon SVG)
  const issuesContent =
    sortedIssues.length > 0
      ? el(
          'ul',
          { className: 'issue-list', 'aria-label': s.summaryCompatHeading },
          sortedIssues.map((issue) => {
            const isError = issue.severity === 'error';
            return el(
              'li',
              {
                className: `issue-item ${isError ? 'issue-item--error' : 'issue-item--warning'}`,
                role: isError ? 'alert' : 'status',
              },
              createIcon(isError ? 'error' : 'warning', 16),
              el(
                'div',
                {},
                el('span', { className: 'issue-type-tag' }, isError ? s.statusError : s.statusWarning),
                document.createTextNode(issue.message),
              ),
            );
          }),
        )
      : totalItems > 0
        ? el(
            'div',
            { className: 'issue-item issue-item--ok' },
            createIcon('check', 16),
            el(
              'div',
              {},
              el('span', { className: 'issue-type-tag' }, s.statusSafe),
              document.createTextNode(s.summaryCompatAllOk),
            ),
          )
        : el('p', { className: 'metric-sub' }, s.summaryCompatEmpty);

  const issuesSection = el(
    'section',
    { className: 'summary-issues', 'aria-labelledby': 'summary-compat-heading' },
    el('h3', { id: 'summary-compat-heading', className: 'summary-section-label' }, s.summaryCompatHeading),
    issuesContent,
  );

  const advisorRow =
    typeof onOpenUpgradeAdvisor === 'function' || typeof onOpenCompareBuilds === 'function'
      ? el(
          'div',
          { className: 'summary-advisor-row' },
          typeof onOpenUpgradeAdvisor === 'function'
            ? el(
                'button',
                {
                  id: 'btn-open-upgrade-advisor',
                  type: 'button',
                  className: 'btn btn-accent-outline btn-sm',
                  'aria-haspopup': 'dialog',
                  onClick: onOpenUpgradeAdvisor,
                },
                createIcon('trendingUp', 14),
                s.advisor.summaryUpgradeBtn,
              )
            : null,
          typeof onOpenCompareBuilds === 'function'
            ? el(
                'button',
                {
                  id: 'btn-open-compare',
                  type: 'button',
                  className: 'btn btn-sm',
                  'aria-haspopup': 'dialog',
                  onClick: onOpenCompareBuilds,
                },
                createIcon('compare', 14),
                s.advisor.summaryCompareBtn,
              )
            : null,
        )
      : null;

  const actionsBar = el(
    'div',
    { className: 'summary-actions' },
    advisorRow,
    el(
      'button',
      {
        id: 'btn-open-save-modal',
        type: 'button',
        className: 'btn btn-primary btn-full',
        onClick: onOpenSaveModal,
      },
      createIcon('save', 16),
      s.summarySaveBtn(savedCount),
    ),
    el(
      'button',
      {
        id: 'btn-copy-link',
        type: 'button',
        className: 'btn btn-accent-outline',
        disabled: totalItems === 0,
        onClick: onCopyLink,
      },
      createIcon('link', 15),
      s.summaryCopyLinkBtn,
    ),
    el(
      'button',
      {
        id: 'btn-open-reset-modal',
        type: 'button',
        className: 'btn btn-danger',
        disabled: totalItems === 0,
        onClick: onOpenResetModal,
      },
      createIcon('reset', 15),
      s.summaryResetBtn,
    ),
  );

  return el(
    'aside',
    {
      id: 'build-summary-panel',
      className: 'panel summary-panel',
      'aria-labelledby': 'summary-panel-title',
    },
    el(
      'div',
      { className: 'summary-header' },
      el(
        'div',
        { className: 'summary-title-group' },
        el('h2', { id: 'summary-panel-title' }, s.summaryTitle),
        el('p', { className: 'summary-subtitle mono' }, s.summarySubtitle(filledCategories, CATEGORIES.length, totalItems)),
      ),
      headerStatusTag,
    ),
    priceSection,
    telemetrySection,
    issuesSection,
    actionsBar,
    lastUpdated
      ? el('p', { className: 'summary-catalog-note mono' }, s.summaryCatalogFooter(lastUpdated))
      : null,
  );
}
