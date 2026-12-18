// Draws each page to HTML while the site is being built, so people and search
// engines receive the words at once. Used by scripts/prerender.mjs.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App';
import { drawnMeta, type DocumentMeta } from './hooks/useDocumentMeta';
import { setLang, type Lang } from './i18n/core';
import marathi from './i18n/mr';
import * as marathiAnswers from './i18n/mr-faq';
import { pages } from './content/communityContent';
import { fetchPage } from './pages';

export const addresses = Object.values(pages).map((page) => `/${page.path}`);

export async function render(address: string, lang: Lang = 'en'): Promise<{ html: string; meta: DocumentMeta }> {
  await Promise.all([fetchPage(address), setLang(lang, false)]);
  const html = renderToString(<StaticRouter location={address}><App /></StaticRouter>);
  return { html, meta: drawnMeta() };
}
export { marathi, marathiAnswers };
