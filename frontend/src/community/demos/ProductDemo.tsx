import { useRef, useState } from 'react';
import { trackEvent } from '../../analytics';
import type { V3 } from '../three/kit';
import { useScene } from '../three/useScene';

const PRODUCTS = [
  { name: 'Smartwatch', inside: 'Screen, circuit board, battery and heart sensor' },
  { name: 'Speaker', inside: 'Fabric sleeve, sound driver and battery' },
  { name: 'Headphones', inside: 'Outer cups, sound drivers and soft cushions' },
];
const FINISHES: [string, V3, string][] = [
  ['Graphite', [0.2, 0.21, 0.245], '#4a4e59'],
  ['Silver', [0.74, 0.76, 0.8], '#c9ccd4'],
  ['Red', [0.66, 0.075, 0.15], '#b3152b'],
  ['Blue', [0.1, 0.24, 0.52], '#2a55a5'],
];

/** A product page where the customer turns, recolours and opens the product. */
export default function ProductDemo() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [product, setProduct] = useState(0);
  const [finish, setFinish] = useState(0);
  const [open, setOpen] = useState(false);
  const state = useRef({ product: 0, color: FINISHES[0][1], open: false });
  Object.assign(state.current, { product, color: FINISHES[finish][1], open });

  const scene = useScene(canvas, async (node) => (await import('../three/productScene')).createProductScene(node, state.current), { yaw: 0.45, pitch: 0.16, reach: 6, sway: 0.3 });
  const change = (run: () => void) => { run(); requestAnimationFrame(scene.redraw); };
  const { name, inside } = PRODUCTS[product];
  const colour = FINISHES[finish][0];

  return (
    <div className="n-prod">
      <div className="n-prodview">
        {scene.flat ? <p>This browser cannot show 3D, so your customer would see photographs here instead.</p> : (
          <canvas
            ref={canvas} tabIndex={0} role="application" {...scene.controls}
            aria-label={`${name} in 3D. Use the arrow keys to turn it.`}
          />
        )}
        <div className="n-metals" role="group" aria-label="Colour">
          {FINISHES.map(([label, , swatch], i) => (
            <button key={label} type="button" aria-label={label} aria-pressed={i === finish} onClick={() => change(() => setFinish(i))}><i style={{ background: swatch }} /></button>
          ))}
        </div>
      </div>
      <div className="n-prodside">
        <div className="n-opts" role="group" aria-label="Product">
          {PRODUCTS.map((item, i) => (
            <button key={item.name} type="button" aria-pressed={i === product} onClick={() => { change(() => setProduct(i)); trackEvent('product_3d_selected', { product: item.name }); }}>{item.name}</button>
          ))}
        </div>
        <button type="button" className="n-btn alt" aria-pressed={open} onClick={() => change(() => setOpen((on) => !on))}>{open ? 'Put it together' : 'Look inside'}</button>
        <p className="n-prodnote" aria-live="polite">{open ? inside : 'Drag to turn it. These are sample products, drawn live on your device.'}</p>
        <div className="n-chat n-lite">
          <p className="n-cap">Arrives on your WhatsApp</p>
          <p className="n-msg" key={name + colour}>Hello, I am looking at the {name} in {colour}. Is it available?</p>
        </div>
      </div>
    </div>
  );
}
