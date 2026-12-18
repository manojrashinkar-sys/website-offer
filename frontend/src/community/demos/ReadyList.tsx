import { useState, type CSSProperties } from 'react';
import { readyGroups } from '../../content/planContent';
import { WhatsAppButton } from '../Actions';

const KEY = 'ws_ready';
const ALL = readyGroups.flatMap((group) => group.items);

function saved(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? ALL.filter((item) => list.includes(item)) : [];
  } catch {
    return [];
  }
}

/** The material a project needs, ticked off and kept on the visitor's device. */
export default function ReadyList() {
  const [have, setHave] = useState(saved);

  const toggle = (item: string) => {
    const next = ALL.filter((other) => (other === item ? !have.includes(item) : have.includes(other)));
    setHave(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Blocked storage: the list still works, it is just not kept.
    }
  };

  return (
    <section className="n-sec n-ready" id="ready">
      <div className="n-w n-readygrid">
        <div className="n-readyside">
          <h2>What do you already have?</h2>
          <p>Tick what is ready. It does not have to be perfect, because we can shape rough material. Your ticks stay on this device.</p>
          <div className="n-ring" style={{ '--part': have.length / ALL.length } as CSSProperties}>
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" /><circle cx="50" cy="50" r="43" pathLength={1} /></svg>
            <p role="status"><b>{have.length}</b> of {ALL.length} ready</p>
          </div>
          <WhatsAppButton
            page="process" placement="community_ready"
            details={['Business:', `Ready: ${have.join(', ') || 'nothing yet'}`, `Still needed: ${ALL.filter((item) => !have.includes(item)).join(', ') || 'nothing'}`]}
          >Send my list on WhatsApp</WhatsAppButton>
        </div>
        <div>
          {readyGroups.map((group) => (
            <fieldset key={group.title}>
              <legend>{group.title}</legend>
              <div className="n-needs">
                {group.items.map((item) => (
                  <label key={item}><input type="checkbox" checked={have.includes(item)} onChange={() => toggle(item)} />{item}</label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </div>
    </section>
  );
}
