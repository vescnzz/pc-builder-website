/**
 * Shared UI Micro-Effects & Clipboard Utilities (aPart City v3.4).
 *
 * Extracted from js/main.js to keep bootstrap and orchestration lean.
 */

import { formatOptionalPrice } from './format.js';

export async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to execCommand below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return Boolean(copied);
  } catch {
    return false;
  }
}

export function createPriceCountUpController(getMainMount, prefersReducedMotion) {
  let activeFrame = null;

  function cancel() {
    if (
      activeFrame !== null &&
      typeof window !== 'undefined' &&
      typeof window.cancelAnimationFrame === 'function'
    ) {
      window.cancelAnimationFrame(activeFrame);
      activeFrame = null;
    }
  }

  function animate(fromIdr, toIdr, priceMode, lang) {
    cancel();
    const root = getMainMount();
    if (!root || priceMode === 'off' || prefersReducedMotion()) return;
    if (typeof toIdr !== 'number' || !Number.isFinite(toIdr) || toIdr <= 0) return;

    const targets = Array.from(root.querySelectorAll('.hero-price-value, .summary-price-total'));
    if (targets.length === 0) return;

    const finalText = formatOptionalPrice(toIdr, priceMode, lang);
    if (!finalText) return;

    const safeFrom =
      typeof fromIdr === 'number' && Number.isFinite(fromIdr) && fromIdr > 0
        ? fromIdr
        : Math.round(toIdr * 0.25);

    if (safeFrom === toIdr || typeof window.requestAnimationFrame !== 'function') {
      for (const node of targets) node.textContent = finalText;
      return;
    }

    const durationMs = 320;
    const minDisplayIdr = priceMode === 'usd' ? 16000 : 1000;
    const startTime =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();

    const step = (now) => {
      const currentNow = typeof now === 'number' ? now : Date.now();
      const progress = Math.min(1, Math.max(0, (currentNow - startTime) / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      if (progress >= 1) {
        for (const node of targets) node.textContent = finalText;
        activeFrame = null;
        return;
      }
      const interpolated = Math.max(
        minDisplayIdr,
        Math.round(safeFrom + (toIdr - safeFrom) * eased),
      );
      const formatted = formatOptionalPrice(interpolated, priceMode, lang) || finalText;
      for (const node of targets) node.textContent = formatted;
      activeFrame = window.requestAnimationFrame(step);
    };

    activeFrame = window.requestAnimationFrame(step);
  }

  return { cancel, animate };
}

export function setupButtonClickPopAnimation() {
  /* Tactile Neumorphism 2.0 press-inset transition is handled cleanly in CSS controls.css */
}

const revealedSectionKeys = new Set();
let activeRevealObserver = null;

/**
 * Triggers a scoped 340ms theme cross-fade without leaving global transitions active at rest.
 */
export function triggerThemeCrossFade() {
  if (typeof document === 'undefined') return;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  window.setTimeout(() => root.classList.remove('theme-transitioning'), 340);
}

/**
 * Aligns a physical gliding pill thumb over the active button inside a recessed trough.
 */
export function syncGlidingThumb(container, activeBtn, thumbEl, prevSnapshot = null) {
  if (!container || !thumbEl) return null;
  if (!activeBtn || activeBtn.offsetWidth === 0) {
    thumbEl.classList.remove('is-visible');
    return null;
  }
  const targetX = activeBtn.offsetLeft;
  const targetW = activeBtn.offsetWidth;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prevSnapshot && !reduced && (prevSnapshot.x !== targetX || prevSnapshot.w !== targetW)) {
    thumbEl.style.transition = 'none';
    thumbEl.style.width = `${prevSnapshot.w}px`;
    thumbEl.style.transform = `translate3d(${prevSnapshot.x}px, 0, 0)`;
    thumbEl.classList.add('is-visible');
    void thumbEl.offsetWidth;
    thumbEl.style.transition = '';
  }

  thumbEl.style.width = `${targetW}px`;
  thumbEl.style.transform = `translate3d(${targetX}px, 0, 0)`;
  thumbEl.classList.add('is-visible');
  return { x: targetX, w: targetW };
}

/**
 * Attaches a gliding raised pill thumb to any .segmented-control button group.
 */
export function attachSegmentedThumb(groupEl, buttons) {
  if (!groupEl || !Array.isArray(buttons) || buttons.length === 0) return () => {};
  const thumb = document.createElement('span');
  thumb.className = 'trough-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  groupEl.classList.add('segmented-control--has-thumb');
  groupEl.insertBefore(thumb, groupEl.firstChild);

  let snap = null;
  const update = (animate = true) => {
    const active = buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
    if (active && groupEl.isConnected) {
      snap = syncGlidingThumb(groupEl, active, thumb, animate ? snap : null);
    }
  };

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => update(false)));
  }

  return () => update(true);
}

/**
 * One-time IntersectionObserver fluid reveal for workspace sections (never re-hides on scroll up).
 */
export function observeOneTimeReveals(root) {
  if (!root || typeof window === 'undefined') return;
  if (activeRevealObserver) {
    activeRevealObserver.disconnect();
    activeRevealObserver = null;
  }
  const items = Array.from(root.querySelectorAll('[data-reveal-key]'));
  if (items.length === 0) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof IntersectionObserver !== 'function') {
    for (const node of items) {
      revealedSectionKeys.add(node.dataset.revealKey);
      node.classList.remove('reveal-pending');
      node.classList.add('reveal-visible');
    }
    return;
  }

  activeRevealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const target = entry.target;
          revealedSectionKeys.add(target.dataset.revealKey);
          target.classList.remove('reveal-pending');
          target.classList.add('reveal-visible');
          activeRevealObserver.unobserve(target);
        }
      }
    },
    { threshold: 0.06, rootMargin: '0px 0px -20px 0px' },
  );

  items.forEach((node, idx) => {
    const key = node.dataset.revealKey;
    if (revealedSectionKeys.has(key)) {
      node.classList.add('reveal-visible');
      return;
    }
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      revealedSectionKeys.add(key);
      node.classList.add('reveal-visible');
    } else {
      node.style.setProperty('--reveal-delay', `${Math.min(idx, 5) * 45}ms`);
      node.classList.add('reveal-pending');
      activeRevealObserver.observe(node);
    }
  });
}
