import { useState, type CSSProperties } from 'react';
import { dateLocale } from '../../i18n/core';

const DAYS = [6, 9, 7, 12, 10, 4, 3, 8, 11, 9, 14, 12, 5, 4, 9, 12, 10, 15, 13, 6, 5, 11, 13, 12, 17, 14, 7, 6];
const STAGES = ['New', 'Quoted', 'Won'];
const START = [
  { who: 'Anand Traders', what: '40 storage racks', value: 182000, stage: 0 },
  { who: 'Sunrise Foods', what: 'Conveyor, 12 metre', value: 264000, stage: 0 },
  { who: 'Metro Clinic', what: 'Reception furniture', value: 96000, stage: 1 },
  { who: 'Blue Hill Resort', what: 'Outdoor seating', value: 148000, stage: 2 },
];
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** A small working back office. Every company and figure in it is a sample. */
export default function Dashboard() {
  const [span, setSpan] = useState(7);
  const [source, setSource] = useState('All');
  const [jobs, setJobs] = useState(START);
  const [over, setOver] = useState<number | null>(null);

  const daily = DAYS.slice(-span).map((n) => {
    const chat = Math.round(n * 0.6);
    return { All: n, WhatsApp: chat, Form: n - chat }[source] ?? n;
  });
  const top = Math.max(...daily);
  const shown = over ?? daily.indexOf(top);
  const label = (i: number) => {
    const date = new Date();
    date.setDate(date.getDate() - (span - i));
    return date.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
  };
  const worth = (done: boolean) => jobs.filter((job) => (job.stage === 2) === done).reduce((sum, job) => sum + job.value, 0);

  return (
    <div className="n-dash n-lite">
      <div className="n-dashbar">
        <strong>Sample dashboard</strong>
        <div className="n-opts" role="group" aria-label="Period">
          {[7, 28].map((n) => <button key={n} type="button" aria-pressed={n === span} onClick={() => { setSpan(n); setOver(null); }}>{n} days</button>)}
        </div>
        <div className="n-opts" role="group" aria-label="Source">
          {['All', 'WhatsApp', 'Form'].map((item) => <button key={item} type="button" aria-pressed={item === source} onClick={() => { setSource(item); setOver(null); }}>{item}</button>)}
        </div>
      </div>
      <dl className="n-dashnums" aria-live="polite">
        <div><dt>Enquiries</dt><dd>{daily.reduce((a, b) => a + b, 0)}</dd></div>
        <div><dt>Open work</dt><dd>{rupees(worth(false))}</dd></div>
        <div><dt>Won</dt><dd>{rupees(worth(true))}</dd></div>
      </dl>
      <p className="n-label">Enquiries per day</p>
      <div
        className="n-bars" role="img" onPointerLeave={() => setOver(null)}
        aria-label={`Enquiries per day over ${span} days: ${daily.map((n, i) => `${label(i)} ${n}`).join(', ')}`}
      >
        {daily.map((n, i) => (
          <div key={`${span}-${i}`} onPointerEnter={() => setOver(i)} onPointerDown={() => setOver(i)} className={i === shown ? 'on' : ''}>
            {i === shown && <span className={i < span * 0.15 ? 'is-l' : i > span * 0.85 ? 'is-r' : ''}><b>{n}</b> {label(i)}</span>}
            <i style={{ '--h': n / top } as CSSProperties} />
          </div>
        ))}
      </div>
      <p className="n-label">Latest work. Tap a stage to move it forward.</p>
      <ul className="n-jobs">
        {jobs.map((job, i) => (
          <li key={job.who}>
            <div><strong>{job.who}</strong><small>{job.what}</small></div>
            <span>{rupees(job.value)}</span>
            <button
              type="button" className={`is-${job.stage}`}
              aria-label={`${job.who}: ${STAGES[job.stage]}. Change to ${STAGES[(job.stage + 1) % 3]}`}
              onClick={() => setJobs((all) => all.map((row, at) => (at === i ? { ...row, stage: (row.stage + 1) % 3 } : row)))}
            >{STAGES[job.stage]}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
