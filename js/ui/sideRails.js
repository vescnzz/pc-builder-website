/**
 * Quiet millimeter blueprint side rails (.side-rail--left & .side-rail--right).
 * Visible only at >= 1280px, non-interactive (pointer-events: none, aria-hidden="true"),
 * rendered at low opacity with millimeter ticks only (000..400mm), no text slogans,
 * no accent bars, no blobs, and zero animations.
 */

import { el, clearEl } from './dom.js';

const RULER_TICKS = [
  { label: '000', major: true },
  { label: null, major: false },
  { label: null, major: false },
  { label: '080', major: true },
  { label: null, major: false },
  { label: null, major: false },
  { label: '160', major: true },
  { label: null, major: false },
  { label: null, major: false },
  { label: '240', major: true },
  { label: null, major: false },
  { label: null, major: false },
  { label: '320', major: true },
  { label: null, major: false },
  { label: null, major: false },
  { label: '400mm', major: true },
];

function createMillimeterRuler(side) {
  return el(
    'div',
    { className: `rail-ruler rail-ruler--${side}` },
    RULER_TICKS.map((tick) => {
      const bar = el('span', {
        className: tick.major ? 'rail-tick rail-tick--major' : 'rail-tick rail-tick--minor',
      });
      const label = tick.label
        ? el('span', { className: 'rail-mm-label' }, tick.label)
        : null;

      return el(
        'div',
        { className: tick.major ? 'rail-tick-row rail-tick-row--major' : 'rail-tick-row' },
        side === 'left' ? [bar, label] : [label, bar],
      );
    }),
  );
}

export function renderSideRails() {
  const left = document.querySelector('.side-rail--left');
  const right = document.querySelector('.side-rail--right');

  if (left) {
    clearEl(left);
    left.appendChild(createMillimeterRuler('left'));
  }

  if (right) {
    clearEl(right);
    right.appendChild(createMillimeterRuler('right'));
  }
}
