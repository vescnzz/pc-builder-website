/**
 * Render #app-header (dengan 4 Swatch Aksen 1-Klik, Toggle Dark/Light 1-Klik,
 * Toggle Bahasa ID|EN, dan Popover Personalisasi Lengkap), #app-banner, dan #app-footer.
 */

import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';

let activePopoverOutsideClick = null;
let activePopoverEscape = null;

function detachPopoverListeners() {
  if (activePopoverOutsideClick) {
    document.removeEventListener('mousedown', activePopoverOutsideClick);
    activePopoverOutsideClick = null;
  }
  if (activePopoverEscape) {
    document.removeEventListener('keydown', activePopoverEscape);
    activePopoverEscape = null;
  }
}

export function renderHeader(
  container,
  {
    prefs,
    prefsOpen,
    savedCount,
    onTogglePrefsOpen,
    onUpdatePrefs,
    onOpenSaveModal,
  },
) {
  if (!container) return;
  detachPopoverListeners();
  clearEl(container);

  const s = getStrings(prefs.lang);
  const skipLink = document.querySelector('.skip-link');
  if (skipLink) skipLink.textContent = s.skipLink;

  const accentChoices = [
    { key: 'cyan', label: s.accentCyan },
    { key: 'crimson', label: s.accentCrimson },
    { key: 'emerald', label: s.accentEmerald },
    { key: 'amber', label: s.accentAmber },
  ];

  // 1. 4 Swatch Warna Aksen 1-Klik langsung di Header
  const quickSwatches = el(
    'div',
    {
      className: 'quick-swatch-bar',
      role: 'group',
      'aria-label': s.quickAccentLabel,
    },
    accentChoices.map((item) =>
      el(
        'button',
        {
          id: `header-accent-${item.key}`,
          type: 'button',
          className: 'quick-swatch-btn',
          title: `${s.accentLabel}: ${item.label}`,
          'aria-label': `${s.accentLabel}: ${item.label}`,
          'aria-pressed': String(prefs.accent === item.key),
          onClick: () => {
            if (prefs.accent !== item.key) onUpdatePrefs({ accent: item.key });
          },
        },
        el('span', { className: `swatch-dot swatch-dot--${item.key}`, 'aria-hidden': 'true' }),
      ),
    ),
  );

  // 2. Toggle Dark/Light 1-Klik langsung di Header
  const isDark = prefs.theme === 'dark';
  const quickThemeBtn = el(
    'button',
    {
      id: 'btn-toggle-theme',
      type: 'button',
      className: 'btn btn-icon btn-sm',
      title: isDark ? s.quickThemeToLight : s.quickThemeToDark,
      'aria-label': isDark ? s.quickThemeToLight : s.quickThemeToDark,
      onClick: () => onUpdatePrefs({ theme: isDark ? 'light' : 'dark' }),
    },
    createIcon(isDark ? 'sun' : 'moon', 15),
  );

  // 3. Toggle Bahasa ID | EN
  const langSwitch = el(
    'div',
    {
      className: 'segmented-control',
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

  // 4. Tombol Popover Personalisasi Lengkap (Tema, Aksen, Kepadatan, Tampilan Harga)
  const prefsBtn = el(
    'button',
    {
      id: 'btn-open-prefs',
      type: 'button',
      className: prefsOpen ? 'btn btn-accent-outline btn-sm' : 'btn btn-sm',
      'aria-expanded': String(Boolean(prefsOpen)),
      'aria-controls': 'prefs-popover',
      'aria-haspopup': 'dialog',
      onClick: () => onTogglePrefsOpen(!prefsOpen),
    },
    createIcon('sliders', 15),
    s.appearanceBtn,
  );

  const popoverEl = prefsOpen
    ? el(
        'div',
        {
          id: 'prefs-popover',
          className: 'prefs-popover',
          role: 'dialog',
          'aria-label': s.appearanceTitle,
        },
        el(
          'div',
          { className: 'prefs-popover-header' },
          el('h2', { className: 'prefs-popover-title' }, s.appearanceTitle),
          el(
            'button',
            {
              type: 'button',
              className: 'btn btn-ghost btn-icon btn-sm',
              'aria-label': s.modalClose,
              onClick: () => {
                onTogglePrefsOpen(false);
                const trigger = document.getElementById('btn-open-prefs');
                if (trigger) trigger.focus();
              },
            },
            createIcon('close', 14),
          ),
        ),
        el(
          'div',
          { className: 'prefs-group' },
          el('span', { className: 'prefs-label' }, s.themeLabel),
          el(
            'div',
            { className: 'prefs-option-row', role: 'group', 'aria-label': s.themeLabel },
            el(
              'button',
              {
                id: 'pref-theme-dark',
                type: 'button',
                className: 'prefs-choice-btn',
                'aria-pressed': String(prefs.theme === 'dark'),
                onClick: () => onUpdatePrefs({ theme: 'dark' }),
              },
              createIcon('moon', 14),
              s.themeDark,
            ),
            el(
              'button',
              {
                id: 'pref-theme-light',
                type: 'button',
                className: 'prefs-choice-btn',
                'aria-pressed': String(prefs.theme === 'light'),
                onClick: () => onUpdatePrefs({ theme: 'light' }),
              },
              createIcon('sun', 14),
              s.themeLight,
            ),
          ),
        ),
        el(
          'div',
          { className: 'prefs-group' },
          el('span', { className: 'prefs-label' }, s.accentLabel),
          el(
            'div',
            { className: 'prefs-option-row', role: 'group', 'aria-label': s.accentLabel },
            accentChoices.map((item) =>
              el(
                'button',
                {
                  id: `pref-accent-${item.key}`,
                  type: 'button',
                  className: 'prefs-choice-btn',
                  'aria-pressed': String(prefs.accent === item.key),
                  onClick: () => onUpdatePrefs({ accent: item.key }),
                },
                el('span', { className: `swatch-dot swatch-dot--${item.key}`, 'aria-hidden': 'true' }),
                item.label,
              ),
            ),
          ),
        ),
        el(
          'div',
          { className: 'prefs-group' },
          el('span', { className: 'prefs-label' }, s.densityLabel),
          el(
            'div',
            { className: 'prefs-option-row', role: 'group', 'aria-label': s.densityLabel },
            el(
              'button',
              {
                id: 'pref-density-comfortable',
                type: 'button',
                className: 'prefs-choice-btn',
                'aria-pressed': String(prefs.density === 'comfortable'),
                onClick: () => onUpdatePrefs({ density: 'comfortable' }),
              },
              s.densityComfortable,
            ),
            el(
              'button',
              {
                id: 'pref-density-compact',
                type: 'button',
                className: 'prefs-choice-btn',
                'aria-pressed': String(prefs.density === 'compact'),
                onClick: () => onUpdatePrefs({ density: 'compact' }),
              },
              s.densityCompact,
            ),
          ),
        ),
        el(
          'div',
          { className: 'prefs-group' },
          el('span', { className: 'prefs-label' }, s.priceLabel),
          el(
            'div',
            { className: 'prefs-option-row prefs-option-row--three', role: 'group', 'aria-label': s.priceLabel },
            el(
              'button',
              {
                id: 'pref-price-idr',
                type: 'button',
                className: 'prefs-choice-btn',
                'aria-pressed': String(prefs.priceMode === 'idr'),
                onClick: () => onUpdatePrefs({ priceMode: 'idr' }),
              },
              s.priceIdr,
            ),
            el(
              'button',
              {
                id: 'pref-price-usd',
                type: 'button',
                className: 'prefs-choice-btn',
                'aria-pressed': String(prefs.priceMode === 'usd'),
                onClick: () => onUpdatePrefs({ priceMode: 'usd' }),
              },
              s.priceUsd,
            ),
            el(
              'button',
              {
                id: 'pref-price-off',
                type: 'button',
                className: 'prefs-choice-btn',
                'aria-pressed': String(prefs.priceMode === 'off'),
                onClick: () => onUpdatePrefs({ priceMode: 'off' }),
              },
              s.priceOff,
            ),
          ),
        ),
      )
    : null;

  const prefsAnchor = el('div', { className: 'prefs-anchor' }, prefsBtn, popoverEl);

  const headerSaveBtn = el(
    'button',
    {
      id: 'btn-header-save',
      type: 'button',
      className: 'btn btn-sm',
      onClick: onOpenSaveModal,
    },
    createIcon('save', 14),
    savedCount > 0 ? `${s.savedBuildsBtn} (${savedCount})` : s.savedBuildsBtn,
  );

  const inner = el(
    'div',
    { className: 'container header-inner' },
    el(
      'div',
      { className: 'brand-group' },
      el(
        'div',
        { className: 'brand' },
        el('span', { className: 'brand-mark', 'aria-hidden': 'true' }, createIcon('cpuChip', 15)),
        el('h1', { className: 'brand-title' }, s.appTitle),
        el('span', { className: 'brand-version' }, s.versionTag),
      ),
    ),
    el(
      'div',
      { className: 'header-controls' },
      quickSwatches,
      quickThemeBtn,
      langSwitch,
      prefsAnchor,
      headerSaveBtn,
    ),
  );

  container.appendChild(inner);

  if (prefsOpen) {
    activePopoverOutsideClick = (e) => {
      if (!prefsAnchor.contains(e.target)) {
        onTogglePrefsOpen(false);
      }
    };
    activePopoverEscape = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onTogglePrefsOpen(false);
        const trigger = document.getElementById('btn-open-prefs');
        if (trigger) trigger.focus();
      }
    };
    document.addEventListener('mousedown', activePopoverOutsideClick);
    document.addEventListener('keydown', activePopoverEscape);
  }
}

export function renderBanner(
  container,
  {
    lang,
    usingStubData,
    loadError,
    bannerNotice,
    sampleNoteDismissed,
    dbNote,
    onDismissNotice,
    onDismissSampleNote,
  },
) {
  if (!container) return;
  clearEl(container);

  const s = getStrings(lang);
  const items = [];

  if (usingStubData) {
    items.push(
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
    );
  }

  if (bannerNotice && bannerNotice.message) {
    const type = bannerNotice.type || 'info';
    const iconName =
      type === 'error' ? 'error' : type === 'warning' ? 'warning' : type === 'ok' ? 'check' : 'info';
    const labelText =
      type === 'error'
        ? `${s.toastError}:`
        : type === 'warning'
          ? `${s.toastWarning}:`
          : type === 'ok'
            ? `${s.toastOk}:`
            : `${s.toastInfo}:`;

    items.push(
      el(
        'div',
        {
          className: `banner-item banner-item--${type}`,
          role: type === 'error' || type === 'warning' ? 'alert' : 'status',
        },
        el(
          'div',
          { className: 'banner-item-content' },
          createIcon(iconName, 16),
          el('p', {}, el('strong', { className: 'banner-label' }, labelText), bannerNotice.message),
        ),
        bannerNotice.dismissible !== false
          ? el(
              'button',
              {
                type: 'button',
                className: 'btn btn-ghost btn-icon btn-sm',
                'aria-label': s.bannerClose,
                onClick: onDismissNotice,
              },
              createIcon('close', 14),
            )
          : null,
      ),
    );
  }

  if (!sampleNoteDismissed && !usingStubData) {
    const safeNote =
      lang === 'id' && typeof dbNote === 'string' && dbNote.trim() && !/\u2014/.test(dbNote)
        ? dbNote.trim()
        : s.bannerInfoFallback;

    items.push(
      el(
        'div',
        { className: 'banner-item' },
        el(
          'div',
          { className: 'banner-item-content' },
          createIcon('info', 15),
          el('p', {}, el('strong', { className: 'banner-label' }, s.bannerInfoTitle), safeNote),
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-ghost btn-icon btn-sm',
            'aria-label': s.bannerClose,
            onClick: onDismissSampleNote,
          },
          createIcon('close', 14),
        ),
      ),
    );
  }

  if (items.length === 0) return;
  container.appendChild(el('div', { className: 'container banner-stack' }, ...items));
}

export function renderFooter(container, { lang, totalComponents, usingStubData }) {
  if (!container) return;
  clearEl(container);

  const s = getStrings(lang);
  container.appendChild(
    el(
      'div',
      { className: 'container footer-inner' },
      el('p', {}, s.footerLeft),
      el(
        'p',
        { className: 'mono' },
        usingStubData ? s.footerRightStub(totalComponents) : s.footerRightLive(totalComponents),
      ),
    ),
  );
}
