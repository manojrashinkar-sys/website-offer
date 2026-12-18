import { useRef, useState } from 'react';
import { clamp01, prefersCalm, useScrollFrame } from '../motion';

const LAYERS = [
  { name: 'Design', body: 'What people see first: layout, type and colour chosen for your business.' },
  { name: 'Content', body: 'Your words, photographs and products, put in an order that answers questions.' },
  { name: 'Code', body: 'Written by hand to load quickly and to work on any phone.' },
  { name: 'Domain and hosting', body: 'The address and the secure home underneath it, registered to you.' },
];

/** A finished page that comes apart in three dimensions as you scroll. */
export default function Layers() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useScrollFrame(() => {
    const node = root.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    const run = box.height - window.innerHeight;
    const p = prefersCalm() ? 1 : clamp01(-box.top / run);
    // Fully open by the halfway point, leaving the rest to read each layer.
    node.style.setProperty('--p', String(clamp01(p * 2.2)));
    setActive(prefersCalm() ? 0 : Math.min(3, Math.floor(clamp01((p - 0.2) / 0.75) * 4)));
  });

  return (
    <section className="n-deep" ref={root}>
      <div className="n-stick">
        <div className="n-w n-deepgrid">
          <div>
            <h2>What is inside a good website</h2>
            <ol>
              {LAYERS.map((layer, i) => (
                <li key={layer.name} className={i === active ? 'on' : ''}><h3>{layer.name}</h3><p>{layer.body}</p></li>
              ))}
            </ol>
          </div>
          <div className="n-scene" aria-hidden="true">
            <div className="n-stack">
              <div className={`n-plane n-host ${active === 3 ? 'on' : ''}`}><span>https://yourbusiness.in</span><i /><i /><i /></div>
              <div className={`n-plane n-code ${active === 2 ? 'on' : ''}`}>
                <pre>{`<section class="hero">
  <h1>Your business</h1>
  <p>What you do, in one line.</p>
  <a href="https://wa.me/…">
    WhatsApp
  </a>
</section>

.hero { display: grid; }
@media (max-width: 600px) {
  .hero { padding: 1rem; }
}`}</pre>
              </div>
              <div className={`n-plane n-words ${active === 1 ? 'on' : ''}`}><b /><i /><i /><u /><u /><u /></div>
              <div className={`n-plane n-look ${active === 0 ? 'on' : ''}`}><img src="/images/work/rbads-desktop.webp" width={1440} height={900} alt="" loading="lazy" /></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
