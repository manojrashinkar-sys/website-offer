import { useRef, useState, type FormEvent } from 'react';
import { trackEvent } from '../../analytics';
import { DiscussButton, WhatsAppButton } from '../Actions';

type State = 'pass' | 'warn' | 'fail' | 'skip';
interface Finding { id: string; state: State; detail?: string }
interface Report { host: string; findings: Finding[] }

/** What each check means for the owner: when it passes, and when it does not. */
const SAY: Record<string, { name: string; good: string; bad: string }> = {
  secure: { name: 'Secure address', good: 'Opens over https, with no warning.', bad: 'Browsers may warn visitors that this website is not secure.' },
  speed: { name: 'Server speed', good: 'The server answers quickly.', bad: 'The server is slow to answer, so visitors wait before they see anything.' },
  phone: { name: 'Made for phones', good: 'The page fits a phone screen.', bad: 'On a phone, people must pinch and zoom to read it.' },
  google: { name: 'Open to Google', good: 'Search engines are allowed to show it.', bad: 'The page tells Google not to show it in search.' },
  title: { name: 'Search title', good: 'A clear title for search results.', bad: 'The title in search results is missing, or is not a good length.' },
  about: { name: 'Search description', good: 'Google has a description to show.', bad: 'The description is missing, or is not a good length.' },
  share: { name: 'Link preview', good: 'A picture appears when the link is shared.', bad: 'Shared on WhatsApp, the link shows no picture.' },
  heading: { name: 'Main heading', good: 'The page says what it is about.', bad: 'There is no main heading to say what the page is about.' },
  pictures: { name: 'Described pictures', good: 'Google can understand the pictures.', bad: 'Some pictures have no description, so Google cannot read them.' },
  contact: { name: 'One-tap contact', good: 'People can call or message in one tap.', bad: 'No tap-to-call or WhatsApp link was found on this page.' },
};
const MARK: Record<State, string> = { pass: 'Good', warn: 'Could be better', fail: 'Needs work', skip: 'Could not tell' };
const PROBLEM: Record<string, string> = {
  address: 'That does not look like a website address. Try something like yourbusiness.in',
  busy: 'That is a lot of checks in one minute. Please wait a little and try again.',
  status: 'That address answered with an error page, so there was nothing to check.',
  unreadable: 'That address did not return a web page.',
  unreachable: 'We could not open that website. Check the spelling, or it may be offline.',
};

/** Type an address and get a plain report on the website behind it. */
export default function SiteCheck() {
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const turn = useRef(0);

  const check = async (event: FormEvent) => {
    event.preventDefault();
    const url = address.trim();
    if (!url || busy) return;
    turn.current += 1;
    const mine = turn.current;
    setBusy(true);
    setProblem('');
    setReport(null);
    trackEvent('site_check_started');
    try {
      const response = await fetch('/api/site-check', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }),
      });
      const data = (await response.json()) as Partial<Report> & { error?: string };
      if (mine !== turn.current) return;
      if (data.findings && data.host) setReport({ host: data.host, findings: data.findings });
      else setProblem(PROBLEM[data.error ?? ''] ?? PROBLEM.unreachable);
    } catch {
      if (mine === turn.current) setProblem('The check is not available just now. Please try again in a minute.');
    } finally {
      if (mine === turn.current) setBusy(false);
    }
  };

  const judged = report?.findings.filter((item) => item.state !== 'skip') ?? [];
  const good = judged.filter((item) => item.state === 'pass').length;
  const weak = judged.filter((item) => item.state !== 'pass');

  return (
    <section className="n-sec n-check" id="check">
      <div className="n-w n-checkgrid">
        <div>
          <h2>Already have a website? Check it now.</h2>
          <p className="n-in">We open your page, look at ten things that affect customers, and explain each one in plain words.</p>
          <form onSubmit={check}>
            <label htmlFor="check-url">Website address</label>
            <div className="n-checkbar">
              <input
                id="check-url" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false}
                maxLength={300} placeholder="yourbusiness.in" value={address} onChange={(e) => setAddress(e.target.value)}
              />
              <button type="submit" className="n-btn" disabled={busy}>{busy ? 'Checking' : 'Check'}</button>
            </div>
          </form>
          {problem && <p className="n-checkbad" role="alert">{problem}</p>}
          {report && (
            <div className="n-checksum" role="status">
              <p><b>{good} of {judged.length}</b> are in good shape on {report.host}</p>
              <div className="n-acts">
                <DiscussButton placement="community_check" />
                <WhatsAppButton
                  page="home" placement="community_check"
                  details={[`My website: ${report.host}`, `Checked: ${good} of ${judged.length} good`, ...(weak.length ? [`To improve: ${weak.map((item) => SAY[item.id]?.name ?? item.id).join(', ')}`] : []), 'What I need:']}
                >
                  Send this report
                </WhatsAppButton>
              </div>
            </div>
          )}
        </div>

        <div className={`n-report ${busy ? 'is-busy' : ''}`} aria-busy={busy}>
          <div className="n-bar" aria-hidden="true"><i /><i /><i /><span>{report?.host ?? (address.trim() || 'yourbusiness.in')}</span></div>
          <ul key={report ? 'done' : 'idle'}>
            {(report?.findings ?? Object.keys(SAY).map((id): Finding => ({ id, state: 'skip' }))).map((item, i) => {
              const say = SAY[item.id];
              if (!say) return null;
              return (
                <li key={item.id} className={report ? `is-${item.state}` : 'is-idle'} style={{ animationDelay: `${i * 55}ms` }}>
                  <strong>{say.name}</strong>
                  {report && (
                    <>
                      <em>{MARK[item.state]}{item.detail ? `, ${item.detail}` : ''}</em>
                      <p>{item.state === 'pass' ? say.good : item.state === 'skip' ? 'This page does not show enough for us to judge it.' : say.bad}</p>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
