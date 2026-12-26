/**
 * Render #app-header (aPart City v5.1 Tactile Hardware Neumorphism 2.0):
 * - Compact 2-row Mobile / single-row Desktop (>=1020px) header (audit-001 #2, #3)
 * - Recessed 3-window pill switch with smooth gliding accent thumb (PC Builder | Monitor | FPS)
 * - Quick Dark Graphite / Cool Porcelain theme toggle + ID|EN + Saved Builds + Settings
 * - #app-banner (empty except stub fallback) & single-line #app-footer
 */

import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { syncGlidingThumb } from './effects.js';

let lastNavThumbRect = null;
let activeResizeBound = false;
let activeNavResizeObserver = null;

export function renderHeader(
  container,
  {
    prefs,
    activeWindow,
    settingsOpen,
    showcaseOpen,
    savedCount,
    canQuickContinue = false,
    pickedCount = 0,
    onSwitchWindow,
    onKeepCurrentBuild,
    onGoWelcome,
    onOpenSettings,
    onOpenShowcase,
    onUpdatePrefs,
  },
) {
  if (!container) return;
  clearEl(container);

  const s = getStrings(prefs.lang);
  const skipLink = document.querySelector('.skip-link');
  if (skipLink) skipLink.textContent = s.skipLink;

  const isWelcomeMode = activeWindow === 'welcome' || activeWindow === 'onboarding';
  const navThumb = el('span', { className: 'nav-gliding-thumb', 'aria-hidden': 'true' });

  const navItems = [
    { key: 'builder', id: 'btn-win-builder', full: s.navBuilder, short: 'Builder', icon: 'wrench' },
    { key: 'monitor', id: 'btn-win-monitor', full: s.navMonitor, short: 'Monitor', icon: 'monitor' },
    { key: 'fps', id: 'btn-win-fps', full: s.navFps, short: 'FPS', icon: 'fpsMeter' },
  ];

  let activeNavBtn = null;
  const windowNav = el(
    'nav',
    {
      className: 'window-nav window-nav--has-thumb',
      'aria-label': s.navWindowLabel,
    },
    navThumb,
    navItems.map((item) => {
      const isActive = activeWindow === item.key;
      const btn = el(
        'button',
        {
          id: item.id,
          type: 'button',
          className: isActive ? 'window-nav-btn window-nav-btn--active' : 'window-nav-btn',
          'aria-current': isActive ? 'page' : null,
          onClick: () => onSwitchWindow(item.key),
        },
        createIcon(item.icon, 16),
        el('span', { className: 'nav-label-full' }, item.full),
        el('span', { className: 'nav-label-short' }, item.short),
      );
      if (isActive) activeNavBtn = btn;
      return btn;
    }),
  );

  // Quick Theme Toggle (Dark Graphite <-> Cool Porcelain) directly accessible in header
  const isDark = prefs.theme !== 'light';
  const nextThemeLabel = `${s.themeLabel}: ${isDark ? s.themeLight : s.themeDark}`;
  const themeToggleBtn = el(
    'button',
    {
      id: 'btn-header-theme-toggle',
      type: 'button',
      className: 'btn btn-header-action btn-icon btn-sm',
      'aria-label': nextThemeLabel,
      title: nextThemeLabel,
      onClick: () => onUpdatePrefs({ theme: isDark ? 'light' : 'dark' }),
    },
    createIcon(isDark ? 'sun' : 'moon', 16),
  );

  // Toggle Bahasa ID | EN (shown >=768px in header; always available inside Settings)
  const langSwitch = el(
    'div',
    {
      className: 'segmented-control header-lang-switch',
      role: 'group',
      'aria-label': s.langSwitchLabel,
    },
    el(
      'button',
      {
        id: 'btn-lang-id',
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(prefs.lang === 'id'),
        onClick: () => {
          if (prefs.lang !== 'id') onUpdatePrefs({ lang: 'id' });
        },
      },
      'ID',
    ),
    el(
      'button',
      {
        id: 'btn-lang-en',
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(prefs.lang === 'en'),
        onClick: () => {
          if (prefs.lang !== 'en') onUpdatePrefs({ lang: 'en' });
        },
      },
      'EN',
    ),
  );

  // Saved Builds button (shown >=1180px in header so 1024px desktop stays strictly 1 row; active bar & summary also expose it)
  const showcaseBtn = el(
    'button',
    {
      id: 'btn-open-showcase',
      type: 'button',
      className: showcaseOpen
        ? 'btn btn-accent-outline btn-header-action btn-header-action--active header-showcase-btn btn-sm'
        : 'btn btn-header-action header-showcase-btn btn-sm',
      'aria-expanded': String(Boolean(showcaseOpen)),
      'aria-haspopup': 'dialog',
      onClick: () => onOpenShowcase('__active__', 'btn-open-showcase'),
    },
    createIcon('save', 15),
    savedCount > 0 ? `${s.showcaseBtn} · ${savedCount}` : s.showcaseBtn,
  );

  const settingsBtn = el(
    'button',
    {
      id: 'btn-open-settings',
      type: 'button',
      className: settingsOpen ? 'btn btn-settings btn-settings--open btn-sm' : 'btn btn-settings btn-sm',
      'aria-expanded': String(Boolean(settingsOpen)),
      'aria-haspopup': 'dialog',
      'aria-label': s.settingsBtn,
      onClick: () => onOpenSettings('btn-open-settings'),
    },
    createIcon('gear', 16),
    el('span', { className: 'header-util-label' }, s.settingsBtn),
  );

  // Avoid repeating "Keep N active parts" on Welcome (audit-001 #17; Welcome hero owns that button)
  const quickBuilderBtn =
    isWelcomeMode && pickedCount === 0 && canQuickContinue
      ? el(
          'button',
          {
            id: 'btn-header-go-builder',
            type: 'button',
            className: 'btn btn-header-action btn-header-go-builder btn-sm',
            onClick: () => onSwitchWindow('builder'),
          },
          createIcon('wrench', 15),
          s.headerGoBuilder,
        )
      : null;

  const wordmarkContent = [
    el('span', { className: 'brand-word-light' }, 'aPart'),
    ' ',
    el('span', { className: 'brand-word-heavy' }, 'City'),
  ];

  let brandTitleNode = null;
  if (isWelcomeMode) {
    brandTitleNode =
      activeWindow === 'onboarding' && typeof onGoWelcome === 'function'
        ? el(
            'div',
            { className: 'brand-title' },
            el(
              'button',
              {
                id: 'btn-brand-welcome',
                type: 'button',
                className: 'brand-home-btn',
                'aria-label': s.brandWelcomeAria,
                onClick: onGoWelcome,
              },
              wordmarkContent,
            ),
          )
        : el('div', { className: 'brand-title' }, wordmarkContent);
  } else {
    brandTitleNode = el(
      'h1',
      { className: 'brand-title' },
      typeof onGoWelcome === 'function'
        ? el(
            'button',
            {
              id: 'btn-brand-welcome',
              type: 'button',
              className: 'brand-home-btn',
              'aria-label': s.brandWelcomeAria,
              onClick: onGoWelcome,
            },
            wordmarkContent,
          )
        : wordmarkContent,
    );
  }

  const utilChildren = isWelcomeMode
    ? [quickBuilderBtn, langSwitch, themeToggleBtn, settingsBtn]
    : [langSwitch, showcaseBtn, themeToggleBtn, settingsBtn];

  const inner = el(
    'div',
    { className: 'container header-inner' },
    el(
      'div',
      { className: 'header-hero-row' },
      el(
        'div',
        { className: 'header-top-row' },
        el(
          'div',
          { className: 'brand-copy' },
          el(
            'div',
            { className: 'brand-title-line' },
            brandTitleNode,
            el('span', { className: 'brand-version' }, s.versionTag),
          ),
        ),
        el('div', { className: 'header-utils' }, utilChildren),
      ),
      isWelcomeMode ? null : windowNav,
    ),
  );

  container.appendChild(inner);
  container.appendChild(el('div', { className: 'header-circuit-trace', 'aria-hidden': 'true' }));

  if (activeNavResizeObserver) {
    activeNavResizeObserver.disconnect();
    activeNavResizeObserver = null;
  }

  if (!isWelcomeMode && activeNavBtn) {
    window.requestAnimationFrame(() => {
      const nextRect = syncGlidingThumb(windowNav, activeNavBtn, navThumb, lastNavThumbRect);
      if (nextRect) lastNavThumbRect = nextRect;
    });
    if (typeof ResizeObserver === 'function') {
      let initialized = false;
      activeNavResizeObserver = new ResizeObserver(() => {
        if (!initialized) {
          initialized = true;
          return;
        }
        if (windowNav.isConnected && activeNavBtn.isConnected) {
          const snapped = syncGlidingThumb(windowNav, activeNavBtn, navThumb, null);
          if (snapped) lastNavThumbRect = snapped;
        }
      });
      activeNavResizeObserver.observe(windowNav);
    }
  } else {
    lastNavThumbRect = null;
  }

  if (!activeResizeBound && typeof window !== 'undefined') {
    activeResizeBound = true;
    window.addEventListener('resize', () => {
      const navEl = document.querySelector('#app-header .window-nav');
      const thumbEl = navEl ? navEl.querySelector('.nav-gliding-thumb') : null;
      const curBtn = navEl ? navEl.querySelector('.window-nav-btn--active') : null;
      if (navEl && thumbEl && curBtn) {
        lastNavThumbRect = syncGlidingThumb(navEl, curBtn, thumbEl, null);
      }
    });
  }
}

export function renderBanner(container, { lang, usingStubData, loadError }) {
  if (!container) return;
  clearEl(container);
  if (!usingStubData) return;

  const s = getStrings(lang);
  container.appendChild(
    el(
      'div',
      { className: 'container banner-stack' },
      el(
        'div',
        { className: 'banner-item banner-item--warning', role: 'alert' },
        el(
          'div',
          { className: 'banner-item-content' },
          createIcon('warning', 16),
          el('p', {}, el('strong', { className: 'banner-label' }, s.bannerStubTitle), s.bannerStubBody(loadError)),
        ),
      ),
    ),
  );
}

export function renderFooter(container, { lang }) {
  if (!container) return;
  clearEl(container);

  const s = getStrings(lang);
  container.appendChild(
    el(
      'div',
      { className: 'container footer-inner' },
      el('p', { className: 'footer-note' }, s.footerLeft),
    ),
  );
}
