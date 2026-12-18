import { useId, useState, type CSSProperties } from 'react';
import { dateLocale, tr } from '../../i18n/core';

const PHOTOS = [
  { name: 'Plant', tone: '#17324d', art: 'M0 200V120l60-34v34l60-34v34l60-34v114M210 200V40h26v160M250 200V70h26v130M0 200h320' },
  { name: 'Machining', tone: '#243b38', art: 'M160 40a70 70 0 100 140 70 70 0 000-140M160 80a30 30 0 100 60 30 30 0 000-60M160 40V20M160 200v-20M90 110H68M252 110h-22M110 60L94 44M210 160l16 16M110 160l-16 16M210 60l16-16' },
  { name: 'On site', tone: '#4a3420', art: 'M70 200V30h190M70 70l40-40M230 30v70M210 100h40v30h-40zM20 200h290M130 200v-50h90v50M160 150v50M190 150v50' },
];
const BUTTONS = ['Request a quote', 'Call the office', 'Chat on WhatsApp'];

interface Page { headline: string; notice: string; noticeOn: boolean; photo: number; button: string }

const FIRST: Page = {
  headline: 'Precision parts, made to your drawing',
  notice: 'Factory visits open Monday to Friday', noticeOn: false, photo: 0, button: BUTTONS[0],
};
const LABELS: Record<keyof Page, string> = {
  headline: 'headline', notice: 'notice text', noticeOn: 'notice bar', photo: 'photo', button: 'button',
};
const clock = () => new Date().toLocaleTimeString(dateLocale(), { hour: 'numeric', minute: '2-digit' });

/** Edit a page, publish it, and go back to an earlier version. */
export default function SiteEditor() {
  const id = useId();
  const [draft, setDraft] = useState(FIRST);
  const [history, setHistory] = useState([{ n: 1, page: FIRST, label: 'First version', at: 'Yesterday' }]);
  const live = history[0];
  const changed = (Object.keys(FIRST) as (keyof Page)[]).filter((key) => draft[key] !== live.page[key]);
  const set = (patch: Partial<Page>) => setDraft((page) => ({ ...page, ...patch }));

  const publish = (page: Page, label: string) => {
    setDraft(page);
    setHistory((all) => [{ n: all[0].n + 1, page, label, at: clock() }, ...all].slice(0, 3));
  };

  return (
    <div className="n-cms n-lite">
      <div className="n-cmsbar">
        <strong>Website manager</strong>
        <span className={changed.length ? 'is-draft' : ''} role="status">
          {changed.length ? `${changed.length} unpublished ${changed.length === 1 ? 'change' : 'changes'}` : 'Everything is live'}
        </span>
        <button
          type="button" className="n-btn" disabled={!changed.length}
          onClick={() => publish(draft, `Changed ${changed.map((key) => LABELS[key]).join(', ')}`)}
        >Publish</button>
      </div>
      <div className="n-cmsbody">
        <div className="n-cmsform">
          <label htmlFor={`${id}h`}>Headline</label>
          <textarea id={`${id}h`} rows={2} maxLength={60} value={tr(draft.headline)} onChange={(e) => set({ headline: e.target.value })} />
          <div className="n-cmsline">
            <label htmlFor={`${id}n`}>Notice bar</label>
            <button
              type="button" role="switch" aria-checked={draft.noticeOn} aria-label="Show the notice bar"
              className="n-switch" onClick={() => set({ noticeOn: !draft.noticeOn })}
            ><i /></button>
          </div>
          <input id={`${id}n`} maxLength={48} value={tr(draft.notice)} onChange={(e) => set({ notice: e.target.value, noticeOn: true })} />
          <p className="n-label">Main picture</p>
          <div className="n-opts">
            {PHOTOS.map((photo, i) => (
              <button key={photo.name} type="button" aria-pressed={i === draft.photo} onClick={() => set({ photo: i })}>{photo.name}</button>
            ))}
          </div>
          <label htmlFor={`${id}b`}>Main button</label>
          <select id={`${id}b`} value={draft.button} onChange={(e) => set({ button: e.target.value })}>
            {BUTTONS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div>
          <div className="n-cmspage" style={{ '--tone': PHOTOS[draft.photo].tone } as CSSProperties}>
            <div className="n-url">{changed.length ? 'Preview, not published yet' : 'sample-engineering.in'}</div>
            {draft.noticeOn && draft.notice && <p className="n-cmsnotice">{draft.notice}</p>}
            <div className="n-cmshero">
              <svg viewBox="0 0 320 220" key={draft.photo} aria-hidden="true"><path pathLength={1} d={PHOTOS[draft.photo].art} /></svg>
              <strong>{draft.headline || 'Your headline'}</strong>
              <em>{draft.button}</em>
            </div>
          </div>
          <ol className="n-cmslog" aria-label="Version history">
            {history.map((item, i) => (
              <li key={item.n}>
                <span>{item.label}<small>{item.at}</small></span>
                {i === 0
                  ? <b>Live</b>
                  : <button type="button" onClick={() => publish(item.page, `Went back to version ${item.n}`)}>Restore</button>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
