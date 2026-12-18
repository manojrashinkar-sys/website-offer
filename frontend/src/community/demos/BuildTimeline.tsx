import { useRef, useState } from 'react';
import { stepDetail, steps } from '../../content/communityContent';
import { useScrollFrame } from '../motion';

/**
 * The six stages beside one canvas. The same pieces stay on it throughout:
 * questions become a checklist, loose material arrives, and at the build stage
 * it moves into place and becomes a page.
 */
export default function BuildTimeline() {
  const list = useRef<HTMLOListElement>(null);
  const [stage, setStage] = useState(0);

  useScrollFrame(() => {
    const line = window.innerHeight * (window.innerWidth > 900 ? 0.5 : 0.72);
    let at = 0;
    Array.from(list.current?.children ?? []).forEach((node, i) => {
      if (node.getBoundingClientRect().top < line) at = i;
    });
    setStage(at);
  });

  return (
    <section className="n-sec n-build">
      <div className="n-w n-buildgrid">
        <div className="n-canvaswrap">
          <div className={`n-canvas n-lite s${stage} ${stage >= 3 ? 'is-built' : ''}`} aria-hidden="true">
            <div className="n-url">{stage === 5 ? 'yourbusiness.in' : stage >= 3 ? 'Preview' : 'Notes'}</div>
            <div className="n-ask"><span>Who buys from you?</span><span>What should they do here?</span><span>What is not working now?</span></div>
            <div className="n-todo"><span>Home, products, contact</span><span>WhatsApp on every page</span><span>Costs named in writing</span><span>Domain in your name</span></div>
            <b className="n-pc n-pc-logo">Logo</b>
            <b className="n-pc n-pc-head">Your headline</b>
            <b className="n-pc n-pc-text"><i /><i /><i /></b>
            <b className="n-pc n-pc-btn">Enquire</b>
            <b className="n-pc n-pc-photo">Photo</b>
            <b className="n-pc n-pc-a">Product</b>
            <b className="n-pc n-pc-b">Product</b>
            <b className="n-pc n-pc-c">Product</b>
            <span className="n-tick">Checked on real phones</span>
            <span className="n-live">Live</span>
          </div>
        </div>
        <ol ref={list}>
          {steps.map((step, i) => (
            <li key={step.n} className={i === stage ? 'on' : ''}>
              <h2>{i + 1}. {step.title}</h2>
              <p>{step.body}</p>
              <dl>
                <div><dt>What you provide</dt><dd>{stepDetail[step.n].youProvide}</dd></div>
                <div><dt>What you get</dt><dd>{stepDetail[step.n].youGet}</dd></div>
              </dl>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
