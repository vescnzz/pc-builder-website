/**
 * Overlay Terpisah: Model 3D PC Interaktif (#model3d-root).
 * Dibuka dari tombol #btn-open-3d-viewer di sebelah Skema Casing Interior atau dari Tab Build Tersimpan.
 * Latar belakang buram (backdrop-filter: blur(8px)), focus trap Tab/Shift+Tab,
 * dan tombol Escape memulihkan fokus ke tombol pemanggil.
 */

import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { createPcModel3d } from './pcModel3d.js';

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

export function renderModel3dOverlay(root, model3dState, { db = null, componentsById, lang, onClose }) {
  if (!root) return;
  detachListeners();

  const wasOpen = root.childNodes.length > 0;

  if (!model3dState) {
    clearEl(root);
    if (wasOpen) {
      const target =
        document.getElementById(lastTriggerId || 'btn-open-3d-viewer') ||
        document.getElementById('btn-open-3d-viewer') ||
        document.getElementById('app-main');
      lastTriggerId = null;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
    return;
  }

  if (model3dState.triggerId) {
    lastTriggerId = model3dState.triggerId;
  }

  clearEl(root);
  const s = getStrings(lang);

  const closeBtn = el(
    'button',
    {
      id: 'model3d-close-btn',
      type: 'button',
      className: 'btn btn-ghost btn-icon btn-sm',
      'aria-label': s.modalClose,
      onClick: onClose,
    },
    createIcon('close', 18),
  );

  const titleLabel = model3dState.title
    ? `${s.model3dTabTitle}: ${model3dState.title}`
    : s.model3dTabTitle;

  const pc3d = createPcModel3d({
    build: model3dState.build,
    db,
    componentsById,
    lang,
    embedded: false,
  });

  const sheet = el(
    'div',
    {
      className: 'overlay-tab-sheet overlay-tab-sheet--model3d',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'model3d-overlay-title',
    },
    el(
      'div',
      { className: 'overlay-tab-header' },
      el(
        'div',
        { className: 'overlay-tab-title-wrap' },
        createIcon('cube3d', 22),
        el(
          'div',
          { className: 'overlay-tab-title-copy' },
          el('h2', { id: 'model3d-overlay-title', className: 'overlay-tab-title' }, titleLabel),
          el('p', { className: 'overlay-tab-sub' }, s.model3dTabSub),
        ),
      ),
      closeBtn,
    ),
    el('div', { className: 'overlay-tab-body' }, pc3d),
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
