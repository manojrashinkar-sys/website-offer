import { useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { applicationPath, websitePath } from '../../content/planContent';
import { useScene } from '../three/useScene';

const ICONS = ['users', 'globe', 'cloud', 'code', 'server', 'database'];

/** What sits behind a web address, who owns it, and when it is needed. */
export default function PathMap() {
  const [app, setApp] = useState(false);
  const [at, setAt] = useState(1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stops = app ? applicationPath : websitePath;
  const on = Math.min(at, stops.length - 1);
  const stop = stops[on];
  const state = useRef({ count: 4, at: 1 });
  Object.assign(state.current, { count: stops.length, at: on });

  const scene = useScene(canvas, async (node) => (await import('../three/networkScene')).createNetworkScene(node, state.current, (i) => setAt(i)), { yaw: -0.22, pitch: 0.5, reach: 0.9, sway: 0.1 });
  const choose = (run: () => void) => { run(); requestAnimationFrame(scene.redraw); };

  return (
    <section className="n-sec n-path">
      <div className="n-w">
        <div className="n-jhead">
          <h2>What happens when someone opens it</h2>
          <div className="n-opts" role="group" aria-label="Type of project">
            <button type="button" aria-pressed={!app} onClick={() => choose(() => setApp(false))}>Business website</button>
            <button type="button" aria-pressed={app} onClick={() => choose(() => setApp(true))}>Web application</button>
          </div>
        </div>
        {!scene.flat && (
          <div className="n-net">
            <canvas
              ref={canvas} tabIndex={0} role="application" {...scene.controls}
              aria-label="The parts behind a website, in 3D. Use the arrow keys to turn them, or the list below to choose one."
            />
            <p><i />Request going out<i className="is-back" />Page coming back</p>
          </div>
        )}
        <ol className="n-stops" key={String(app)}>
          {stops.map((item, i) => (
            <li key={item.title}>
              <button type="button" aria-pressed={item === stop} onClick={() => choose(() => setAt(i))}>
                <Icon name={ICONS[i]} size={30} /><strong>{item.title}</strong><small>{item.owner}</small>
              </button>
            </li>
          ))}
        </ol>
        <div className="n-stopinfo" aria-live="polite">
          <h3>{stop.title}</h3><p>{stop.plain}</p><p>{stop.note}</p>
        </div>
      </div>
    </section>
  );
}
