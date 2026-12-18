import { useRef, useState, type KeyboardEvent } from 'react';
import LazyCardStudio from '../../card-kit/LazyCardStudio';
import Dashboard from './Dashboard';
import { BookingDemo, CatalogueDemo, LanguageDemo } from './LabDemos';
import ProductDemo from './ProductDemo';
import SiteEditor from './SiteEditor';

const CardDemo = () => <div className="n-cardlab"><LazyCardStudio placement="skill_lab" /></div>;

const TABS = [
  { id: 'manage', name: 'Update it yourself', say: 'Edit the page, check the preview, then publish. Any earlier version can be brought back.', Demo: SiteEditor },
  { id: 'product', name: 'Turn it around in 3D', say: 'Customers hold the product before they buy it. Turn it, change the colour, look inside, then ask.', Demo: ProductDemo },
  { id: 'card', name: 'Make a photo card', say: 'Your customer adds a photo and gets a finished card for WhatsApp. Your name travels with it.', Demo: CardDemo },
  { id: 'dashboard', name: 'See the numbers', say: 'Enquiries, open work and orders in one place, on your phone or in the office.', Demo: Dashboard },
  { id: 'catalogue', name: 'Find it fast', say: 'Filter by room or type a word. Products move into place without reloading.', Demo: CatalogueDemo },
  { id: 'language', name: 'Speak their language', say: 'One website in English, Marathi and Hindi, switched with one tap.', Demo: LanguageDemo },
  { id: 'booking', name: 'Book on WhatsApp', say: 'Pick a day and a time. The message writes itself and arrives on your phone.', Demo: BookingDemo },
];

/** Working features, one at a time. */
export default function SkillLab() {
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const { id, say, Demo } = TABS[at];

  const onKey = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (at + step + TABS.length) % TABS.length;
    setAt(next);
    tabs.current[next]?.focus();
  };

  return (
    <section className="n-sec n-lab">
      <div className="n-w">
        <h2>Don’t take our word for it. Use it.</h2>
        <div className="n-labgrid">
          <div className="n-tabs" role="tablist" aria-label="Working samples" onKeyDown={onKey}>
            {TABS.map((tab, i) => (
              <button
                key={tab.id} type="button" role="tab" id={`lab-${tab.id}`} aria-controls="lab-panel"
                aria-selected={i === at} tabIndex={i === at ? 0 : -1}
                ref={(node) => { tabs.current[i] = node; }} onClick={() => setAt(i)}
              >
                {tab.name}
              </button>
            ))}
          </div>
          <div className="n-labpanel" role="tabpanel" id="lab-panel" aria-labelledby={`lab-${id}`}>
            <p>{say}</p>
            <Demo key={id} />
          </div>
        </div>
      </div>
    </section>
  );
}
