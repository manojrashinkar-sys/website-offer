import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { trackEvent } from '../../analytics';
import { work } from '../../content/communityContent';
import { clamp01, prefersCalm } from '../motion';
import { communityPath } from '../routing';
import type { createDeviceScene, View } from '../three/deviceScene';

const ORDER = ['rbads', 'dhanwantari', 'omkale', 'yojit'];
const SITES = ORDER.flatMap((key) => work.filter((item) => item.key === key));
const METALS: [string, View['metal'], string][] = [
  ['Graphite', [0.2, 0.21, 0.245], '#3d4049'],
  ['Silver', [0.74, 0.76, 0.8], '#c9ccd4'],
  ['Red', [0.66, 0.075, 0.15], '#b3152b'],
];

const picture = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

/** Client websites on a 3D laptop and phone that open as you reach them. */
export default function DeviceStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<View>({ yaw: -0.34, pitch: 0.2, lid: 0, wipe: 0, metal: METALS[0][1], time: 0 });
  const aim = useRef({ yaw: -0.34, pitch: 0.2, held: false, from: null as null | [number, number] });
  const show = useRef<(key: string) => void>(() => {});
  const redraw = useRef(() => {});
  const chosen = useRef(0);
  const [site, setSite] = useState(0);
  const [metal, setMetal] = useState(0);
  const [flat, setFlat] = useState(false);

  // The 3D code and the screenshots are fetched shortly before they are needed.
  useEffect(() => {
    const node = canvas.current;
    if (!node) return undefined;
    let stop: (() => void) | undefined;
    let gone = false;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      import('../three/deviceScene').then((three) => {
        if (gone) return;
        const scene = three.createDeviceScene(node);
        if (scene) stop = run(node, scene);
        else setFlat(true);
      }).catch(() => setFlat(true));
    }, { rootMargin: '600px' });
    near.observe(node);
    return () => { gone = true; near.disconnect(); stop?.(); };
  }, []);

  const run = (node: HTMLCanvasElement, scene: NonNullable<ReturnType<typeof createDeviceScene>>) => {
    const calm = prefersCalm();
    const now = view.current;
    let frame = 0;
    let visible = false;
    let alive = true;
    let wiping = false;
    let queued = '';
    let last = performance.now();
    if (calm) now.lid = 1;

    const tick = (time: number) => {
      const step = Math.min(0.05, Math.max(0, time - last) / 1000);
      last = time;
      now.time += step;
      const box = node.getBoundingClientRect();
      const reach = clamp01((window.innerHeight * 0.92 - box.top) / (window.innerHeight * 0.62));
      const ease = 1 - Math.exp(-step * 7);
      now.lid += (reach - now.lid) * ease;
      // Sways gently until someone takes hold of it.
      const sway = aim.current.held ? 0 : Math.sin(now.time * 0.5) * 0.2;
      now.yaw += (aim.current.yaw + sway - now.yaw) * ease;
      now.pitch += (aim.current.pitch - now.pitch) * ease;
      if (wiping) {
        now.wipe = Math.min(1, now.wipe + step * 1.5);
        if (now.wipe === 1) {
          scene.settle();
          now.wipe = 0;
          wiping = false;
          if (queued) show.current(queued);
        }
      }
      scene.draw(now);
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const still = () => {
      if (calm) { now.yaw = aim.current.yaw; now.pitch = aim.current.pitch; }
      scene.draw(now);
    };
    redraw.current = calm ? still : () => {};

    show.current = (key) => {
      queued = key;
      Promise.all([picture(`/images/work/${key}-desktop.webp`), picture(`/images/work/${key}-phone.webp`)]).then(([wide, tall]) => {
        // The latest choice wins, and a wipe already running is left to finish.
        if (!alive || queued !== key || wiping) return;
        queued = '';
        scene.load(wide, tall);
        if (calm) { scene.settle(); still(); } else wiping = true;
      }).catch(() => { if (queued === key) queued = ''; });
    };

    // Draws only while it is on screen, so it costs nothing elsewhere.
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && !calm) { last = performance.now(); frame = requestAnimationFrame(tick); }
    });
    watch.observe(node);
    const onLost = () => { visible = false; setFlat(true); };
    node.addEventListener('webglcontextlost', onLost);
    window.addEventListener('resize', still);
    still();
    show.current(SITES[chosen.current].key);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      watch.disconnect();
      node.removeEventListener('webglcontextlost', onLost);
      window.removeEventListener('resize', still);
    };
  };

  useEffect(() => { chosen.current = site; show.current(SITES[site].key); }, [site]);
  useEffect(() => { view.current.metal = METALS[metal][1]; redraw.current(); }, [metal]);

  const turnBy = (yaw: number, pitch: number) => {
    const to = aim.current;
    to.held = true;
    to.yaw = Math.max(-2.6, Math.min(2.6, to.yaw + yaw));
    to.pitch = Math.max(0.03, Math.min(1.1, to.pitch + pitch));
    redraw.current();
  };
  const { key, name, sector, url, status } = SITES[site];

  return (
    <section className="n-sec n-devs" id="work">
      <div className="n-w n-devgrid">
        <div>
          <h2>Websites we have built</h2>
          <p className="n-devlead">Real client websites, on a computer and a phone. Pick one, then drag to turn it around.</p>
          <div className="n-devlist" role="group" aria-label="Client website">
            {SITES.map((item, i) => (
              <button
                key={item.key} type="button" aria-pressed={i === site}
                onClick={() => { setSite(i); trackEvent('device_site_selected', { site: item.key }); }}
              >
                {item.name}
              </button>
            ))}
          </div>
          <p className="n-devnote" aria-live="polite">{sector}</p>
          <div className="n-acts">
            <a className="n-btn" href={url} target="_blank" rel="noopener noreferrer">
              {status === 'preview' ? 'View the preview' : 'Open this website'}
            </a>
            <Link className="n-btn alt" to={communityPath('work')}>See all our work</Link>
          </div>
        </div>
        <div className="n-devview">
          {flat ? (
            <img src={`/images/work/${key}-desktop.webp`} width={1440} height={900} alt={`${name} website`} />
          ) : (
            <>
              <canvas
                ref={canvas} tabIndex={0} role="application"
                aria-label={`${name} website on a laptop and a phone, in 3D. Use the arrow keys to turn them.`}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aim.current.from = [e.clientX, e.clientY]; }}
                onPointerMove={(e) => {
                  const { from } = aim.current;
                  if (!from) return;
                  // On touch, moving up or down scrolls the page, so it only turns sideways.
                  turnBy((from[0] - e.clientX) * 0.009, e.pointerType === 'touch' ? 0 : (e.clientY - from[1]) * 0.006);
                  aim.current.from = [e.clientX, e.clientY];
                }}
                onPointerUp={() => { aim.current.from = null; }}
                onPointerCancel={() => { aim.current.from = null; }}
                onKeyDown={(e) => {
                  const by = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
                  if (!by) return;
                  e.preventDefault();
                  turnBy(by[0], by[1]);
                }}
              />
              <div className="n-metals" role="group" aria-label="Device colour">
                {METALS.map(([label, , swatch], i) => (
                  <button key={label} type="button" aria-label={label} aria-pressed={i === metal} onClick={() => setMetal(i)}>
                    <i style={{ background: swatch }} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
