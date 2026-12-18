// Builds the server version of the site and hands back its render function.
// Shared by the build (prerender.mjs) and the checks (verify-*.mjs).
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

// The least a component may look at while it is being drawn outside a browser.
const noop = () => {};
const media = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
const store = { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.window = {
  location: { hostname: '', pathname: '/', search: '', href: '/', host: '' },
  matchMedia: media, localStorage: store, sessionStorage: store,
  addEventListener: noop, removeEventListener: noop, scrollY: 0,
};
globalThis.localStorage ??= store;
globalThis.sessionStorage ??= store;

export async function loadSite() {
  const outDir = resolve(`node_modules/.cache/site-server-${process.pid}`);
  await build({ logLevel: 'error', build: { ssr: 'src/entry-server.tsx', outDir, emptyOutDir: true, copyPublicDir: false } });
  const site = await import(pathToFileURL(`${outDir}/entry-server.js`).href);
  return { ...site, clean: () => rmSync(outDir, { recursive: true, force: true }) };
}
