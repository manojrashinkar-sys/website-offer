import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { prefersCalm } from '../motion';

export interface Frame {
  yaw: number;
  pitch: number;
  time: number;
  /** Seconds since the last frame. Very large when motion is reduced, so every
      change arrives at once instead of moving. */
  step: number;
}
export interface Scene { draw(frame: Frame): void; tap?(x: number, y: number): void }

/** Moves `from` towards `to`, at the same speed on fast and slow screens. */
export const ease = (from: number, to: number, step: number, speed = 6) => from + (to - from) * (1 - Math.exp(-step * speed));

interface Angles { yaw: number; pitch: number; reach?: number; sway?: number }

/**
 * Runs a 3D scene in a canvas: it is created shortly before it scrolls into
 * view, drawn only while visible, and turned by dragging or the arrow keys.
 * `flat` becomes true where 3D is not available.
 */
export function useScene(canvas: RefObject<HTMLCanvasElement>, make: (node: HTMLCanvasElement) => Promise<Scene | null>, start: Angles) {
  const [flat, setFlat] = useState(false);
  const scene = useRef<Scene | null>(null);
  const aim = useRef({ yaw: start.yaw, pitch: start.pitch, held: false, moved: 0, from: null as null | [number, number] });
  const redraw = useRef(() => {});

  useEffect(() => {
    const node = canvas.current;
    if (!node) return undefined;
    const calm = prefersCalm();
    const now = { yaw: start.yaw, pitch: start.pitch, time: 0, step: 0 };
    let alive = true;
    let frame = 0;
    let visible = false;
    let last = 0;

    const still = () => {
      Object.assign(now, { yaw: aim.current.yaw, pitch: aim.current.pitch, step: 1000 });
      scene.current?.draw(now);
    };
    const tick = (time: number) => {
      now.step = Math.min(0.05, Math.max(0, time - last) / 1000);
      last = time;
      now.time += now.step;
      const sway = aim.current.held ? 0 : Math.sin(now.time * 0.5) * (start.sway ?? 0.2);
      now.yaw = ease(now.yaw, aim.current.yaw + sway, now.step, 7);
      now.pitch = ease(now.pitch, aim.current.pitch, now.step, 7);
      scene.current?.draw(now);
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (!scene.current || !visible) return;
      if (calm) still();
      else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    redraw.current = () => { if (calm) still(); };

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      make(node).then((made) => {
        if (!alive) return;
        if (!made) { setFlat(true); return; }
        scene.current = made;
        run();
      }).catch(() => { if (alive) setFlat(true); });
    }, { rootMargin: '500px' });
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    near.observe(node);
    seen.observe(node);
    const onLost = () => { visible = false; setFlat(true); };
    node.addEventListener('webglcontextlost', onLost);
    window.addEventListener('resize', redraw.current);
    return () => {
      alive = false;
      scene.current = null;
      cancelAnimationFrame(frame);
      near.disconnect();
      seen.disconnect();
      node.removeEventListener('webglcontextlost', onLost);
      window.removeEventListener('resize', redraw.current);
    };
    // The scene is made once; later changes reach it through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reach = start.reach ?? 2.6;
  const turnBy = (yaw: number, pitch: number) => {
    const to = aim.current;
    to.held = true;
    to.yaw = Math.max(start.yaw - reach, Math.min(start.yaw + reach, to.yaw + yaw));
    to.pitch = Math.max(0.03, Math.min(1.2, to.pitch + pitch));
    redraw.current();
  };
  const release = () => { aim.current.from = null; };

  return {
    flat,
    redraw: () => redraw.current(),
    /** Spread on the canvas. */
    controls: {
      onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        Object.assign(aim.current, { from: [e.clientX, e.clientY], moved: 0 });
      },
      onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => {
        const { from } = aim.current;
        if (!from) return;
        const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
        aim.current.moved += Math.abs(dx) + Math.abs(dy);
        aim.current.from = [e.clientX, e.clientY];
        // A tap that trembles is still a tap. On touch, up and down scrolls the page.
        if (aim.current.moved > 5) turnBy(-dx * 0.009, e.pointerType === 'touch' ? 0 : dy * 0.006);
      },
      onPointerUp: (e: PointerEvent<HTMLCanvasElement>) => {
        if (aim.current.from && aim.current.moved <= 5) {
          const box = e.currentTarget.getBoundingClientRect();
          scene.current?.tap?.(e.clientX - box.left, e.clientY - box.top);
        }
        release();
      },
      onPointerCancel: release,
      onKeyDown: (e: KeyboardEvent) => {
        const by = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
        if (!by) return;
        e.preventDefault();
        turnBy(by[0], by[1]);
      },
    },
  };
}
