// Small hooks the channel banners share for motion CSS can't do alone:
// speeding up a running animation without a jump, typing text, and a
// counter. Each one stands still for anyone who asks for less motion, as
// banners.css stills the CSS animations.
import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

const LESS_MOTION = '(prefers-reduced-motion: reduce)';

const watchMotion = (changed: () => void) => {
  const query = window.matchMedia?.(LESS_MOTION);
  query?.addEventListener('change', changed);
  return () => query?.removeEventListener('change', changed);
};

/** True when the visitor's computer asks for less motion */
export const useReducedMotion = () =>
  useSyncExternalStore(watchMotion, () => window.matchMedia?.(LESS_MOTION).matches ?? false, () => false);

/**
 * Plays the banner's CSS animations with these names `rate` times as fast,
 * from where they are. A new animation-duration would make them jump (a
 * plane leaping across the sky as the tile lights), so lit banners speed up
 * this way instead. `again` runs it again when something new starts
 * animating (a picture that has just arrived).
 */
export const useQuickened = (
  root: RefObject<HTMLElement | null>,
  rate: number,
  names: readonly string[],
  again?: unknown
) => {
  useEffect(() => {
    const el = root.current;
    if (!el?.getAnimations) return;
    for (const animation of el.getAnimations({ subtree: true })) {
      if ('animationName' in animation && names.includes((animation as CSSAnimation).animationName)) {
        animation.updatePlaybackRate(rate);
      }
    }
  }, [root, rate, names, again]);
};

/** Whether an element is on screen at all: the Wii Menu hides with display: none while a channel is open */
const shown = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0;

/**
 * How much of `text` has been typed: none while off; while on, a letter at a
 * time at a typist's uneven pace, then a pause on the whole of it, then
 * again from the start. All of it at once for less motion.
 */
export const useTyped = (text: string, on: boolean, { perLetter = 95, hold = 2600, wait = 450 } = {}) => {
  const still = useReducedMotion();
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (!on || still) return;
    let count = 0;
    let timer = 0;
    const next = () => {
      count = count >= text.length ? 0 : count + 1;
      setTyped(count);
      // A little unevenness, the same each time: people type in bursts
      const pace = perLetter * (0.6 + ((count * 7) % 5) / 6);
      timer = window.setTimeout(next, count >= text.length ? hold : count === 0 ? wait : pace);
    };
    timer = window.setTimeout(next, wait);
    return () => {
      window.clearTimeout(timer);
      setTyped(0);
    };
  }, [text, on, still, perLetter, hold, wait]);
  if (!on) return 0;
  return still ? text.length : typed;
};

/**
 * A number that counts up: one a second or so, and quickly by uneven
 * steps while `fast`. Wraps before it outgrows `max`. Stands still for
 * less motion, and doesn't tick while its element is hidden.
 */
export const useCounter = (
  root: RefObject<HTMLElement | null>,
  from: number,
  fast: boolean,
  max = 9_999_999
) => {
  const still = useReducedMotion();
  const [n, setN] = useState(from);
  useEffect(() => {
    if (still) return;
    let step = 0;
    const id = window.setInterval(() => {
      if (!shown(root.current)) return;
      step++;
      setN(v => (v + (fast ? 7 + ((step * 13) % 29) : 1)) % (max + 1));
    }, fast ? 85 : 1100);
    return () => window.clearInterval(id);
  }, [root, fast, still, max]);
  return n;
};
