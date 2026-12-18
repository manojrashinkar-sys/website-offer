import { trackEvent } from '../analytics';
import { setLang, useLang } from './core';

/** Names the language it switches to, in that language, so it can be read by
    someone who cannot read the page they are on. The address never changes. */
export default function LangToggle({ variant = 'bar' }: { variant?: 'bar' | 'row' }) {
  const next = useLang() === 'mr' ? 'en' : 'mr';
  const change = () => {
    trackEvent('language_changed', { to: next });
    setLang(next).catch(() => { /* Offline: the page stays as it is. */ });
  };
  return (
    <button
      type="button" lang={next} className={`n-langbtn is-${variant}`} onClick={change}
      aria-label={next === 'mr' ? 'मराठीत पाहा, switch to Marathi' : 'Switch to English, इंग्रजीत पाहा'}
    >
      {next === 'mr' ? 'मराठी' : 'English'}
    </button>
  );
}
