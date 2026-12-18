import { useEffect, useRef } from 'react';

export const prefersCalm = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Run `update` on mount and then at most once per frame while the page
 * scrolls or resizes. Demos write CSS variables from it rather than state, so
 * scrolling never re-renders React.
 */
export function useScrollFrame(update: () => void) {
  const latest = useRef(update);
  latest.current = update;

  useEffect(() => {
    let frame = 0;
    const run = () => { frame = 0; latest.current(); };
    const queue = () => { if (!frame) frame = requestAnimationFrame(run); };
    run();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);
}

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
