/**
 * Tab Pengaturan Penuh dengan Ikon Gear di #settings-root (aPart City v3.0).
 * Latar belakang buram (backdrop-filter: blur(8px)), fokus terperangkap,
 * dan tombol Escape / tutup mengembalikan fokus ke #btn-open-settings.
 *
 * Mencakup:
 * - Tema Gelap / Terang (v2.1 default Dark), 4 Aksen, Kepadatan,
 *   Bahasa ID/EN, Tampilan Harga (default IDR Ref. Tokopedia)
 * - Toggle showIgpuWarning (peringatan CPU tanpa iGPU)
 * - Toggle showComponentDescriptions (deskripsi pengenalan tiap komponen untuk pemula)
 */

import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';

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

export function renderSettingsTab(
  root,
  isOpen,
  { prefs, triggerId, onClose, onUpdatePrefs, onRetakeOnboarding, onOpenWelcome },
) {
  if (!root) return;
  detachListeners();

  const wasOpen = root.childNodes.length > 0;

  if (!isOpen) {
    clearEl(root);
    if (wasOpen) {
      const target = document.getElementById(lastTriggerId || 'btn-open-settings') || document.getElementById('app-main');
      lastTriggerId = null;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
    return;
  }

  if (triggerId) lastTriggerId = triggerId;

  const activeIdBefore =
    document.activeElement instanceof HTMLElement && root.contains(document.activeElement)
      ? document.activeElement.id
      : null;

  clearEl(root);
  const s = getStrings(prefs.lang);

  const accentChoices = [
    { key: 'cyan', label: s.accentCyan },
    { key: 'crimson', label: s.accentCrimson },
    { key: 'emerald', label: s.accentEmerald },
    { key: 'amber', label: s.accentAmber },
  ];

  const closeBtn = el(
    'button',
    {
      id: 'settings-close-btn',
      type: 'button',
      className: 'btn btn-ghost btn-icon btn-sm',
      'aria-label': s.modalClose,
      onClick: onClose,
    },
    createIcon('close', 18),
  );

  const visualSection = el(
    'section',
    { className: 'settings-section', 'aria-labelledby': 'settings-visual-heading' },
    el('h3', { id: 'settings-visual-heading', className: 'settings-section-title' }, s.settingsSectionVisual),
    el(
      'div',
      { className: 'settings-grid' },
      // Tema (Dark default pertama, Light kedua)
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
            createIcon('moon', 15),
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
            createIcon('sun', 15),
            s.themeLight,
          ),
        ),
      ),
      // Bahasa
      el(
        'div',
        { className: 'prefs-group' },
        el('span', { className: 'prefs-label' }, s.langSwitchLabel),
        el(
          'div',
          { className: 'prefs-option-row', role: 'group', 'aria-label': s.langSwitchLabel },
          el(
            'button',
            {
              id: 'pref-lang-id',
              type: 'button',
              className: 'prefs-choice-btn',
              'aria-pressed': String(prefs.lang === 'id'),
              onClick: () => onUpdatePrefs({ lang: 'id' }),
            },
            s.langNameId || 'Bahasa Indonesia',
          ),
          el(
            'button',
            {
              id: 'pref-lang-en',
              type: 'button',
              className: 'prefs-choice-btn',
              'aria-pressed': String(prefs.lang === 'en'),
              onClick: () => onUpdatePrefs({ lang: 'en' }),
            },
            s.langNameEn || 'English',
          ),
        ),
      ),
      // 4 Aksen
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
      // Kepadatan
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
    ),
    // Tampilan Harga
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
  );

  // Bagian Peringatan & Deskripsi Pemula (2 Toggle Baru v2.0)
  const beginnerSection = el(
    'section',
    { className: 'settings-section', 'aria-labelledby': 'settings-beginner-heading' },
    el('h3', { id: 'settings-beginner-heading', className: 'settings-section-title' }, s.settingsSectionBeginner),
    el(
      'div',
      { className: 'toggle-setting-row' },
      el(
        'div',
        { className: 'toggle-setting-copy' },
        el('span', { className: 'toggle-setting-title', id: 'lbl-toggle-igpu' }, s.toggleIgpuTitle),
        el('p', { className: 'toggle-setting-desc' }, s.toggleIgpuDesc),
      ),
      el(
        'button',
        {
          id: 'pref-toggle-igpu',
          type: 'button',
          role: 'switch',
          className: 'switch-btn',
          'aria-labelledby': 'lbl-toggle-igpu',
          'aria-checked': String(Boolean(prefs.showIgpuWarning)),
          onClick: () => onUpdatePrefs({ showIgpuWarning: !prefs.showIgpuWarning }),
        },
        prefs.showIgpuWarning ? s.switchOn : s.switchOff,
      ),
    ),
    el(
      'div',
      { className: 'toggle-setting-row' },
      el(
        'div',
        { className: 'toggle-setting-copy' },
        el('span', { className: 'toggle-setting-title', id: 'lbl-toggle-desc' }, s.toggleDescTitle),
        el('p', { className: 'toggle-setting-desc' }, s.toggleDescDesc),
      ),
      el(
        'button',
        {
          id: 'pref-toggle-desc',
          type: 'button',
          role: 'switch',
          className: 'switch-btn',
          'aria-labelledby': 'lbl-toggle-desc',
          'aria-checked': String(Boolean(prefs.showComponentDescriptions)),
          onClick: () => onUpdatePrefs({ showComponentDescriptions: !prefs.showComponentDescriptions }),
        },
        prefs.showComponentDescriptions ? s.switchOn : s.switchOff,
      ),
    ),
    typeof onRetakeOnboarding === 'function' || typeof onOpenWelcome === 'function'
      ? el(
          'div',
          { className: 'toggle-setting-row' },
          el(
            'div',
            { className: 'toggle-setting-copy' },
            el('span', { className: 'toggle-setting-title' }, s.settingsOnboardingHeading),
            el('p', { className: 'toggle-setting-desc' }, s.settingsOnboardingDesc),
            el(
              'div',
              { className: 'settings-onboarding-actions' },
              typeof onRetakeOnboarding === 'function'
                ? el(
                    'button',
                    {
                      id: 'btn-settings-retake-quiz',
                      type: 'button',
                      className: 'btn btn-accent-outline btn-sm',
                      onClick: onRetakeOnboarding,
                    },
                    createIcon('sliders', 15),
                    s.settingsRetakeQuizBtn,
                  )
                : null,
              typeof onOpenWelcome === 'function'
                ? el(
                    'button',
                    {
                      id: 'btn-settings-open-welcome',
                      type: 'button',
                      className: 'btn btn-sm',
                      onClick: onOpenWelcome,
                    },
                    createIcon('arrowLeft', 15),
                    s.settingsOpenWelcomeBtn,
                  )
                : null,
            ),
          ),
        )
      : null,
  );

  const sheet = el(
    'div',
    {
      className: 'overlay-tab-sheet',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'settings-tab-title',
    },
    el(
      'div',
      { className: 'overlay-tab-header' },
      el(
        'div',
        { className: 'overlay-tab-title-wrap' },
        createIcon('gear', 22),
        el(
          'div',
          {},
          el('h2', { id: 'settings-tab-title', className: 'overlay-tab-title' }, s.settingsTabTitle),
          el('p', { className: 'overlay-tab-sub' }, s.settingsTabSub),
        ),
      ),
      closeBtn,
    ),
    el('div', { className: 'overlay-tab-body' }, visualSection, beginnerSection),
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
    const restoreEl = activeIdBefore ? document.getElementById(activeIdBefore) : closeBtn;
    if (restoreEl && typeof restoreEl.focus === 'function') {
      restoreEl.focus({ preventScroll: true });
    }
  });
}
