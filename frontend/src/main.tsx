import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { firstLang, setLang } from './i18n/core';
import { fetchOthers, fetchPage } from './pages';
import { captureAttribution } from './utils/attribution';
import './styles/fonts.css';
import './styles/offer.css';
import './styles/tokens.css';
import './styles/sections.css';
import './styles/mobile.css';
import './styles/polish.css';
import './styles/interactions.css';
import './styles/theme.css';
import './styles/advisor.css';
import './styles/buttons.css';
import './styles/webservices.css';

// Record campaign parameters before the router rewrites the URL.
captureAttribution();

const root = document.getElementById('root')!;

// The built HTML already shows this page. It is replaced only once everything
// needed to draw the same page again is here, so nothing blinks.
async function start() {
  await Promise.all([
    fetchPage(window.location.pathname).catch(() => undefined),
    setLang(firstLang(), false).catch(() => undefined),
  ]);
  if (root.firstElementChild) document.documentElement.dataset.ready = '';
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <BrowserRouter><App /></BrowserRouter>
    </React.StrictMode>,
  );
  requestAnimationFrame(() => document.documentElement.removeAttribute('data-wait'));

  const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 2500));
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!saving) window.addEventListener('load', () => idle(() => { void fetchOthers(); }), { once: true });
  if (!saving && document.readyState === 'complete') idle(() => { void fetchOthers(); });
}
void start();
