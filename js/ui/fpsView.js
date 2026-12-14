/**
 * Jendela #2: FPS Calculator (js/ui/fpsView.js).
 * Memanggil langsung estimateFps(), FPS_RESOLUTIONS, FPS_QUALITIES dari js/logic/fps.js
 * tanpa duplikasi rumus atau hierarki benchmark di UI.
 */

import { estimateFps, FPS_RESOLUTIONS, FPS_QUALITIES } from '../logic/fps.js';
import { el, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { formatComponentTitle } from './format.js';
import { syncGlidingThumb } from './effects.js';

let lastResThumbRect = null;
let lastQualThumbRect = null;

function getTierTagClass(tierId) {
  switch (tierId) {
    case 'competitive':
    case 'ultra-smooth':
      return 'status-tag status-tag--accent';
    case 'smooth':
      return 'status-tag status-tag--ok';
    case 'playable':
      return 'status-tag status-tag--warning';
    case 'upgrade':
    default:
      return 'status-tag status-tag--error';
  }
}

function getBarFillClass(rating) {
  switch (rating) {
    case 'competitive':
    case 'ultra-smooth':
      return 'fps-bar-fill fps-bar-fill--accent';
    case 'smooth':
      return 'fps-bar-fill fps-bar-fill--ok';
    case 'playable':
      return 'fps-bar-fill fps-bar-fill--warning';
    case 'upgrade':
    default:
      return 'fps-bar-fill fps-bar-fill--error';
  }
}

export function createFpsView({
  build,
  db,
  prefs,
  resolution,
  quality,
  genre = 'all',
  onChangeResolution,
  onChangeQuality,
  onChangeGenre,
  onBackToBuilder,
}) {
  const s = getStrings(prefs.lang);
  const result = estimateFps(build, db, { resolution, quality });
  const activeGenre = genre === 'esports' || genre === 'aaa' ? genre : 'all';

  const monitorList = Array.isArray(db?.components) ? db.components : [];
  const activeMonitor =
    typeof build?.monitor === 'string' && build.monitor
      ? monitorList.find((c) => c && c.id === build.monitor && c.category === 'monitor') || null
      : null;

  // Header & tombol kembali ke PC Builder (tanpa ALL-CAPS kicker maupun subtitle berulang)
  const heroHeader = el(
    'section',
    {
      className: 'fps-masthead',
      'aria-labelledby': 'fps-view-title',
      dataset: { revealKey: 'fps-hero' },
    },
    el(
      'div',
      { className: 'fps-masthead-top' },
      el(
        'div',
        { className: 'fps-masthead-copy' },
        el('h2', { id: 'fps-view-title', className: 'masthead-title' }, s.fpsTitle),
      ),
      el(
        'button',
        {
          id: 'btn-fps-back-builder',
          type: 'button',
          className: 'btn btn-accent-outline',
          onClick: onBackToBuilder,
        },
        createIcon('arrowLeft', 15),
        s.fpsBackBuilder,
      ),
    ),
    // Strip ringkasan hardware rakitan aktif
    el(
      'div',
      {
        className: activeMonitor ? 'fps-hw-strip fps-hw-strip--four' : 'fps-hw-strip',
        'aria-label': s.fpsHardwareHeading,
      },
      el(
        'div',
        { className: 'fps-hw-chip' },
        el('span', { className: 'fps-hw-label' }, 'CPU'),
        el('span', { className: 'fps-hw-val' }, result.cpuName || '-'),
      ),
      el(
        'div',
        { className: 'fps-hw-chip' },
        el('span', { className: 'fps-hw-label' }, result.mode === 'igpu' ? 'iGPU' : 'GPU'),
        el(
          'span',
          { className: 'fps-hw-val' },
          result.gpuName || (result.mode === 'igpu' ? s.fpsModeIgpuTag : '-'),
        ),
      ),
      el(
        'div',
        { className: 'fps-hw-chip' },
        el('span', { className: 'fps-hw-label' }, 'RAM'),
        el('span', { className: 'fps-hw-val' }, result.ramSummary || '-'),
      ),
      activeMonitor
        ? el(
            'div',
            { className: 'fps-hw-chip' },
            el('span', { className: 'fps-hw-label' }, s.navMonitor),
            el(
              'span',
              { className: 'fps-hw-val' },
              `${formatComponentTitle(activeMonitor)} · ${activeMonitor.specs?.refresh_hz || ''}Hz`,
            ),
          )
        : null,
    ),
  );

  // Pemilih Resolusi & Kualitas Grafis dengan trough thumb geser mulus
  const resThumb = el('span', { className: 'trough-thumb', 'aria-hidden': 'true' });
  const resButtons = FPS_RESOLUTIONS.map((resKey) =>
    el(
      'button',
      {
        id: `fps-res-${resKey}`,
        type: 'button',
        className: 'prefs-choice-btn',
        'aria-pressed': String(result.resolution === resKey),
        onClick: () => onChangeResolution(resKey),
      },
      s.fpsResLabels[resKey] || resKey,
    ),
  );
  const resRow = el(
    'div',
    { className: 'fps-selector-row segmented-control--has-thumb', role: 'group', 'aria-label': s.fpsResolutionLabel },
    resThumb,
    ...resButtons,
  );

  const qualThumb = el('span', { className: 'trough-thumb', 'aria-hidden': 'true' });
  const qualButtons = FPS_QUALITIES.map((qualKey) =>
    el(
      'button',
      {
        id: `fps-qual-${qualKey}`,
        type: 'button',
        className: 'prefs-choice-btn',
        'aria-pressed': String(result.quality === qualKey),
        onClick: () => onChangeQuality(qualKey),
      },
      s.fpsQualLabels[qualKey] || qualKey,
    ),
  );
  const qualRow = el(
    'div',
    { className: 'fps-selector-row segmented-control--has-thumb', role: 'group', 'aria-label': s.fpsQualityLabel },
    qualThumb,
    ...qualButtons,
  );

  const syncFpsThumbs = () => {
    const activeResBtn = resButtons.find((b) => b.getAttribute('aria-pressed') === 'true');
    if (activeResBtn && resRow.isConnected) {
      const nextSnap = syncGlidingThumb(resRow, activeResBtn, resThumb, lastResThumbRect);
      if (nextSnap) lastResThumbRect = nextSnap;
    }
    const activeQualBtn = qualButtons.find((b) => b.getAttribute('aria-pressed') === 'true');
    if (activeQualBtn && qualRow.isConnected) {
      const nextSnap = syncGlidingThumb(qualRow, activeQualBtn, qualThumb, lastQualThumbRect);
      if (nextSnap) lastQualThumbRect = nextSnap;
    }
  };
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => window.requestAnimationFrame(syncFpsThumbs));
  }

  const controlsPanel = el(
    'section',
    { className: 'panel fps-controls-panel', 'aria-label': `${s.fpsResolutionLabel} & ${s.fpsQualityLabel}` },
    el(
      'div',
      { className: 'fps-control-group' },
      el('span', { className: 'prefs-label' }, s.fpsResolutionLabel),
      resRow,
    ),
    el(
      'div',
      { className: 'fps-control-group' },
      el('span', { className: 'prefs-label' }, s.fpsQualityLabel),
      qualRow,
    ),
  );

  // Kartu Hasil Utama: Rata-rata FPS, Tier Performa, Keseimbangan CPU vs GPU, dan Peringatan VRAM
  const tierText = s.fpsTiers[result.tierId] || result.tierId;
  const balanceText = s.fpsBalance[result.bottleneck] || result.bottleneck;

  const vramAlert = result.vramWarning
    ? el(
        'div',
        { id: 'fps-vram-warning', className: 'issue-item issue-item--warning', role: 'alert' },
        createIcon('warning', 18),
        el(
          'div',
          {},
          el('span', { className: 'issue-type-tag' }, s.fpsVramWarnTitle),
          document.createTextNode(s.fpsVramWarnBody),
        ),
      )
    : null;

  const activeMonitorHz =
    activeMonitor && typeof activeMonitor.specs?.refresh_hz === 'number' && activeMonitor.specs.refresh_hz > 0
      ? activeMonitor.specs.refresh_hz
      : null;

  const kpiPanel = el(
    'section',
    { className: 'fps-kpi-grid', 'aria-label': s.fpsAvgLabel, dataset: { revealKey: 'fps-kpi' } },
    el(
      'div',
      { className: 'panel fps-kpi-card fps-kpi-card--hero' },
      el('span', { className: 'telemetry-stat-label' }, s.fpsAvgLabel),
      el(
        'div',
        { className: 'fps-big-number-row' },
        el('span', { id: 'fps-avg-value', className: 'fps-big-number tabular-nums' }, String(result.averageFps)),
        el('span', { className: 'fps-big-unit mono' }, s.fpsAvgUnit),
      ),
      el('span', { className: getTierTagClass(result.tierId) }, createIcon('fpsMeter', 13), tierText),
    ),
    el(
      'div',
      { className: 'panel fps-kpi-card' },
      el('span', { className: 'telemetry-stat-label' }, s.fpsBalanceLabel),
      el('div', { id: 'fps-balance-value', className: 'fps-meta-value' }, balanceText),
      el('span', { className: 'telemetry-stat-label', style: 'margin-top: 0.5rem;' }, s.fpsMonitorTargetLabel),
      el(
        'div',
        { className: 'fps-balance-text mono tabular-nums' },
        activeMonitorHz
          ? `${activeMonitorHz} Hz · ${formatComponentTitle(activeMonitor)}`
          : `${s.fpsResLabels[result.resolution] || result.resolution} · ${s.fpsQualLabels[result.quality] || result.quality}`,
      ),
    ),
  );

  // Daftar 16 Game Populer (skala bar & hero KPI tetap berpatokan ke seluruh 16 game)
  const maxGameFps = Math.max(144, activeMonitorHz || 0, ...result.games.map((g) => g.avgFps || 0));
  const visibleGames =
    activeGenre === 'all'
      ? result.games
      : result.games.filter((g) => g.genre === activeGenre);

  const genreFilters = [
    { key: 'all', id: 'fps-genre-all', label: s.fpsGenreAll },
    { key: 'esports', id: 'fps-genre-esports', label: s.fpsGenreEsportsCount },
    { key: 'aaa', id: 'fps-genre-aaa', label: s.fpsGenreAaaCount },
  ];

  const gamesList = el(
    'section',
    { className: 'panel fps-games-panel', 'aria-labelledby': 'fps-games-heading' },
    el(
      'div',
      { className: 'fps-games-head' },
      el('h3', { id: 'fps-games-heading', className: 'tier-title' }, s.fpsGamesHeading),
      el(
        'div',
        { className: 'fps-games-head-right' },
        el(
          'div',
          {
            className: 'fps-genre-filter',
            role: 'group',
            'aria-label': s.fpsGenreFilterLabel,
          },
          genreFilters.map((gf) =>
            el(
              'button',
              {
                id: gf.id,
                type: 'button',
                className: 'prefs-choice-btn fps-genre-btn',
                'aria-pressed': String(activeGenre === gf.key),
                onClick: () => {
                  if (typeof onChangeGenre === 'function') onChangeGenre(gf.key);
                },
              },
              gf.label,
            ),
          ),
        ),
        el(
          'span',
          { className: 'slot-compat-count mono' },
          `${s.fpsResLabels[result.resolution] || result.resolution} | ${s.fpsQualLabels[result.quality] || result.quality}`,
        ),
      ),
    ),
    el(
      'ul',
      { className: 'fps-games-list' },
      visibleGames.map((game, idx) => {
        const pct = Math.min(100, Math.max(4, Math.round((game.avgFps / maxGameFps) * 100)));
        const barFill = el('div', { className: getBarFillClass(game.rating) });
        barFill.style.width = `${pct}%`;

        const hzMarkerPct = activeMonitorHz
          ? Math.min(98, Math.max(4, Math.round((activeMonitorHz / maxGameFps) * 100)))
          : null;
        const hzMarker = hzMarkerPct !== null
          ? el('span', {
              className: 'fps-hz-marker',
              style: `left: ${hzMarkerPct}%`,
              title: `${activeMonitorHz} Hz`,
              'aria-hidden': 'true',
            })
          : null;

        return el(
          'li',
          {
            className: 'fps-game-row cascade-row',
            style: `--cascade-delay: ${Math.min(idx, 6) * 35}ms`,
            dataset: { gameId: game.id },
          },
          el(
            'div',
            { className: 'fps-game-top' },
            el(
              'div',
              { className: 'fps-game-title-wrap' },
              el('span', { className: 'fps-game-title' }, game.title),
              el(
                'span',
                { className: 'fps-genre-tag mono' },
                game.genre === 'esports' ? s.fpsGenreEsports : s.fpsGenreAaa,
              ),
            ),
            el(
              'div',
              { className: 'fps-game-numbers mono tabular-nums' },
              el('span', { className: 'fps-game-avg' }, `${game.avgFps} ${s.fpsAvgUnit}`),
              el('span', { className: 'fps-game-low' }, `${s.fpsLow1Label}: ${game.low1Fps}`),
            ),
          ),
          el(
            'div',
            { className: 'fps-bar-wrap' },
            el(
              'div',
              {
                className: 'fps-bar-track',
                role: 'progressbar',
                'aria-label': `${game.title} ${game.avgFps} FPS`,
                'aria-valuemin': '0',
                'aria-valuemax': String(maxGameFps),
                'aria-valuenow': String(game.avgFps),
              },
              barFill,
            ),
            hzMarker,
          ),
        );
      }),
    ),
    el('p', { className: 'fps-disclaimer' }, s.fpsDisclaimer),
  );

  return el(
    'div',
    { className: 'container fps-container' },
    heroHeader,
    controlsPanel,
    kpiPanel,
    vramAlert,
    gamesList,
  );
}
