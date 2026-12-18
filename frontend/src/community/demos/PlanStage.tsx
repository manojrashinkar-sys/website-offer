import { useEffect, useRef } from 'react';
import { useLang } from '../../i18n/core';
import { useScene } from '../three/useScene';

/** The chosen pages, standing as a small 3D model. The list below it says the same in words. */
export default function PlanStage({ pages, app }: { pages: string[]; app: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lang = useLang();
  const stamp = [lang, ...pages].join('|');
  const state = useRef({ pages, app, stamp });
  Object.assign(state.current, { pages, app, stamp });
  const scene = useScene(canvas, async (node) => (await import('../three/planScene')).createPlanScene(node, state.current), { yaw: -0.2, pitch: 0.24, reach: 1.1, sway: 0.16 });
  const { redraw } = scene;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { redraw(); }, [stamp, app]);

  if (scene.flat) return null;
  return (
    <canvas
      className="n-planview" ref={canvas} tabIndex={0} role="application" {...scene.controls}
      aria-label={`Your website plan in 3D, with ${pages.length + 1} pages. Use the arrow keys to turn it.`}
    />
  );
}
