/**
 * Halaman Sambutan Notebook Editorial + Realistic 3D Studio Showcase (aPart City v6.0)
 * & Whoosh + Blurred-Background Pop-Up Tab 3 Langkah Pertanyaan Cepat (#onboarding-root).
 *
 * 4-Band Editorial Homepage Flow:
 * 1. Rounded Atmospheric Hero (Beat 1 5s calm title hold -> Beat 2 Photorealistic 3D Assembly & Telemetry)
 * 2. "How aPart City Works" Curved Hardware Flow Diagram (Your Parts -> Studio Engine -> Clickable Outcomes)
 * 3. Interactive Feature Showcase Carousel (rounded card, prev/next circular arrows, pill pagination)
 * 4. 4 Featured 1-Click Curated Starter Builds (2x2 asymmetric grid with live catalog IDR/USD totals)
 *
 * - 100% DOM & SVG native (el() + document.createElementNS), zero innerHTML, zero raw hex.
 * - Terhubung penuh dengan token tema css/theme.css (Dark Graphite / Cool Porcelain Light x 4 aksen).
 * - Menghormati prefers-reduced-motion: reduce & membersihkan seluruh timer di destroyWelcomeView().
 */

import { estimatePower } from '../logic/power.js';
import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { calculateBuildPriceStats } from './format.js';
import { createPartVisual } from './partArt.js';
import {
  ONBOARDING_PURPOSES,
  ONBOARDING_PRESETS,
  getOnboardingPresetsByPurpose,
} from './presets.js';
import { VALID_EXPERIENCES } from './onboarding.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const INTRO_HOLD_MS = 5000;
const INTRO_EXIT_MS = 320;
const PHASE_DURATIONS_MS = [4400, 3800, 4000, 4200];

const WELCOME_ASSETS = Object.freeze({
  heroRig: './assets/welcome/hero-pc-rig.jpg',
  cpu: './assets/welcome/part-cpu.jpg',
  gpu: './assets/welcome/part-gpu.jpg',
  motherboard: './assets/welcome/part-motherboard.jpg',
  ramSsd: './assets/welcome/part-ram-ssd.jpg',
  monitor: './assets/welcome/part-monitor.jpg',
});

const FEATURED_PRESET_SPECS = Object.freeze([
  { id: 'gaming-balanced', asset: WELCOME_ASSETS.heroRig, w: 960, h: 720, tint: 1, span: 'wide' },
  { id: 'editing-balanced', asset: WELCOME_ASSETS.gpu, w: 640, h: 640, tint: 2, span: 'narrow' },
  { id: 'work-balanced', asset: WELCOME_ASSETS.cpu, w: 640, h: 640, tint: 3, span: 'narrow' },
  { id: 'gaming-high', asset: WELCOME_ASSETS.monitor, w: 640, h: 640, tint: 4, span: 'wide' },
]);

const SHOWCASE_VISUALS = Object.freeze({
  fit: { src: WELCOME_ASSETS.motherboard, w: 640, h: 640, tint: 1 },
  fps: { src: WELCOME_ASSETS.monitor, w: 640, h: 640, tint: 2 },
  model3d: { src: WELCOME_ASSETS.heroRig, w: 960, h: 720, tint: 3 },
  pricing: { src: WELCOME_ASSETS.ramSsd, w: 640, h: 640, tint: 4 },
});

let activeIntroTimer = null;
let activeExitTimer = null;
let activePhaseTimer = null;
let activeScrollCleanup = null;
let activeStoryRafs = new Set();
let activePopupKeydownHandler = null;
let activePopupTransitionTimer = null;
let lastPopupTriggerId = null;

function cancelStoryRafs() {
  for (const id of activeStoryRafs) {
    if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(id);
    }
  }
  activeStoryRafs.clear();
}

/**
 * Menghentikan seluruh timer, listener, & frame animasi Halaman Sambutan.
 */
export function destroyWelcomeView() {
  if (activeIntroTimer !== null) {
    clearTimeout(activeIntroTimer);
    activeIntroTimer = null;
  }
  if (activeExitTimer !== null) {
    clearTimeout(activeExitTimer);
    activeExitTimer = null;
  }
  if (activePhaseTimer !== null) {
    clearTimeout(activePhaseTimer);
    activePhaseTimer = null;
  }
  if (typeof activeScrollCleanup === 'function') {
    activeScrollCleanup();
    activeScrollCleanup = null;
  }
  cancelStoryRafs();
}

/**
 * Membersihkan listener keyboard & timer transisi pop-up Pertanyaan Cepat.
 */
export function destroyOnboardingPopup() {
  if (activePopupKeydownHandler) {
    document.removeEventListener('keydown', activePopupKeydownHandler);
    activePopupKeydownHandler = null;
  }
  if (activePopupTransitionTimer !== null) {
    clearTimeout(activePopupTransitionTimer);
    activePopupTransitionTimer = null;
  }
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

function isReducedMotionPreferred() {
  return Boolean(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
}

function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val !== undefined && val !== null && val !== false) {
      node.setAttribute(key, String(val));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }
  return node;
}

/* ==================== Unified Continuous Living 3D PC & Morphing Studio Animation (v5.3) ==================== */

function animateCounterValue(node, fromVal, toVal, durationMs, formatter) {
  if (!node) return;
  if (isReducedMotionPreferred() || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    node.textContent = formatter(toVal);
    return;
  }
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const step = (now) => {
    if (!node.isConnected) return;
    const t = Math.min(1, Math.max(0, ((typeof now === 'number' ? now : Date.now()) - start) / durationMs));
    const eased = 1 - Math.pow(1 - t, 3);
    const val = Math.round(fromVal + (toVal - fromVal) * eased);
    node.textContent = formatter(val);
    if (t < 1) {
      const rafId = window.requestAnimationFrame(step);
      activeStoryRafs.add(rafId);
    }
  };
  const rafId = window.requestAnimationFrame(step);
  activeStoryRafs.add(rafId);
}

/**
 * Builds the photorealistic 3D PC studio rig stage with orbiting real 3D parts
 * for Phase 0 assembly and crisp continuous centerpiece across Phases 1-3.
 */
function createLiving3dRig(lang) {
  const isEn = lang === 'en';
  const heroImg = el('img', {
    src: WELCOME_ASSETS.heroRig,
    alt: isEn ? 'Photorealistic 3D custom desktop PC rig' : 'Model 3D realistis rakitan PC desktop',
    width: '960',
    height: '720',
    fetchpriority: 'high',
    decoding: 'async',
    className: 'cinema-rig-photo',
  });

  const orbitSpecs = [
    {
      cls: 'cinema-orbit-part--mb',
      src: WELCOME_ASSETS.motherboard,
      label: 'ATX / mATX',
      alt: isEn ? '3D motherboard hardware' : 'Komponen 3D motherboard',
    },
    {
      cls: 'cinema-orbit-part--cpu',
      src: WELCOME_ASSETS.cpu,
      label: 'CPU AM5',
      alt: isEn ? '3D desktop processor' : 'Komponen 3D prosesor CPU',
    },
    {
      cls: 'cinema-orbit-part--gpu',
      src: WELCOME_ASSETS.gpu,
      label: 'RTX GPU',
      alt: isEn ? '3D triple-fan graphics card' : 'Komponen 3D kartu grafis GPU',
    },
    {
      cls: 'cinema-orbit-part--ram',
      src: WELCOME_ASSETS.ramSsd,
      label: 'DDR5 + NVMe',
      alt: isEn ? '3D DDR5 RAM and NVMe SSD' : 'Komponen 3D RAM DDR5 dan NVMe SSD',
    },
  ];

  const orbitParts = orbitSpecs.map((item) =>
    el(
      'figure',
      { className: `cinema-orbit-part ${item.cls}`, 'aria-hidden': 'true' },
      el('img', {
        src: item.src,
        alt: '',
        width: '640',
        height: '640',
        decoding: 'async',
        className: 'cinema-orbit-img',
      }),
      el('figcaption', { className: 'cinema-orbit-tag mono' }, item.label),
    ),
  );

  const monitorChip = el(
    'figure',
    { className: 'cinema-monitor-badge', 'aria-hidden': 'true' },
    el('img', {
      src: WELCOME_ASSETS.monitor,
      alt: '',
      width: '640',
      height: '640',
      loading: 'lazy',
      decoding: 'async',
      className: 'cinema-monitor-badge-img',
    }),
    el('figcaption', { className: 'cinema-monitor-badge-tag mono' }, '1440P · 180 HZ'),
  );

  const rig = el(
    'div',
    { className: 'cinema-3d-vitrine' },
    el('div', { className: 'cinema-vitrine-frame' }, heroImg),
    ...orbitParts,
    monitorChip,
  );

  const partStrip = el(
    'div',
    { className: 'cinema-parts-strip' },
    el('span', { className: 'cinema-part-pill cinema-part-pill--copper', style: '--stagger: 200ms' }, 'CPU AM5'),
    el('span', { className: 'cinema-part-pill cinema-part-pill--teal', style: '--stagger: 340ms' }, 'DDR5 32GB'),
    el('span', { className: 'cinema-part-pill cinema-part-pill--cobalt', style: '--stagger: 480ms' }, 'RTX 5070'),
    el('span', { className: 'cinema-part-pill cinema-part-pill--emerald', style: '--stagger: 620ms' }, '750W PSU'),
  );

  return { rig, partStrip };
}

/**
 * Builds the morphing Studio Panel content for Phases 1 (Fit Check), 2 (All-Purpose Power), and 3 (Live Price).
 */
function createStudioPanelContent(phaseIndex, lang) {
  const isEn = lang === 'en';
  cancelStoryRafs();

  if (phaseIndex === 1) {
    const checks = [
      { label: 'CPU + MB', val: 'AM5 Socket', delay: '60ms' },
      { label: 'MEMORY', val: 'DDR5-6000 Dual', delay: '180ms' },
      { label: 'GPU FIT', val: '305 <= 360mm', delay: '300ms' },
      { label: 'POWER', val: '750W >= 480W', delay: '420ms' },
    ];

    return el(
      'div',
      { className: 'cinema-panel-body cinema-panel-body--compat' },
      el(
        'div',
        { className: 'cinema-panel-head' },
        el('span', { className: 'cinema-panel-kicker' }, isEn ? '13-RULE CHECK' : 'CEK 13 ATURAN'),
        el('span', { className: 'cinema-panel-status cinema-panel-status--ok' }, isEn ? '0 CONFLICTS' : '0 KONFLIK'),
      ),
      el(
        'div',
        { className: 'cinema-compat-grid' },
        checks.map((c) =>
          el(
            'div',
            { className: 'cinema-compat-tile', style: `--stagger: ${c.delay}` },
            el(
              'div',
              { className: 'cinema-compat-copy' },
              el('span', { className: 'cinema-compat-label' }, c.label),
              el('span', { className: 'cinema-compat-val' }, c.val),
            ),
            el('span', { className: 'cinema-compat-seal', 'aria-hidden': 'true' }, createIcon('checkPlain', 13)),
          ),
        ),
      ),
      el(
        'div',
        { className: 'cinema-compat-meter', 'aria-hidden': 'true' },
        el('div', { className: 'cinema-compat-meter-fill' }),
      ),
    );
  }

  if (phaseIndex === 2) {
    const metrics = [
      {
        title: 'Valorant',
        val: 312,
        fmt: (v) => `${v} FPS`,
        width: '96%',
        tone: 'sky',
        delay: '60ms',
        hasHz: true,
      },
      {
        title: 'Cyberpunk 2077',
        val: 104,
        fmt: (v) => `${v} FPS`,
        width: '62%',
        tone: 'cobalt',
        delay: '180ms',
        hasHz: true,
      },
      {
        title: isEn ? '4K Video Render' : 'Render Video 4K',
        val: 94,
        fmt: (v) => `${v}%`,
        width: '94%',
        tone: 'emerald',
        delay: '300ms',
        hasHz: false,
      },
      {
        title: isEn ? 'Multi-Core Work' : 'Coding & Multitask',
        val: 92,
        fmt: (v) => `${v}%`,
        width: '92%',
        tone: 'copper',
        delay: '420ms',
        hasHz: false,
      },
    ];

    const rows = metrics.map((m) => {
      const numEl = el('span', { className: 'cinema-perf-num tabular-nums' }, m.fmt(m.val));
      animateCounterValue(numEl, 0, m.val, 920, m.fmt);
      return el(
        'div',
        { className: 'cinema-perf-row' },
        el(
          'div',
          { className: 'cinema-perf-head' },
          el('span', { className: 'cinema-perf-name' }, m.title),
          numEl,
        ),
        el(
          'div',
          { className: 'cinema-perf-track', 'aria-hidden': 'true' },
          el('div', {
            className: `cinema-perf-fill cinema-perf-fill--${m.tone}`,
            style: `--target-w: ${m.width}; --stagger: ${m.delay}`,
          }),
          m.hasHz ? el('span', { className: 'cinema-perf-hz-line' }) : null,
        ),
      );
    });

    return el(
      'div',
      { className: 'cinema-panel-body cinema-panel-body--perf' },
      el(
        'div',
        { className: 'cinema-panel-head' },
        el('span', { className: 'cinema-panel-kicker' }, isEn ? 'PLAY · CREATE · WORK' : 'GAME · RENDER · KERJA'),
        el('span', { className: 'cinema-panel-status' }, '1440P · 180 HZ'),
      ),
      el('div', { className: 'cinema-perf-list' }, ...rows),
    );
  }

  // Phase 3: Live Indonesian Marketplace Tally
  const chips = [
    { name: 'RTX 5070', price: 'Rp 16,5 jt', delay: '60ms' },
    { name: 'Ryzen 5 7600', price: 'Rp 3,1 jt', delay: '160ms' },
    { name: '32GB DDR5', price: 'Rp 7,9 jt', delay: '260ms' },
    { name: 'NVMe 1TB', price: 'Rp 2,4 jt', delay: '360ms' },
  ];
  const totalEl = el('span', { className: 'cinema-price-total-num' }, 'Rp 29.900.000');
  animateCounterValue(totalEl, 8500000, 29900000, 980, (v) =>
    `Rp ${v.toLocaleString('id-ID')}`,
  );

  return el(
    'div',
    { className: 'cinema-panel-body cinema-panel-body--price' },
    el(
      'div',
      { className: 'cinema-panel-head' },
      el('span', { className: 'cinema-panel-kicker' }, isEn ? 'MARKETPLACE IDR' : 'HARGA MARKETPLACE'),
      el('span', { className: 'cinema-panel-status' }, 'IDR · USD FX'),
    ),
    el(
      'div',
      { className: 'cinema-price-chips' },
      chips.map((ch) =>
        el(
          'div',
          { className: 'cinema-price-chip', style: `--stagger: ${ch.delay}` },
          el('span', { className: 'cinema-price-chip-name' }, ch.name),
          el('span', { className: 'cinema-price-chip-val' }, ch.price),
        ),
      ),
    ),
    el(
      'div',
      { className: 'cinema-price-total-card' },
      el('span', { className: 'cinema-price-total-label' }, isEn ? 'Estimated Total' : 'Total Estimasi'),
      totalEl,
    ),
    el(
      'div',
      { className: 'cinema-stores-row' },
      el('span', { className: 'cinema-store-pill cinema-store-pill--tokopedia', style: '--stagger: 200ms' }, 'Tokopedia'),
      el('span', { className: 'cinema-store-pill cinema-store-pill--shopee', style: '--stagger: 320ms' }, 'Shopee'),
      el('span', { className: 'cinema-store-pill cinema-store-pill--blibli', style: '--stagger: 440ms' }, 'Blibli'),
    ),
  );
}

/* ==================== 6 Ilustrasi SVG Kartu Pertanyaan (180 x 96) ==================== */

function createExperienceSvg(kind) {
  const root = svgEl('svg', {
    class: 'onboard-card-svg',
    viewBox: '0 0 180 96',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  root.appendChild(
    svgEl('rect', {
      x: '2',
      y: '2',
      width: '176',
      height: '92',
      rx: '10',
      fill: 'var(--art-bg)',
      stroke: 'var(--art-border)',
      'stroke-width': '1.4',
    }),
  );

  if (kind === 'beginner') {
    // Buku panduan terbuka + chip CPU bertanda panah bantu
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '24',
          y: '22',
          width: '56',
          height: '52',
          rx: '6',
          fill: 'var(--art-pcb)',
          stroke: 'var(--accent)',
          'stroke-width': '1.6',
        }),
        svgEl('line', { x1: '34', y1: '36', x2: '68', y2: '36', stroke: 'var(--art-ink)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: '34', y1: '47', x2: '62', y2: '47', stroke: 'var(--art-copper)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: '34', y1: '58', x2: '56', y2: '58', stroke: 'var(--art-metal-highlight)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        svgEl('rect', {
          x: '102',
          y: '26',
          width: '48',
          height: '44',
          rx: '6',
          fill: 'var(--art-metal)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '1.5',
        }),
        svgEl('rect', {
          x: '115',
          y: '37',
          width: '22',
          height: '22',
          rx: '3',
          fill: 'var(--art-copper)',
        }),
        svgEl('path', {
          d: 'M84 48 H96',
          stroke: 'var(--art-copper)',
          'stroke-width': '2',
          'stroke-linecap': 'round',
        }),
        svgEl('polygon', {
          points: '94,44.5 100,48 94,51.5',
          fill: 'var(--art-copper)',
        }),
      ),
    );
    return root;
  }

  if (kind === 'intermediate') {
    // Pasangan CPU + GPU seimbang dengan lencana centang
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '22',
          y: '26',
          width: '44',
          height: '44',
          rx: '6',
          fill: 'var(--art-metal)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '1.5',
        }),
        svgEl('rect', { x: '33', y: '37', width: '22', height: '22', rx: '2.5', fill: 'var(--art-copper)' }),
        svgEl('rect', {
          x: '82',
          y: '32',
          width: '76',
          height: '32',
          rx: '6',
          fill: 'var(--art-pcb)',
          stroke: 'var(--accent)',
          'stroke-width': '1.6',
        }),
        svgEl('circle', { cx: '104', cy: '48', r: '10', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.3' }),
        svgEl('circle', { cx: '136', cy: '48', r: '10', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.3' }),
        svgEl('circle', { cx: '74', cy: '24', r: '9', fill: 'var(--airflow-great)' }),
        svgEl('polyline', {
          points: '70 24.2 73 27.2 78.5 21.2',
          fill: 'none',
          stroke: 'var(--bg-page)',
          'stroke-width': '2',
          'stroke-linecap': 'round',
        }),
      ),
    );
    return root;
  }

  // expert: Rak spesifikasi padat 4 keping RAM + dual M.2 + garis penggaris presisi
  root.appendChild(
    svgEl(
      'g',
      {},
      svgEl('rect', {
        x: '20',
        y: '16',
        width: '140',
        height: '64',
        rx: '6',
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal-highlight)',
        'stroke-width': '1.5',
      }),
      svgEl('rect', { x: '30', y: '24', width: '28', height: '28', rx: '3', fill: 'var(--art-metal)', stroke: 'var(--accent)', 'stroke-width': '1.4' }),
      svgEl('rect', { x: '37', y: '31', width: '14', height: '14', rx: '1.5', fill: 'var(--art-copper)' }),
      svgEl('rect', { x: '68', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--art-metal-highlight)' }),
      svgEl('rect', { x: '76', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--accent)' }),
      svgEl('rect', { x: '84', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--art-metal-highlight)' }),
      svgEl('rect', { x: '92', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--accent)' }),
      svgEl('rect', { x: '108', y: '24', width: '42', height: '12', rx: '2', fill: 'var(--art-metal)', stroke: 'var(--art-copper)', 'stroke-width': '1.2' }),
      svgEl('rect', { x: '108', y: '42', width: '42', height: '12', rx: '2', fill: 'var(--art-metal)', stroke: 'var(--art-copper)', 'stroke-width': '1.2' }),
      svgEl('rect', { x: '30', y: '60', width: '120', height: '12', rx: '2.5', fill: 'var(--art-metal)', stroke: 'var(--accent)', 'stroke-width': '1.3' }),
    ),
  );
  return root;
}

function createPurposeSvg(purpose) {
  const root = svgEl('svg', {
    class: 'onboard-card-svg',
    viewBox: '0 0 180 96',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  root.appendChild(
    svgEl('rect', {
      x: '2',
      y: '2',
      width: '176',
      height: '92',
      rx: '10',
      fill: 'var(--art-bg)',
      stroke: 'var(--art-border)',
      'stroke-width': '1.4',
    }),
  );

  if (purpose === 'gaming') {
    // Monitor gaming high-refresh + GPU dual fan + HUD FPS
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '24',
          y: '16',
          width: '96',
          height: '54',
          rx: '5',
          fill: 'var(--art-pcb)',
          stroke: 'var(--accent)',
          'stroke-width': '1.7',
        }),
        svgEl('rect', { x: '60', y: '70', width: '24', height: '6', fill: 'var(--art-metal-highlight)' }),
        svgEl('rect', { x: '48', y: '76', width: '48', height: '4', rx: '2', fill: 'var(--art-metal)' }),
        svgEl('circle', { cx: '72', cy: '43', r: '11', fill: 'none', stroke: 'var(--art-copper)', 'stroke-width': '1.6' }),
        svgEl('line', { x1: '72', y1: '28', x2: '72', y2: '58', stroke: 'var(--art-copper)', 'stroke-width': '1.3' }),
        svgEl('line', { x1: '57', y1: '43', x2: '87', y2: '43', stroke: 'var(--art-copper)', 'stroke-width': '1.3' }),
        svgEl('text', { x: '31', y: '28', fill: 'var(--accent)', 'font-family': 'var(--font-mono)', 'font-size': '8.5', 'font-weight': '800' }, '144+'),
        // Mini vertikal GPU di kanan
        svgEl('rect', { x: '130', y: '18', width: '28', height: '60', rx: '5', fill: 'var(--art-metal)', stroke: 'var(--art-metal-highlight)', 'stroke-width': '1.4' }),
        svgEl('circle', { cx: '144', cy: '34', r: '8', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.2' }),
        svgEl('circle', { cx: '144', cy: '60', r: '8', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.2' }),
      ),
    );
    return root;
  }

  if (purpose === 'editing') {
    // Timeline NLE multi-track + playhead tembaga
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '20',
          y: '16',
          width: '140',
          height: '64',
          rx: '6',
          fill: 'var(--art-pcb)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '1.5',
        }),
        svgEl('rect', { x: '30', y: '26', width: '58', height: '10', rx: '3', fill: 'var(--accent)' }),
        svgEl('rect', { x: '94', y: '26', width: '54', height: '10', rx: '3', fill: 'var(--art-metal-highlight)' }),
        svgEl('rect', { x: '30', y: '43', width: '84', height: '10', rx: '3', fill: 'var(--art-copper)' }),
        svgEl('rect', { x: '120', y: '43', width: '28', height: '10', rx: '3', fill: 'var(--accent)' }),
        svgEl('rect', { x: '44', y: '60', width: '92', height: '9', rx: '3', fill: 'var(--art-metal)' }),
        svgEl('line', { x1: '86', y1: '18', x2: '86', y2: '76', stroke: 'var(--art-ink)', 'stroke-width': '2' }),
        svgEl('polygon', { points: '81,18 91,18 86,24', fill: 'var(--art-ink)' }),
      ),
    );
    return root;
  }

  // work: Layar kerja dua panel + menara PC senyap ringkas
  root.appendChild(
    svgEl(
      'g',
      {},
      svgEl('rect', {
        x: '20',
        y: '18',
        width: '94',
        height: '52',
        rx: '5',
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal-highlight)',
        'stroke-width': '1.5',
      }),
      svgEl('rect', { x: '27', y: '25', width: '38', height: '38', rx: '3', fill: 'var(--art-metal-dark)' }),
      svgEl('line', { x1: '32', y1: '33', x2: '58', y2: '33', stroke: 'var(--accent)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
      svgEl('line', { x1: '32', y1: '42', x2: '54', y2: '42', stroke: 'var(--art-ink)', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
      svgEl('line', { x1: '32', y1: '51', x2: '60', y2: '51', stroke: 'var(--art-metal-highlight)', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
      svgEl('rect', { x: '71', y: '25', width: '36', height: '17', rx: '3', fill: 'var(--art-metal)' }),
      svgEl('rect', { x: '71', y: '46', width: '36', height: '17', rx: '3', fill: 'var(--art-metal-dark)', stroke: 'var(--art-copper)', 'stroke-width': '1.2' }),
      svgEl('rect', { x: '56', y: '70', width: '22', height: '6', fill: 'var(--art-metal-highlight)' }),
      // Menara casing ringkas di kanan
      svgEl('rect', {
        x: '126',
        y: '20',
        width: '32',
        height: '56',
        rx: '5',
        fill: 'var(--art-metal)',
        stroke: 'var(--accent)',
        'stroke-width': '1.5',
      }),
      svgEl('circle', { cx: '142', cy: '30', r: '2.5', fill: 'var(--accent)' }),
      svgEl('line', { x1: '133', y1: '44', x2: '151', y2: '44', stroke: 'var(--art-metal-dark)', 'stroke-width': '2' }),
      svgEl('line', { x1: '133', y1: '52', x2: '151', y2: '52', stroke: 'var(--art-metal-dark)', 'stroke-width': '2' }),
      svgEl('line', { x1: '133', y1: '60', x2: '151', y2: '60', stroke: 'var(--art-metal-dark)', 'stroke-width': '2' }),
    ),
  );
  return root;
}

/* ==================== Band 2: Curved Hardware Flow Diagram (Notebook Editorial) ==================== */

function createFlowConnectorSvg(side) {
  const svg = svgEl('svg', {
    class: `welcome-flow-connector welcome-flow-connector--${side}`,
    viewBox: '0 0 96 280',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const paths =
    side === 'left'
      ? [
          'M 0 36 C 48 36, 48 140, 96 140',
          'M 0 105 C 48 105, 48 140, 96 140',
          'M 0 175 C 48 175, 48 140, 96 140',
          'M 0 244 C 48 244, 48 140, 96 140',
        ]
      : [
          'M 0 140 C 48 140, 48 54, 96 54',
          'M 0 140 C 48 140, 48 140, 96 140',
          'M 0 140 C 48 140, 48 226, 96 226',
        ];

  for (const d of paths) {
    svg.appendChild(
      svgEl('path', {
        d,
        fill: 'none',
        stroke: 'var(--welcome-flow-arc)',
        'stroke-width': '1.6',
        'stroke-linecap': 'round',
      }),
    );
  }
  return svg;
}

function createFlowBand({
  w,
  pickedCount,
  onStartOnboarding,
  onGoBuilder,
  onSwitchWindow,
}) {
  const inputVisuals = [
    WELCOME_ASSETS.cpu,
    WELCOME_ASSETS.gpu,
    WELCOME_ASSETS.ramSsd,
    WELCOME_ASSETS.monitor,
  ];
  const inputLabels = Array.isArray(w.flowInputs) ? w.flowInputs : [];
  const outputSpecs = Array.isArray(w.flowOutputs) ? w.flowOutputs : [];

  const inputsCol = el(
    'div',
    { className: 'welcome-flow-col welcome-flow-col--inputs' },
    el('span', { className: 'welcome-flow-col-label mono' }, w.flowInputsLabel),
    el(
      'div',
      { className: 'welcome-flow-stack' },
      inputLabels.map((label, idx) =>
        el(
          'div',
          { className: 'welcome-flow-input-pill' },
          el('img', {
            src: inputVisuals[idx] || WELCOME_ASSETS.cpu,
            alt: '',
            width: '640',
            height: '640',
            loading: 'lazy',
            decoding: 'async',
            className: 'welcome-flow-thumb',
          }),
          el('span', { className: 'welcome-flow-pill-text' }, label),
        ),
      ),
    ),
  );

  const hubCol = el(
    'div',
    { className: 'welcome-flow-hub' },
    el(
      'div',
      { className: 'welcome-flow-hub-frame' },
      el('img', {
        src: WELCOME_ASSETS.heroRig,
        alt: '',
        width: '960',
        height: '720',
        loading: 'lazy',
        decoding: 'async',
        className: 'welcome-flow-hub-img',
      }),
    ),
    el('div', { className: 'welcome-flow-hub-title' }, w.flowEngineLabel),
    el('div', { className: 'welcome-flow-hub-sub mono' }, w.flowEngineSub),
  );

  const outputsCol = el(
    'div',
    { className: 'welcome-flow-col welcome-flow-col--outputs' },
    el('span', { className: 'welcome-flow-col-label mono' }, w.flowOutputsLabel),
    el(
      'div',
      { className: 'welcome-flow-stack' },
      outputSpecs.map((item) => {
        const iconName =
          item.id === 'fps' ? 'fpsMeter' : item.id === 'monitor' ? 'monitor' : 'check';
        return el(
          'button',
          {
            id: `btn-welcome-flow-${item.id}`,
            type: 'button',
            className: 'welcome-flow-output-btn',
            onClick: () => {
              if (item.id === 'monitor' && typeof onSwitchWindow === 'function') {
                onSwitchWindow('monitor');
              } else if (item.id === 'fps') {
                if (pickedCount > 0 && typeof onSwitchWindow === 'function') {
                  onSwitchWindow('fps');
                } else {
                  onStartOnboarding();
                }
              } else {
                onGoBuilder();
              }
            },
          },
          el('span', { className: 'welcome-flow-output-icon', 'aria-hidden': 'true' }, createIcon(iconName, 17)),
          el(
            'span',
            { className: 'welcome-flow-output-copy' },
            el('span', { className: 'welcome-flow-output-title' }, item.title),
            el('span', { className: 'welcome-flow-output-sub' }, item.sub),
          ),
          el('span', { className: 'welcome-flow-output-arrow', 'aria-hidden': 'true' }, createIcon('arrowRight', 15)),
        );
      }),
    ),
  );

  return el(
    'section',
    { className: 'welcome-band welcome-flow-band', 'aria-labelledby': 'welcome-flow-heading' },
    el(
      'header',
      { className: 'welcome-band-head' },
      el(
        'h2',
        { id: 'welcome-flow-heading', className: 'welcome-band-title' },
        w.flowHeadingPrefix,
        el('em', { className: 'welcome-serif-accent' }, w.flowHeadingAccent),
      ),
    ),
    el(
      'div',
      { className: 'welcome-flow-diagram' },
      inputsCol,
      createFlowConnectorSvg('left'),
      hubCol,
      createFlowConnectorSvg('right'),
      outputsCol,
    ),
  );
}

/* ==================== Band 3: Interactive Feature Showcase Carousel (Notebook Editorial) ==================== */

function createFeatureCarouselBand({
  w,
  onGoBuilder,
  onSwitchWindow,
  onOpenAutoBuilder,
}) {
  const items = Array.isArray(w.showcaseItems) ? w.showcaseItems : [];
  if (items.length === 0) return null;

  let activeIdx = 0;

  const cardEl = el('div', {
    className: 'welcome-carousel-card',
    dataset: { tint: '1' },
    'aria-live': 'polite',
  });
  const dotsWrap = el('div', { className: 'welcome-carousel-dots', role: 'tablist' });
  const counterEl = el('span', { className: 'welcome-carousel-counter mono tabular-nums' }, `1 / ${items.length}`);

  function triggerSlideAction(actionKey) {
    if (actionKey === 'monitor' && typeof onSwitchWindow === 'function') {
      onSwitchWindow('monitor');
      return;
    }
    if (actionKey === 'autobuilder' && typeof onOpenAutoBuilder === 'function') {
      onOpenAutoBuilder();
      return;
    }
    onGoBuilder();
  }

  function renderSlide() {
    const item = items[activeIdx] || items[0];
    const visual = SHOWCASE_VISUALS[item.id] || SHOWCASE_VISUALS.fit;
    cardEl.dataset.tint = String(visual.tint);
    clearEl(cardEl);

    cardEl.append(
      el(
        'div',
        { className: 'welcome-carousel-media' },
        el('img', {
          src: visual.src,
          alt: item.title,
          width: String(visual.w),
          height: String(visual.h),
          loading: 'lazy',
          decoding: 'async',
          className: 'welcome-carousel-img',
        }),
      ),
      el(
        'div',
        { className: 'welcome-carousel-copy' },
        el('span', { className: 'welcome-carousel-tag mono' }, item.tag),
        el('h3', { className: 'welcome-carousel-title' }, item.title),
        el('p', { className: 'welcome-carousel-desc' }, item.desc),
        el(
          'button',
          {
            id: `btn-welcome-carousel-cta-${item.id}`,
            type: 'button',
            className: 'btn btn-accent-outline welcome-carousel-cta',
            onClick: () => triggerSlideAction(item.action),
          },
          item.ctaLabel,
          createIcon('arrowRight', 15),
        ),
      ),
    );

    cardEl.classList.remove('is-swapping');
    void cardEl.offsetWidth;
    cardEl.classList.add('is-swapping');

    counterEl.textContent = `${activeIdx + 1} / ${items.length}`;

    clearEl(dotsWrap);
    items.forEach((sl, idx) => {
      const isCurrent = idx === activeIdx;
      dotsWrap.appendChild(
        el(
          'button',
          {
            type: 'button',
            role: 'tab',
            className: isCurrent
              ? 'welcome-carousel-dot welcome-carousel-dot--active'
              : 'welcome-carousel-dot',
            'aria-selected': String(isCurrent),
            'aria-label': w.showcaseDotAria(idx + 1, sl.title),
            onClick: () => {
              if (activeIdx !== idx) {
                activeIdx = idx;
                renderSlide();
              }
            },
          },
          el('span', { className: 'welcome-carousel-dot-pill', 'aria-hidden': 'true' }),
        ),
      );
    });
  }

  function stepSlide(delta) {
    activeIdx = (activeIdx + delta + items.length) % items.length;
    renderSlide();
  }

  const prevBtn = el(
    'button',
    {
      id: 'btn-welcome-carousel-prev',
      type: 'button',
      className: 'welcome-carousel-nav-btn welcome-carousel-nav-btn--prev',
      'aria-label': w.showcasePrevAria,
      onClick: () => stepSlide(-1),
    },
    createIcon('arrowLeft', 18),
  );

  const nextBtn = el(
    'button',
    {
      id: 'btn-welcome-carousel-next',
      type: 'button',
      className: 'welcome-carousel-nav-btn welcome-carousel-nav-btn--next',
      'aria-label': w.showcaseNextAria,
      onClick: () => stepSlide(1),
    },
    createIcon('arrowRight', 18),
  );

  const stageWrap = el(
    'div',
    {
      className: 'welcome-carousel-stage',
      onKeydown: (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepSlide(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepSlide(1);
        }
      },
    },
    prevBtn,
    cardEl,
    nextBtn,
  );

  renderSlide();

  return el(
    'section',
    { className: 'welcome-band welcome-showcase-band', 'aria-labelledby': 'welcome-showcase-heading' },
    el(
      'header',
      { className: 'welcome-band-head' },
      el(
        'h2',
        { id: 'welcome-showcase-heading', className: 'welcome-band-title' },
        w.showcaseHeadingPrefix,
        el('em', { className: 'welcome-serif-accent' }, w.showcaseHeadingAccent),
      ),
    ),
    stageWrap,
    el('div', { className: 'welcome-carousel-footer' }, dotsWrap, counterEl),
  );
}

/* ==================== Band 4: 4 Featured 1-Click Starter Builds (2x2 Asymmetric Grid) ==================== */

function createFeaturedBuildsBand({
  s,
  w,
  prefs,
  db,
  componentsById,
  onApplyFeaturedPreset,
  onGoBuilder,
}) {
  const effectivePriceMode = prefs.priceMode === 'off' ? 'idr' : prefs.priceMode;
  const presetMap = new Map(ONBOARDING_PRESETS.map((p) => [p.id, p]));

  const cards = FEATURED_PRESET_SPECS.map((spec) => {
    const preset = presetMap.get(spec.id);
    if (!preset) return null;

    const titleText = preset.title[prefs.lang] || preset.title.id;
    const descText = preset.desc[prefs.lang] || preset.desc.id;
    const highlightText = preset.highlight[prefs.lang] || preset.highlight.id;
    const purposeCopy = s.onboarding?.purposes?.[preset.purpose];
    const tierLabel = s.onboarding?.tiers?.[preset.tier] || preset.tier;
    const priceStats =
      componentsById && componentsById.size > 0
        ? calculateBuildPriceStats(preset.build, componentsById, effectivePriceMode, prefs.lang)
        : { hasPrices: false, formattedTotal: null };
    const power = db ? estimatePower(preset.build, db) : { estimated_w: 0 };

    return el(
      'article',
      {
        className: `welcome-featured-card welcome-featured-card--${spec.span}`,
        dataset: { tint: String(spec.tint) },
      },
      el(
        'div',
        { className: 'welcome-featured-media' },
        el('img', {
          src: spec.asset,
          alt: titleText,
          width: String(spec.w),
          height: String(spec.h),
          loading: 'lazy',
          decoding: 'async',
          className: 'welcome-featured-img',
        }),
      ),
      el(
        'div',
        { className: 'welcome-featured-body' },
        el(
          'div',
          { className: 'welcome-featured-meta' },
          el(
            'span',
            { className: 'welcome-featured-pill' },
            `${purposeCopy ? purposeCopy.title : preset.purpose} · ${tierLabel}`,
          ),
          power.estimated_w > 0
            ? el('span', { className: 'welcome-featured-watts mono' }, `~${power.estimated_w} W`)
            : null,
        ),
        el('h3', { className: 'welcome-featured-title' }, titleText),
        el('p', { className: 'welcome-featured-spec mono' }, descText),
        el('p', { className: 'welcome-featured-highlight' }, highlightText),
        el(
          'div',
          { className: 'welcome-featured-foot' },
          priceStats.hasPrices
            ? el('span', { className: 'welcome-featured-price mono tabular-nums' }, priceStats.formattedTotal)
            : el('span', { className: 'welcome-featured-price mono' }, ''),
          el(
            'button',
            {
              id: `btn-welcome-featured-${preset.id}`,
              type: 'button',
              className: 'btn btn-accent-outline welcome-featured-btn',
              onClick: () => {
                if (typeof onApplyFeaturedPreset === 'function') {
                  onApplyFeaturedPreset(preset);
                } else {
                  onGoBuilder();
                }
              },
            },
            w.featuredLoadBtn,
            createIcon('arrowRight', 15),
          ),
        ),
      ),
    );
  }).filter(Boolean);

  return el(
    'section',
    {
      className: 'welcome-band welcome-featured-band',
      'aria-labelledby': 'welcome-featured-heading',
    },
    el(
      'header',
      { className: 'welcome-band-head' },
      el(
        'h2',
        { id: 'welcome-featured-heading', className: 'welcome-band-title' },
        w.featuredHeadingPrefix,
        el('em', { className: 'welcome-serif-accent' }, w.featuredHeadingAccent),
      ),
      el('p', { className: 'welcome-band-sub' }, w.featuredSub),
    ),
    el('div', { className: 'welcome-featured-grid', 'aria-label': w.featuredAria }, ...cards),
  );
}

/* ==================== 1. Welcome Stage (activeWindow === 'welcome') ==================== */

export function createWelcomeView({
  prefs,
  db = null,
  componentsById = null,
  pickedCount = 0,
  onStartOnboarding,
  onGoBuilder,
  onKeepCurrentBuild,
  onSwitchWindow,
  onApplyFeaturedPreset,
  onOpenAutoBuilder,
}) {
  destroyWelcomeView();

  const s = getStrings(prefs.lang);
  const w = s.welcome;
  const slides = Array.isArray(w.slides) ? w.slides : [];
  const reducedMotion = isReducedMotionPreferred();

  let currentPhase = 0;
  let inCinema = reducedMotion;

  const secondaryBtn =
    pickedCount > 0
      ? el(
          'button',
          {
            id: 'btn-welcome-keep-build',
            type: 'button',
            className: 'btn btn-accent-outline btn-welcome-secondary',
            onClick: onKeepCurrentBuild || onGoBuilder,
          },
          w.keepBuildCta(pickedCount),
        )
      : el(
          'button',
          {
            id: 'btn-welcome-continue',
            type: 'button',
            className: 'btn btn-welcome-secondary',
            onClick: onGoBuilder,
          },
          w.continueBuilderCta,
        );

  const ctaRow = el(
    'div',
    { className: 'welcome-cta-row' },
    el(
      'button',
      {
        id: 'btn-welcome-start',
        type: 'button',
        className: 'btn btn-primary btn-welcome-cta',
        onClick: onStartOnboarding,
      },
      w.startCta,
      createIcon('arrowRight', 18),
    ),
    secondaryBtn,
  );

  // Beat 1: Pure calm atmospheric editorial title (5s hold, mixed Plus Jakarta Sans + Instrument Serif italic)
  const introBlock = el(
    'div',
    { className: 'welcome-intro-beat' },
    el(
      'h1',
      { id: 'welcome-heading', className: 'welcome-headline' },
      w.headlinePrefix,
      el('em', { className: 'welcome-serif-accent welcome-accent-word' }, w.headlineAccent),
    ),
    w.subtitle ? el('p', { className: 'welcome-subtitle' }, w.subtitle) : null,
  );

  // Beat 2: Photorealistic 3D Hardware Assembly + Floating Morphing Telemetry Panel
  const phraseEl = el('h2', { className: 'cinema-phrase' }, slides[0]?.title || '');
  const captionEl = el('p', { className: 'cinema-caption' }, slides[0]?.caption || '');
  const headlineBar = el(
    'div',
    { className: 'cinema-headline-bar', 'aria-live': 'polite' },
    phraseEl,
    captionEl,
  );

  const { rig: livingRig, partStrip } = createLiving3dRig(prefs.lang);
  const rigLane = el(
    'div',
    { className: 'cinema-rig-lane' },
    el('div', { className: 'cinema-3d-stage' }, livingRig),
    partStrip,
  );
  const panelLane = el('div', { className: 'cinema-panel-lane' });

  const canvasEl = el(
    'div',
    { className: 'cinema-canvas', dataset: { phase: '0' } },
    rigLane,
    panelLane,
  );

  const cinemaStage = el(
    'section',
    {
      className: 'cinema-stage',
      'aria-label': w.slideshowAria,
      hidden: !reducedMotion,
    },
    headlineBar,
    canvasEl,
  );

  const stageCard = el(
    'section',
    {
      className: 'welcome-stage-card',
      'aria-labelledby': 'welcome-heading',
      dataset: { stage: reducedMotion ? 'reduced' : 'intro' },
    },
    introBlock,
    cinemaStage,
    ctaRow,
  );

  function scheduleNextPhase() {
    if (activePhaseTimer !== null) {
      clearTimeout(activePhaseTimer);
      activePhaseTimer = null;
    }
    if (reducedMotion || !inCinema) return;
    const ms = PHASE_DURATIONS_MS[currentPhase] || 4000;
    activePhaseTimer = window.setTimeout(() => {
      activePhaseTimer = null;
      if (!stageCard.isConnected) {
        destroyWelcomeView();
        return;
      }
      if (document.hidden || !inCinema) {
        scheduleNextPhase();
        return;
      }
      setPhase((currentPhase + 1) % slides.length);
    }, ms);
  }

  function setPhase(nextIdx) {
    currentPhase = ((nextIdx % slides.length) + slides.length) % slides.length;
    const sl = slides[currentPhase] || slides[0];
    canvasEl.dataset.phase = String(currentPhase);

    phraseEl.textContent = sl ? sl.title : '';
    captionEl.textContent = sl ? sl.caption : '';
    headlineBar.classList.remove('is-swapping');
    void headlineBar.offsetWidth;
    headlineBar.classList.add('is-swapping');

    if (currentPhase === 0) {
      livingRig.classList.remove('is-assembling');
      void livingRig.offsetWidth;
      livingRig.classList.add('is-assembling');
      clearEl(panelLane);
    } else {
      livingRig.classList.add('is-assembled');
      clearEl(panelLane);
      panelLane.appendChild(createStudioPanelContent(currentPhase, prefs.lang));
    }

    scheduleNextPhase();
  }

  function cleanupIntroTriggers() {
    if (activeIntroTimer !== null) {
      clearTimeout(activeIntroTimer);
      activeIntroTimer = null;
    }
    if (typeof activeScrollCleanup === 'function') {
      activeScrollCleanup();
      activeScrollCleanup = null;
    }
  }

  function transitionToCinema(immediate = false) {
    if (inCinema || reducedMotion) return;
    cleanupIntroTriggers();

    const finishSwap = () => {
      if (!stageCard.isConnected) return;
      inCinema = true;
      stageCard.dataset.stage = 'cinema';
      cinemaStage.hidden = false;
      setPhase(0);
    };

    stageCard.dataset.stage = 'leaving-intro';
    activeExitTimer = window.setTimeout(() => {
      activeExitTimer = null;
      finishSwap();
    }, immediate ? 220 : INTRO_EXIT_MS);
  }

  function startIntroHold() {
    cleanupIntroTriggers();
    if (reducedMotion) return;
    inCinema = false;
    stageCard.dataset.stage = 'intro';
    cinemaStage.hidden = true;
    livingRig.classList.remove('is-assembling', 'is-assembled');
    clearEl(panelLane);

    const onScrollAdvance = () => {
      transitionToCinema(true);
    };
    window.addEventListener('wheel', onScrollAdvance, { passive: true, once: true });
    activeScrollCleanup = () => {
      window.removeEventListener('wheel', onScrollAdvance);
    };

    activeIntroTimer = window.setTimeout(() => {
      activeIntroTimer = null;
      transitionToCinema(false);
    }, INTRO_HOLD_MS);
  }

  if (reducedMotion) {
    livingRig.classList.add('is-assembled');
    setPhase(3);
  } else {
    startIntroHold();
  }

  const flowBand = createFlowBand({
    w,
    pickedCount,
    onStartOnboarding,
    onGoBuilder,
    onSwitchWindow,
  });

  const showcaseBand = createFeatureCarouselBand({
    w,
    onGoBuilder,
    onSwitchWindow,
    onOpenAutoBuilder,
  });

  const featuredBand = createFeaturedBuildsBand({
    s,
    w,
    prefs,
    db,
    componentsById,
    onApplyFeaturedPreset,
    onGoBuilder,
  });

  return el(
    'div',
    { className: 'container welcome-shell' },
    stageCard,
    flowBand,
    showcaseBand,
    featuredBand,
  );
}

/* ==================== 2. Whoosh + Blurred-Background Pop-Up Tab (#onboarding-root) ==================== */

/**
 * Memutar animasi whoosh keluar pada tahap pertanyaan saat ini sebelum berganti ke tahap berikutnya.
 * Langsung memanggil onSwap() tanpa jeda bila prefers-reduced-motion aktif.
 */
export function transitionOnboardingPopupStep(root, dir, onSwap) {
  if (activePopupTransitionTimer !== null) {
    clearTimeout(activePopupTransitionTimer);
    activePopupTransitionTimer = null;
  }
  const stage = root ? root.querySelector('#onboard-question-stage') : null;
  if (!stage || isReducedMotionPreferred()) {
    onSwap();
    return;
  }
  stage.classList.remove('whoosh-in-fwd', 'whoosh-in-back');
  stage.classList.add(dir === 'back' ? 'whoosh-out-back' : 'whoosh-out-fwd');
  activePopupTransitionTimer = window.setTimeout(() => {
    activePopupTransitionTimer = null;
    onSwap();
  }, 130);
}

/**
 * Merender Pop-Up Tab 3 Langkah Pertanyaan Cepat di #onboarding-root di atas latar belakang buram.
 * Mendukung reuseSheet agar langkah 1->2->3 bertransisi mulus tanpa mengulang animasi masuk backdrop/sheet.
 */
export function renderOnboardingPopup(
  root,
  popupState,
  {
    experience = null,
    purpose = 'gaming',
    pickedCount = 0,
    db,
    componentsById,
    prefs,
    onClose,
    onBack,
    onSkip,
    onKeepCurrentBuild,
    onSelectExperience,
    onSelectPurpose,
    onChangePurposeFilter,
    onSelectPreset,
    onStartEmpty,
    onOpenAutoBuilder,
  },
) {
  if (!root) return;

  if (activePopupKeydownHandler) {
    document.removeEventListener('keydown', activePopupKeydownHandler);
    activePopupKeydownHandler = null;
  }

  const wasOpen = root.childNodes.length > 0;

  if (!popupState) {
    destroyOnboardingPopup();
    clearEl(root);
    if (wasOpen && !document.querySelector('#modal-root .modal-dialog')) {
      const target =
        (lastPopupTriggerId && document.getElementById(lastPopupTriggerId)) ||
        document.getElementById('btn-welcome-start') ||
        document.getElementById('app-main');
      lastPopupTriggerId = null;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    } else if (!wasOpen) {
      lastPopupTriggerId = null;
    }
    return;
  }

  if (popupState.triggerId) {
    lastPopupTriggerId = popupState.triggerId;
  }

  const s = getStrings(prefs.lang);
  const ob = s.onboarding;
  const safeStep = popupState.step === 2 || popupState.step === 3 ? popupState.step : 1;
  const safePurpose = ONBOARDING_PURPOSES.includes(purpose) ? purpose : 'gaming';
  const dir = popupState.dir || 'fwd';

  const stepBars = [1, 2, 3].map((idx) =>
    el('span', {
      className:
        idx < safeStep
          ? 'onboard-step-bar onboard-step-bar--done'
          : idx === safeStep
            ? 'onboard-step-bar onboard-step-bar--current'
            : 'onboard-step-bar',
      'aria-hidden': 'true',
    }),
  );

  const topRightBtn =
    pickedCount > 0
      ? el(
          'button',
          {
            id: 'btn-onboard-top-keep',
            type: 'button',
            className: 'btn btn-accent-outline btn-sm',
            onClick: onKeepCurrentBuild,
          },
          ob.keepCurrentBtn(pickedCount),
        )
      : el(
          'button',
          {
            id: 'btn-onboard-skip',
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            onClick: onSkip,
          },
          ob.skipBtn,
        );

  const topBar = el(
    'div',
    { className: 'onboard-topbar' },
    el(
      'button',
      {
        id: 'btn-onboard-back',
        type: 'button',
        className: 'btn btn-sm',
        onClick: safeStep === 1 ? onClose : onBack,
      },
      createIcon(safeStep === 1 ? 'close' : 'arrowLeft', 15),
      safeStep === 1 ? ob.closeBtn : ob.backBtn,
    ),
    el(
      'div',
      { className: 'onboard-progress-wrap' },
      el('span', { className: 'onboard-step-label mono' }, ob.stepCounter(safeStep, 3)),
      el('div', { className: 'onboard-step-bars' }, stepBars),
    ),
    topRightBtn,
  );

  const stageAnimClass =
    dir === 'back'
      ? 'onboard-question-stage whoosh-in-back'
      : dir === 'fwd'
        ? 'onboard-question-stage whoosh-in-fwd'
        : 'onboard-question-stage';

  let stageNode = null;

  if (safeStep === 1) {
    /* Only highlight an option chosen during THIS popup session (resets cleanly on reopen!) */
    const activeExp = popupState.sessionExperience !== undefined ? popupState.sessionExperience : null;
    const cards = VALID_EXPERIENCES.map((expKey) => {
      const copy = ob.experiences[expKey];
      const isSelected = activeExp === expKey;
      return el(
        'button',
        {
          id: `btn-exp-${expKey}`,
          type: 'button',
          className: isSelected
            ? 'onboard-choice-card onboard-choice-card--selected'
            : 'onboard-choice-card',
          'aria-pressed': String(isSelected),
          onClick: (e) => {
            if (e.currentTarget instanceof HTMLElement) e.currentTarget.blur();
            onSelectExperience(expKey);
          },
        },
        createExperienceSvg(expKey),
        el(
          'div',
          { className: 'onboard-choice-head' },
          el('span', { className: 'onboard-choice-title' }, copy.title),
          el('span', { className: 'onboard-choice-tag' }, copy.badge),
        ),
        el('p', { className: 'onboard-choice-desc' }, copy.desc),
      );
    });

    stageNode = el(
      'div',
      { id: 'onboard-question-stage', className: stageAnimClass },
      el(
        'div',
        { className: 'onboard-heading-block' },
        el('h2', { id: 'onboard-step-heading', className: 'onboard-title', tabindex: '-1' }, ob.step1Title),
        el('p', { className: 'onboard-sub' }, ob.step1Sub),
      ),
      el('div', { className: 'onboard-choice-grid' }, cards),
    );
  } else if (safeStep === 2) {
    const activePurp = popupState.sessionPurpose !== undefined ? popupState.sessionPurpose : null;
    const cards = ONBOARDING_PURPOSES.map((purposeKey) => {
      const copy = ob.purposes[purposeKey];
      const isSelected = activePurp === purposeKey;
      return el(
        'button',
        {
          id: `btn-purpose-${purposeKey}`,
          type: 'button',
          className: isSelected
            ? 'onboard-choice-card onboard-choice-card--selected'
            : 'onboard-choice-card',
          'aria-pressed': String(isSelected),
          onClick: (e) => {
            if (e.currentTarget instanceof HTMLElement) e.currentTarget.blur();
            onSelectPurpose(purposeKey);
          },
        },
        createPurposeSvg(purposeKey),
        el(
          'div',
          { className: 'onboard-choice-head' },
          el('span', { className: 'onboard-choice-title' }, copy.title),
          el('span', { className: 'onboard-choice-tag' }, copy.badge),
        ),
        el('p', { className: 'onboard-choice-desc' }, copy.desc),
      );
    });

    stageNode = el(
      'div',
      { id: 'onboard-question-stage', className: stageAnimClass },
      el(
        'div',
        { className: 'onboard-heading-block' },
        el('h2', { id: 'onboard-step-heading', className: 'onboard-title', tabindex: '-1' }, ob.step2Title),
        el('p', { className: 'onboard-sub' }, ob.step2Sub),
      ),
      el('div', { className: 'onboard-choice-grid' }, cards),
    );
  } else {
    const purposeTabs = el(
      'div',
      { className: 'onboard-purpose-tabs', role: 'group', 'aria-label': ob.purposeFilterAria },
      ONBOARDING_PURPOSES.map((pKey) =>
        el(
          'button',
          {
            id: `btn-step3-purpose-${pKey}`,
            type: 'button',
            className: 'prefs-choice-btn',
            'aria-pressed': String(safePurpose === pKey),
            onClick: () => onChangePurposeFilter(pKey),
          },
          ob.purposes[pKey].title,
        ),
      ),
    );

    const effectivePriceMode = prefs.priceMode === 'off' ? 'idr' : prefs.priceMode;
    const presets = getOnboardingPresetsByPurpose(safePurpose);

    const presetCards = presets.map((preset) => {
      const priceStats = calculateBuildPriceStats(
        preset.build,
        componentsById,
        effectivePriceMode,
        prefs.lang,
      );
      const power = estimatePower(preset.build, db);
      const heroCompId = preset.build.gpu || preset.build.cpu;
      const heroComp = heroCompId ? componentsById.get(heroCompId) : null;
      const heroVisual = createPartVisual(heroComp, {
        category: preset.build.gpu ? 'gpu' : 'cpu',
        size: 'lg',
      });

      const tierLabel = ob.tiers[preset.tier] || preset.tier;
      const titleText = preset.title[prefs.lang] || preset.title.id;
      const descText = preset.desc[prefs.lang] || preset.desc.id;
      const highlightText = preset.highlight[prefs.lang] || preset.highlight.id;

      return el(
        'article',
        {
          className:
            preset.tier === 'balanced'
              ? 'onboard-preset-card onboard-preset-card--featured'
              : 'onboard-preset-card',
        },
        el(
          'div',
          { className: 'onboard-preset-top' },
          el('span', { className: 'onboard-choice-tag' }, tierLabel),
          power.estimated_w > 0
            ? el('span', { className: 'onboard-power-chip mono' }, ob.powerTag(power.estimated_w))
            : null,
        ),
        el('div', { className: 'onboard-preset-visual-row' }, heroVisual),
        el('h3', { className: 'onboard-preset-title' }, titleText),
        el('p', { className: 'onboard-preset-spec mono' }, descText),
        el('p', { className: 'onboard-preset-highlight' }, highlightText),
        priceStats.hasPrices
          ? el('div', { className: 'onboard-preset-price tabular-nums' }, priceStats.formattedTotal)
          : null,
        el(
          'button',
          {
            id: `btn-preset-pick-${preset.id}`,
            type: 'button',
            className: 'btn btn-accent-outline onboard-preset-btn',
            onClick: () => onSelectPreset(preset),
          },
          ob.usePresetBtn,
        ),
      );
    });

    const bottomStrip = el(
      'div',
      { className: 'onboard-empty-strip' },
      el(
        'div',
        { className: 'onboard-empty-copy' },
        el(
          'h3',
          { className: 'onboard-empty-title' },
          pickedCount > 0 ? ob.keepCardTitle(pickedCount) : ob.emptyCardTitle,
        ),
        el(
          'p',
          { className: 'onboard-empty-desc' },
          pickedCount > 0 ? ob.keepHint : ob.emptyCardDesc,
        ),
      ),
      el(
        'div',
        { className: 'onboard-bottom-actions' },
        pickedCount > 0
          ? el(
              'button',
              {
                id: 'btn-onboard-keep-build',
                type: 'button',
                className: 'btn btn-primary',
                onClick: onKeepCurrentBuild,
              },
              ob.keepCurrentBtn(pickedCount),
            )
          : null,
        typeof onOpenAutoBuilder === 'function'
          ? el(
              'button',
              {
                id: 'btn-onboard-autobuilder',
                type: 'button',
                className: 'btn btn-accent-outline',
                onClick: onOpenAutoBuilder,
              },
              createIcon('sliders', 15),
              s.advisor.step3AutoBuildBtn,
            )
          : null,
        el(
          'button',
          {
            id: 'btn-onboard-empty',
            type: 'button',
            className: 'btn',
            onClick: onStartEmpty,
          },
          ob.emptyCardTitle,
          createIcon('arrowRight', 15),
        ),
      ),
    );

    stageNode = el(
      'div',
      { id: 'onboard-question-stage', className: stageAnimClass },
      el(
        'div',
        { className: 'onboard-heading-block' },
        el('h2', { id: 'onboard-step-heading', className: 'onboard-title', tabindex: '-1' }, ob.step3Title),
        el('p', { className: 'onboard-sub' }, ob.step3Sub),
        purposeTabs,
      ),
      el('div', { className: 'onboard-preset-grid' }, presetCards),
      bottomStrip,
    );
  }

  let sheet = popupState.reuseSheet ? root.querySelector('.onboard-popup-sheet') : null;

  if (sheet) {
    clearEl(sheet);
    sheet.append(topBar, stageNode);
  } else {
    clearEl(root);
    sheet = el(
      'div',
      {
        className: 'onboard-popup-sheet',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'onboard-step-heading',
      },
      topBar,
      stageNode,
    );

    const backdrop = el(
      'div',
      {
        className: 'onboard-popup-backdrop',
        onClick: (e) => {
          if (e.target === backdrop) onClose();
        },
      },
      sheet,
    );

    root.appendChild(backdrop);
  }

  const activeSheet = sheet;
  activePopupKeydownHandler = (e) => {
    if (document.querySelector('#modal-root .modal-dialog')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusableElements(activeSheet);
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
  document.addEventListener('keydown', activePopupKeydownHandler);

  if (!document.querySelector('#modal-root .modal-dialog')) {
    window.requestAnimationFrame(() => {
      const focusEl =
        (popupState.focusTargetId && document.getElementById(popupState.focusTargetId)) ||
        document.getElementById('onboard-step-heading');
      if (focusEl && typeof focusEl.focus === 'function') {
        focusEl.focus({ preventScroll: true });
      }
    });
  }
}
