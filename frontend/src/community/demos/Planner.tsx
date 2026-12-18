import { useState } from 'react';
import { trackEvent } from '../../analytics';
import { businessTypes, needs } from '../../content/planContent';
import { DiscussButton, WhatsAppButton } from '../Actions';
import PlanStage from './PlanStage';

/** Choose the business and what it needs, and the plan redraws itself. */
export default function Planner() {
  const [type, setType] = useState(businessTypes[0]);
  const [picked, setPicked] = useState<string[]>([]);

  const chosen = needs.filter((need) => picked.includes(need.label));
  const app = chosen.some((need) => need.app);
  const kind = app ? 'Web application' : chosen.length ? 'Professional business website' : 'Business profile website';
  const pages = [...type.pages, ...chosen.flatMap((need) => need.page ?? []), 'Contact'];
  const features = [...new Set([...type.features, ...chosen.map((need) => need.feature)])];
  const charges = ['Domain name', ...(app ? ['Server and database'] : []), ...chosen.flatMap((need) => need.charge ?? [])];
  const toggle = (label: string) => setPicked((all) => (all.includes(label) ? all.filter((item) => item !== label) : [...all, label]));

  return (
    <section className="n-sec n-plan" id="planner">
      <div className="n-w n-plangrid">
        <div>
          <fieldset>
            <legend>What kind of business is it?</legend>
            <div className="n-opts">
              {businessTypes.map((item) => (
                <button
                  key={item.label} type="button" aria-pressed={item === type}
                  onClick={() => { setType(item); trackEvent('business_type_selected', { type: item.label }); }}
                >{item.label}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>What else should it do?</legend>
            <div className="n-needs">
              {needs.map((need) => (
                <label key={need.label}>
                  <input type="checkbox" checked={picked.includes(need.label)} onChange={() => toggle(need.label)} />
                  {need.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="n-sheet">
          <p className="n-cap">Your plan</p>
          <h2 aria-live="polite">{kind}</h2>
          <p>{type.why}</p>
          <PlanStage pages={pages} app={app} />
          <div className="n-tree">
            <b>Home</b>
            <ul>{pages.map((page) => <li key={page}><i aria-hidden="true" />{page}</li>)}</ul>
          </div>
          <dl>
            <div><dt>Built in</dt><dd>{features.join(', ')}</dd></div>
            <div><dt>Main button</dt><dd>{type.action}</dd></div>
            <div><dt>Runs on</dt><dd>{app ? 'Managed hosting, with a server and a database' : 'Managed hosting, with no server to look after'}</dd></div>
            <div><dt>You pay others for</dt><dd>{charges.join(', ')}</dd></div>
          </dl>
          <div className="n-acts">
            <DiscussButton placement="community_planner" />
            <WhatsAppButton
              page="plan" placement="community_planner"
              details={[`Business: ${type.label}`, `Plan: ${kind}`, `Pages: Home, ${pages.join(', ')}`, `Features: ${features.join(', ')}`, 'City:']}
            >Send this plan on WhatsApp</WhatsAppButton>
          </div>
        </div>
      </div>
    </section>
  );
}
