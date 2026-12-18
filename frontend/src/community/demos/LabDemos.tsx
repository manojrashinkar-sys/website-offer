import { useLayoutEffect, useRef, useState } from 'react';
import { dateLocale, tr } from '../../i18n/core';
import { prefersCalm } from '../motion';

/* Small working samples. Every business, product and price in them is made up
   for the demonstration and labelled as a sample where it could be mistaken. */

/* ---------------- One page, three languages ---------------- */

const LANGS = [
  { code: 'en', label: 'English', title: 'Reliable equipment for your plant', body: 'Design, manufacture and installation, all from one team.', cta: 'Request a quotation', items: ['Products', 'Projects', 'Support'] },
  { code: 'mr', label: 'मराठी', title: 'तुमच्या प्रकल्पासाठी विश्वासार्ह यंत्रसामग्री', body: 'रचना, उत्पादन आणि उभारणी, सर्व काही एकाच टीमकडून.', cta: 'कोटेशन मागवा', items: ['उत्पादने', 'प्रकल्प', 'सेवा'] },
  { code: 'hi', label: 'हिन्दी', title: 'आपके प्लांट के लिए भरोसेमंद मशीनरी', body: 'डिज़ाइन, निर्माण और इंस्टॉलेशन, सब एक ही टीम से।', cta: 'कोटेशन मंगाएँ', items: ['उत्पाद', 'प्रोजेक्ट', 'सेवा'] },
];

export function LanguageDemo() {
  const [at, setAt] = useState(1);
  const lang = LANGS[at];
  return (
    <div className="n-lang n-lite">
      <div className="n-opts" role="group" aria-label="Language">
        {LANGS.map((item, i) => (
          <button key={item.code} type="button" lang={item.code} aria-pressed={i === at} onClick={() => setAt(i)}>{item.label}</button>
        ))}
      </div>
      <div className="n-langpage" lang={lang.code} key={lang.code} aria-live="polite">
        <strong translate="no">{lang.title}</strong>
        <p translate="no">{lang.body}</p>
        <em translate="no">{lang.cta}</em>
        <div>{lang.items.map((item) => <span translate="no" key={item}>{item}</span>)}</div>
      </div>
    </div>
  );
}

/* ---------------- A catalogue that rearranges itself ---------------- */

const GOODS = [
  { name: 'Arm chair', room: 'Living', art: 'M20 46V28a8 8 0 018-8h24a8 8 0 018 8v18M14 40a7 7 0 0114 0v12h24V40a7 7 0 0114 0v22H14zM20 62v8M60 62v8' },
  { name: 'Dining table', room: 'Dining', art: 'M8 30h64M14 30v38M66 30v38M14 44h52' },
  { name: 'Floor lamp', room: 'Living', art: 'M28 14h24l8 22H20zM40 36v32M28 70h24' },
  { name: 'Double bed', room: 'Bedroom', art: 'M10 20v50M10 58h60V46a8 8 0 00-8-8H10M70 58v12M18 38v-6h18v6' },
  { name: 'Bookshelf', room: 'Living', art: 'M18 12h44v58H18zM18 32h44M18 51h44M28 18v14M36 18v14M46 37v14' },
  { name: 'Dining chair', room: 'Dining', art: 'M26 12v58M26 42h28v28M26 12h4v30M54 42V42' },
  { name: 'Wardrobe', room: 'Bedroom', art: 'M16 10h48v58H16zM40 10v58M34 36v6M46 36v6M22 68v4M58 68v4' },
  { name: 'Bedside table', room: 'Bedroom', art: 'M18 28h44v30H18zM18 43h44M38 35h4M38 50h4M22 58v12M58 58v12' },
];

export function CatalogueDemo() {
  const [room, setRoom] = useState('All');
  const [query, setQuery] = useState('');
  const grid = useRef<HTMLUListElement>(null);
  const before = useRef(new Map<string, DOMRect>());

  const shown = GOODS.filter((item) => (room === 'All' || item.room === room)
    && `${item.name} ${tr(item.name)}`.toLowerCase().includes(query.trim().toLowerCase()));
  const key = shown.map((item) => item.name).join();

  // Remember where each card was, then slide it from there to its new place.
  useLayoutEffect(() => {
    const cards = Array.from(grid.current?.children ?? []) as HTMLElement[];
    const calm = prefersCalm();
    const now = new Map<string, DOMRect>();
    const origin = grid.current?.getBoundingClientRect();
    cards.forEach((card) => {
      const id = card.dataset.id;
      if (!id || !origin) return;
      const box = card.getBoundingClientRect();
      const place = new DOMRect(box.x - origin.x, box.y - origin.y, box.width, box.height);
      const was = before.current.get(id);
      now.set(id, place);
      if (calm || before.current.size === 0) return;
      card.animate(
        was
          ? [{ transform: `translate(${was.x - place.x}px, ${was.y - place.y}px)` }, { transform: 'none' }]
          : [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }],
        { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
    });
    before.current = now;
  }, [key]);

  return (
    <div className="n-cat n-lite">
      <div className="n-catbar">
        <div className="n-opts" role="group" aria-label="Room">
          {['All', 'Living', 'Dining', 'Bedroom'].map((item) => (
            <button key={item} type="button" aria-pressed={item === room} onClick={() => setRoom(item)}>{item}</button>
          ))}
        </div>
        <input type="search" aria-label="Search the sample catalogue" placeholder="Try “chair”" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <ul ref={grid}>
        {shown.map((item) => (
          <li key={item.name} data-id={item.name}>
            <svg viewBox="0 0 80 80" aria-hidden="true"><path d={item.art} /></svg>
            {item.name}
          </li>
        ))}
        {shown.length === 0 && <li className="n-none">Nothing matches. Try another word.</li>}
      </ul>
      <p className="n-sr" aria-live="polite">{shown.length} products shown</p>
    </div>
  );
}

/* ---------------- Choices become a WhatsApp message ---------------- */

const SLOTS = ['10:00 am', '12:30 pm', '4:00 pm', '6:30 pm'];

export function BookingDemo() {
  const [day, setDay] = useState(1);
  const [slot, setSlot] = useState(SLOTS[2]);
  const days = [0, 1, 2, 3, 4].map((offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset + 1);
    return date;
  });
  const chosen = days[day].toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="n-book n-lite">
      <div>
        <p className="n-cap">Choose a day</p>
        <div className="n-days">
          {days.map((date, i) => (
            <button key={date.getDate()} type="button" aria-pressed={i === day} onClick={() => setDay(i)}>
              {date.toLocaleDateString(dateLocale(), { weekday: 'short' })}<b>{date.getDate()}</b>
            </button>
          ))}
        </div>
        <p className="n-cap">Choose a time</p>
        <div className="n-opts">
          {SLOTS.map((item) => (
            <button key={item} type="button" aria-pressed={item === slot} onClick={() => setSlot(item)}>{item}</button>
          ))}
        </div>
      </div>
      <div className="n-chat" aria-live="polite">
        <p className="n-cap">Arrives on your WhatsApp</p>
        <p className="n-msg" key={chosen + slot}>Hello, I would like to book {chosen} at {slot}. Is that available?</p>
        <p className="n-msg n-reply">Yes, that time is yours. See you then.</p>
      </div>
    </div>
  );
}

/* ---------------- The same page, before and after ---------------- */

export function RescueDemo() {
  const [fixed, setFixed] = useState(false);
  return (
    <div className="n-rescue n-lite">
      <div className={`n-handset ${fixed ? 'is-fixed' : ''}`} aria-hidden="true">
        <div className="n-old-nav"><b>Sai Hardware</b><span>Home | About Us | Products | Enquiry | Contact Us</span></div>
        <strong>{fixed ? 'Everything for your next repair' : 'WELCOME TO OUR WEBSITE'}</strong>
        <p>{fixed ? 'Tools, paint and fittings. Call before you come and we will keep it ready.' : 'We are leading dealer of all types of hardware items, tools, paints, fittings etc. Please contact for best rate. Site best viewed on computer.'}</p>
        <em>{fixed ? 'Call the shop' : 'click here'}</em>
        <div><i /><i /><i /><i /></div>
      </div>
      <div>
        <p className="n-cap">A sample shop site on a phone</p>
        <ul className="n-checks">
          {['Readable without zooming', 'Fits the phone screen', 'One clear button to call', 'Words a customer would use'].map((item) => (
            <li key={item} className={fixed ? 'is-ok' : ''}>{item}</li>
          ))}
        </ul>
        <button type="button" className="n-btn" onClick={() => setFixed((v) => !v)}>
          {fixed ? 'Show the old one' : 'Rebuild this page'}
        </button>
      </div>
    </div>
  );
}

/* ---------------- What ends up in the client's name ---------------- */

export function OwnerDemo() {
  const [usual, setUsual] = useState(false);
  const rows: [string, string, string][] = [
    ['Domain name', 'Registered to you', 'In someone else’s account'],
    ['Hosting account', 'Set up in your name', 'Nobody remembers the login'],
    ['Google Business Profile', 'You are the owner', 'Owned by an old agency'],
    ['Monthly charges', 'Named before you agree', 'Nobody can explain them'],
  ];
  return (
    <div className="n-owner n-lite">
      <div className="n-opts" role="group" aria-label="Compare">
        <button type="button" aria-pressed={!usual} onClick={() => setUsual(false)}>With us</button>
        <button type="button" aria-pressed={usual} onClick={() => setUsual(true)}>When it goes wrong</button>
      </div>
      <dl className={usual ? 'is-usual' : ''} aria-live="polite">
        {rows.map(([item, ours, theirs], i) => (
          <div key={item} style={{ transitionDelay: `${i * 50}ms` }}><dt>{item}</dt><dd key={String(usual)}>{usual ? theirs : ours}</dd></div>
        ))}
      </dl>
    </div>
  );
}
