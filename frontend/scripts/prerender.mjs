// Writes every public page as finished HTML, with its own title, description
// and address. People see words before any script has run, and Google and
// WhatsApp read the right page. Runs at the end of `npm run build`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadSite } from './page-render.mjs';

const shell = readFileSync('dist/index.html', 'utf8');
const { render, addresses, clean } = await loadSite();

const safe = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const setTag = (html, attr, key, value) => {
  const tag = `<meta ${attr}="${key}" content="${safe(value)}" />`;
  const old = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`);
  return old.test(html) ? html.replace(old, () => tag) : html.replace('<!--page-head-->', () => `${tag}\n    <!--page-head-->`);
};

// Unknown addresses and the private leads page start from this empty shell.
writeFileSync('dist/app.html', setTag(shell, 'name', 'robots', 'noindex').replace('<!--page-head-->', ''));

for (const address of addresses) {
  const { html, meta } = await render(address);
  if (html.length < 4000) throw new Error(`${address} came out almost empty`);
  let page = shell
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${safe(meta.title)}</title>`)
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);
  page = setTag(page, 'name', 'description', meta.description);
  Object.entries(meta.og ?? {}).forEach(([key, value]) => { page = setTag(page, 'property', key, value); });
  Object.entries(meta.twitter ?? {}).forEach(([key, value]) => { page = setTag(page, 'name', key, value); });
  const head = [
    `<link rel="canonical" href="${meta.canonical}" />`,
    ...(meta.structuredData ?? []).map((data) => `<script type="application/ld+json" data-built>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`),
  ].join('\n    ');
  page = page.replace('<!--page-head-->', () => head);
  const file = address === '/' ? 'dist/index.html' : `dist${address}/index.html`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page);
  console.log(`  ${file.padEnd(30)} ${(page.length / 1024).toFixed(0)} kB`);
}
clean();
process.exit(0);
