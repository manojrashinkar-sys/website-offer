import { useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { trackEvent } from '../../analytics';
import Icon from '../../components/Icon';
import { tr } from '../../i18n/core';
import { useVoice } from '../../hooks/useVoice';
import { DiscussButton, WhatsAppButton } from '../Actions';
import { prefersCalm } from '../motion';
import { describe } from './describe';

interface Kind { line: string; body: string; action: string; items: string[]; art: string }

const KINDS: Record<string, Kind> = {
  Shop: {
    line: 'Good things, close to home',
    body: 'See what is new this week and ask for anything you need.',
    action: 'See the collection',
    items: ['New arrivals', 'Best sellers', 'Visit the shop'],
    art: 'M22 34h56l6 54H16zM36 42V26a14 14 0 0128 0v16',
  },
  Clinic: {
    line: 'Care that listens first',
    body: 'Clear advice and easy appointments for the whole family.',
    action: 'Book an appointment',
    items: ['Our doctors', 'Treatments', 'Timings'],
    art: 'M50 86C20 64 12 48 16 34c4-14 24-18 34-2 10-16 30-12 34 2 4 14-4 30-34 52zM24 50h14l7-14 10 26 7-12h14',
  },
  Restaurant: {
    line: 'Come hungry, leave happy',
    body: 'Fresh food, a table for everyone and quick orders on WhatsApp.',
    action: 'See the menu',
    items: ['Menu', 'Book a table', 'Find us'],
    art: 'M12 50h76c0 20-14 34-38 34S12 70 12 50zM34 38c-6-8 6-12 0-20M50 38c-6-8 6-12 0-20M66 38c-6-8 6-12 0-20',
  },
  Manufacturer: {
    line: 'Built to your drawing',
    body: 'Reliable production, clear specifications and delivery you can plan around.',
    action: 'Request a quote',
    items: ['Products', 'Capabilities', 'Enquire'],
    art: 'M10 88V44l22 14V44l22 14V44l22 14V14h12v74zM24 72h8M46 72h8M68 72h8',
  },
  Studio: {
    line: 'Moments worth keeping',
    body: 'Weddings, portraits and events, photographed with patience.',
    action: 'View the gallery',
    items: ['Weddings', 'Portraits', 'Check dates'],
    art: 'M12 32h18l7-12h26l7 12h18v50H12zM33 55a17 17 0 1034 0 17 17 0 10-34 0M42 55a8 8 0 1016 0 8 8 0 10-16 0',
  },
  Academy: {
    line: 'Learn it properly, once',
    body: 'Small batches, patient teachers and results parents can see.',
    action: 'Ask about admission',
    items: ['Courses', 'Teachers', 'Timetable'],
    art: 'M8 38l42-20 42 20-42 20zM26 48v22c14 12 34 12 48 0V48M92 38v28',
  },
  Salon: {
    line: 'Look good, feel ready',
    body: 'Trained hands, clean tools and a time that suits your day.',
    action: 'Book a visit',
    items: ['Services', 'Our team', 'Book'],
    art: 'M30 12l34 56M70 12L36 68M28 88a12 12 0 100-24 12 12 0 000 24M72 88a12 12 0 100-24 12 12 0 000 24',
  },
  Property: {
    line: 'A place worth coming home to',
    body: 'Clear plans, honest timelines and every paper in order.',
    action: 'Plan a site visit',
    items: ['Projects', 'Floor plans', 'Location'],
    art: 'M10 48l40-32 40 32M20 42v46h60V42M42 88V62h16v26',
  },
  Technology: {
    line: 'Software that does the work',
    body: 'Tools built around your team, with support that answers.',
    action: 'See it working',
    items: ['Products', 'Support', 'Talk to us'],
    art: 'M24 24h52v52H24zM40 40h20v20H40zM36 24V10M50 24V10M64 24V10M36 90V76M50 90V76M64 90V76M24 36H10M24 50H10M24 64H10M90 36H76M90 50H76M90 64H76',
  },
};
const COLOURS: [string, string][] = [
  ['Teal', '#0f5f55'], ['Blue', '#1f4fa8'], ['Maroon', '#8c1d40'], ['Orange', '#b4480f'], ['Black', '#22252e'],
];
const STYLES = ['Bold', 'Classic', 'Catalogue'];
const EXAMPLE = 'Sunrise Dental is a clinic in Pune, blue and simple';
const pick = <T,>(list: T[], not: T): T => {
  const rest = list.filter((item) => item !== not);
  return rest[Math.floor(Math.random() * rest.length)];
};

function slug(name: string): string {
  return name.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '') || 'yourbusiness';
}

/** Describe a business, by typing or speaking, and a small website builds itself. */
export default function SiteBuilder() {
  const [typed, setTyped] = useState('');
  const [kind, setKind] = useState('Shop');
  const [colour, setColour] = useState(COLOURS[0]);
  const [look, setLook] = useState(STYLES[0]);
  const [phone, setPhone] = useState(false);
  const [told, setTold] = useState('');
  const [place, setPlace] = useState('');
  const [heard, setHeard] = useState('');
  const [built, setBuilt] = useState(0);
  const typing = useRef(0);

  const name = typed.trim() || 'Your Business';
  const site = KINDS[kind];

  const surprise = () => {
    setKind(pick(Object.keys(KINDS), kind));
    setColour(pick(COLOURS, colour));
    setLook(pick(STYLES, look));
  };

  const build = (sentence: string) => {
    if (!sentence.trim()) return;
    const got = describe(sentence);
    if (got.name) setTyped(got.name);
    if (got.kind) setKind(got.kind);
    if (got.look) setLook(got.look);
    const shade = COLOURS.find(([label]) => label === got.colour);
    if (shade) setColour(shade);
    setPlace(got.place ?? '');
    setBuilt((n) => n + 1);
    const list = [got.name, got.kind, got.place, got.colour, got.look].filter(Boolean);
    setHeard(list.length ? `Understood: ${list.join(', ')}. Change anything below.` : 'Please add the kind of business, for example a shop, clinic or factory.');
    trackEvent('builder_described', { kind: got.kind ?? 'unknown' });
  };
  const voice = useVoice((text, done) => { window.clearInterval(typing.current); setTold(text); if (done) build(text); });
  const submit = (event: FormEvent) => { event.preventDefault(); window.clearInterval(typing.current); build(told); };
  const example = () => {
    window.clearInterval(typing.current);
    const line = tr(EXAMPLE);
    if (prefersCalm()) { setTold(line); build(line); return; }
    let at = 0;
    typing.current = window.setInterval(() => {
      at += 1;
      setTold(line.slice(0, at));
      if (at >= line.length) { window.clearInterval(typing.current); build(line); }
    }, 28);
  };

  const options = (legend: string, list: string[], value: string, choose: (v: string) => void) => (
    <fieldset>
      <legend>{legend}</legend>
      <div className="n-opts">
        {list.map((item) => (
          <button key={item} type="button" aria-pressed={item === value} onClick={() => choose(item)}>{item}</button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section className="n-sec n-try" id="try">
      <div className="n-w n-tgrid">
        <div>
          <h2>See your business as a website</h2>
          <p className="n-in">Describe it in one sentence and watch the page build itself. This is a quick taste; the real one is designed around you.</p>
          <form className="n-tell" onSubmit={submit}>
            <label htmlFor="try-tell">Tell us about your business</label>
            <div className="n-tellbox">
              <textarea
                id="try-tell" rows={2} maxLength={200} placeholder={voice.listening ? 'Listening' : EXAMPLE} value={told}
                onChange={(e) => { window.clearInterval(typing.current); setTold(e.target.value); }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e); }}
              />
              {voice.supported && (
                <button type="button" className={`n-mic ${voice.listening ? 'is-on' : ''}`} aria-pressed={voice.listening} aria-label={voice.listening ? 'Stop listening' : 'Speak instead of typing'} onClick={voice.toggle}>
                  <Icon name="mic" size={20} />
                </button>
              )}
            </div>
            <div className="n-acts">
              <button type="submit" className="n-btn">Build it</button>
              <button type="button" className="n-btn alt" onClick={example}>Show me an example</button>
            </div>
            <p className="n-heard" role="status">{voice.problem || heard}</p>
          </form>
          <label htmlFor="try-name">Business name</label>
          <input
            id="try-name" type="text" maxLength={28} autoComplete="organization"
            placeholder="Your Business" value={typed} onChange={(e) => setTyped(e.target.value)}
          />
          {options('Type of business', Object.keys(KINDS), kind, setKind)}
          {options('Style', STYLES, look, setLook)}
          <fieldset>
            <legend>Main colour</legend>
            <div className="n-opts n-swatches">
              {COLOURS.map((item) => (
                <button
                  key={item[0]} type="button" aria-label={item[0]} aria-pressed={item === colour}
                  style={{ '--c': item[1] } as CSSProperties} onClick={() => setColour(item)}
                />
              ))}
              <button type="button" className="n-surprise" onClick={surprise}>Surprise me</button>
            </div>
          </fieldset>
          <div className="n-acts">
            <DiscussButton placement="community_try" />
            <WhatsAppButton
              page="home" placement="community_try"
              details={[`Business: ${name}`, `Type: ${kind}`, ...(place ? [`Place: ${place}`] : []), `I liked: ${look} style in ${colour[0].toLowerCase()}`, 'What I need:']}
            >
              Send this on WhatsApp
            </WhatsAppButton>
          </div>
        </div>

        <div className="n-bench" style={{ '--c': colour[1] } as CSSProperties}>
          <div className="n-opts n-device" role="group" aria-label="Preview size">
            <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Computer</button>
            <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>Phone</button>
          </div>
          <div key={built} className={`n-site n-lite ${built ? 'is-fresh' : ''} is-${look.toLowerCase()} ${phone ? 'is-phone' : ''}`} aria-hidden="true">
            <div className="n-url">{slug(name)}.in</div>
            <div className="n-snav"><strong>{name}</strong><span>Home</span><span>About</span><span>Contact</span></div>
            <div className="n-shero">
              <svg viewBox="0 0 100 100" key={kind}><path pathLength={1} d={site.art} /></svg>
              <div><b>{site.line}</b><p>{site.body}{place && ` You will find us in ${place}.`}</p><em>{site.action}</em></div>
            </div>
            <div className="n-sitems">{site.items.map((item) => <span key={item}>{item}</span>)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
