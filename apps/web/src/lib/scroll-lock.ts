/**
 * Reference-counted body scroll lock. Replaces ad-hoc
 * `document.body.style.overflow` capture/restore in individual
 * components, which raced when two overlays (mobile menu + auth
 * modal) locked/unlocked around the same time and could leave the
 * page stuck unscrollable/unclickable until refresh.
 */

let locks = 0;
let previousOverflow = '';

export function lockScroll(): void {
  if (typeof document === 'undefined') return;
  if (locks === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  locks += 1;
}

export function unlockScroll(): void {
  if (typeof document === 'undefined') return;
  locks = Math.max(0, locks - 1);
  if (locks === 0) {
    document.body.style.overflow = previousOverflow;
  }
}

/** Safety valve: force-release every lock (called on route change). */
export function resetScrollLock(): void {
  if (typeof document === 'undefined') return;
  locks = 0;
  document.body.style.overflow = previousOverflow || '';
}
