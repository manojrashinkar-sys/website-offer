import { useEffect, useRef, useState } from 'react';
import { prefersCalm } from '../motion';

const WITH = [
  { title: 'They look you up', body: 'Your website, timings and directions are there, and they are right.' },
  { title: 'They look around', body: 'Products, photographs and answers are ready, even at eleven at night.' },
  { title: 'They tap once', body: 'WhatsApp opens with the product already in the message.' },
  { title: 'You reply to a clear enquiry', body: 'You know what they need, how many and where, before you type a word.' },
];
const WITHOUT = [
  { title: 'They look you up', body: 'An old directory page comes up, with a number you stopped using.' },
  { title: 'They ask the basics', body: 'There is nothing to look at, so they message to ask what you sell.' },
  { title: 'They wait', body: 'You send the same brochure and photographs again, when you are free.' },
  { title: 'They move on', body: 'Another business answered first, because its website already had.' },
];
const ASK = 'Hello, I saw Model B on your website. I need 20 pieces in Nashik. Can you quote?';
const CHATS: Record<string, [boolean, string][]> = {
  with2: [[false, ASK]],
  with3: [[false, ASK], [true, 'Yes. Sending the quotation today.']],
  without1: [[false, 'Hi'], [false, 'What products do you have?']],
  without2: [[false, 'What products do you have?'], [false, 'Please send photos'], [false, 'Any rate list?'], [true, 'Will send in the evening']],
};
const PAUSE = 4500;

function Screen({ step, site }: { step: number; site: boolean }) {
  if (step === 0) {
    return (
      <div className="n-jsearch">
        <p>your business name</p>
        {site
          ? <div className="n-jhit"><small>yourbusiness.in</small><b>Your Business</b><span>Products, timings and directions.</span><div><i>Open now</i><i>Directions</i><i>Call</i></div></div>
          : <div className="n-jhit is-old"><small>old-listing.example</small><b>Your Busness (unverified)</b><span>Phone not in service. Timings unknown.</span></div>}
        <div className="n-jghost"><i /><i /><i /></div>
        <div className="n-jghost"><i /><i /><i /></div>
      </div>
    );
  }
  if (step === 1 && site) {
    return (
      <div className="n-jsite">
        <p>Your Business</p><strong>Built for daily use</strong><em>See the range</em>
        <div><span>Model A</span><span>Model B</span><span>Model C</span><span>Model D</span></div>
      </div>
    );
  }
  if (step === 3 && !site) return <div className="n-jgone"><b>No new messages</b><span>They chose someone else.</span></div>;
  return (
    <div className="n-jchat">
      <p>WhatsApp</p>
      {CHATS[`${site ? 'with' : 'without'}${step}`].map(([mine, text]) => <span key={text} className={mine ? 'is-you' : ''}>{text}</span>)}
    </div>
  );
}

/** One customer, followed from search to enquiry, with and without a website. */
export default function Journey() {
  const [site, setSite] = useState(true);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Starts by itself once, when first seen. Choosing a step stops it.
  useEffect(() => {
    if (!root.current || prefersCalm()) return undefined;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setPlaying(true); watch.disconnect(); }
    }, { threshold: 0.4 });
    watch.observe(root.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setTimeout(() => setStep((at) => (at + 1) % 4), PAUSE);
    return () => window.clearTimeout(timer);
  }, [playing, step, site]);

  const compare = (on: boolean) => { setSite(on); setStep(0); };

  return (
    <section className="n-sec n-journey">
      <div className="n-w">
        <div className="n-jhead">
          <h2>Follow one customer</h2>
          <div className="n-opts" role="group" aria-label="Compare">
            <button type="button" aria-pressed={site} onClick={() => compare(true)}>With a website</button>
            <button type="button" aria-pressed={!site} onClick={() => compare(false)}>Without one</button>
          </div>
        </div>
        <div className="n-jgrid" ref={root}>
          <ol className={playing ? 'is-playing' : ''}>
            {(site ? WITH : WITHOUT).map((item, i) => (
              <li key={item.title} className={i === step ? 'on' : ''}>
                <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => { setPlaying(false); setStep(i); }}>
                  <strong>{item.title}</strong><span>{item.body}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="n-jview">
            <div className="n-jphone n-lite" aria-hidden="true"><div key={`${site}${step}`}><Screen step={step} site={site} /></div></div>
            <button type="button" onClick={() => setPlaying((on) => !on)}>{playing ? 'Pause' : 'Play the story'}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
