/**
 * Website check: fetches one public page and reports what it finds.
 *
 * Self-contained on purpose, like advisor/chat.ts. See the note there.
 *
 * The address comes from a visitor, so this is a server fetching whatever a
 * stranger asks for. The guards: http and https on their usual ports only, no
 * raw IP addresses, and the address is checked inside the socket's own DNS
 * lookup, so the address that was approved is the one connected to. Every
 * redirect goes through the same gate. Page content is never returned.
 */

/* Node built-ins, reached without imports so this needs no Node types. */
interface Incoming {
  statusCode?: number;
  headers: Record<string, string | string[] | undefined>;
  on(event: string, fn: (arg: any) => void): void;
  destroy(): void;
}
const builtin = (name: string): any => (globalThis as any).process.getBuiltinModule(name);

const MAX_BYTES = 2_500_000;
const TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 5;

/* ---------------- guards ---------------- */

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 6;
const hits = new Map<string, number[]>();

function allowed(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return false;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 500) hits.forEach((times, k) => { if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(k); });
  return true;
}

/** Anything that is not an ordinary public internet address. */
export function isPrivate(ip: string): boolean {
  if (ip.includes(':')) {
    const low = ip.toLowerCase();
    // Only global unicast (2000::/3), without the ranges that wrap an IPv4 address.
    return !/^[23][0-9a-f]{3}:/.test(low) || low.startsWith('2002:') || /^2001:(0{0,4}:|0?db8:)/.test(low);
  }
  const [a, b, c] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224
    || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
    || (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 198 && (b === 18 || b === 19))
    || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113);
}

export function parseAddress(raw: string): URL | null {
  const text = raw.trim();
  if (!text || text.length > 2000 || /\s/.test(text)) return null;
  let url: URL;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password) return null;
  const host = url.hostname.replace(/\.$/, '');
  if (builtin('node:net').isIP(host.replace(/^\[|\]$/g, '')) || !host.includes('.')) return null;
  if (/\.(local|localhost|internal|lan|home|corp|intranet|test|invalid)$/i.test(host)) return null;
  url.hash = '';
  return url;
}

/** Resolves a name and refuses it unless every answer is public. */
function publicLookup(host: string, options: any, done: (error: Error | null, address?: any, family?: number) => void) {
  builtin('node:dns').lookup(host, { all: true }, (error: Error | null, list: { address: string; family: number }[]) => {
    if (error) { done(error); return; }
    if (!list.length || list.some((item) => isPrivate(item.address))) { done(new Error('blocked')); return; }
    if (options?.all) done(null, list);
    else done(null, list[0].address, list[0].family);
  });
}

/* ---------------- fetching ---------------- */

interface Page { url: URL; status: number; headers: Incoming['headers']; html: string; firstByteMs: number }

function getOnce(url: URL, deadline: number): Promise<Page> {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const request = builtin(url.protocol === 'https:' ? 'node:https' : 'node:http').get(url, {
      lookup: publicLookup,
      headers: { 'User-Agent': 'WebsiteCheck/1.0', Accept: 'text/html', 'Accept-Encoding': 'gzip, br', 'Accept-Language': 'en' },
    }, (response: Incoming) => {
      const firstByteMs = Date.now() - started;
      const chunks: unknown[] = [];
      let bytes = 0;
      const finish = () => {
        clearTimeout(timer);
        let html = '';
        try {
          const raw = builtin('node:buffer').Buffer.concat(chunks);
          const zlib = builtin('node:zlib');
          const coding = String(response.headers['content-encoding'] ?? '');
          const limit = { maxOutputLength: MAX_BYTES * 4 };
          html = (coding === 'gzip' ? zlib.gunzipSync(raw, { ...limit, finishFlush: zlib.constants.Z_SYNC_FLUSH })
            : coding === 'br' ? zlib.brotliDecompressSync(raw, limit) : raw).toString('utf8');
        } catch { /* left empty, and reported as unreadable */ }
        resolve({ url, status: response.statusCode ?? 0, headers: response.headers, html, firstByteMs });
      };
      response.on('data', (chunk: { length: number }) => {
        bytes += chunk.length;
        chunks.push(chunk);
        if (bytes > MAX_BYTES) { finish(); response.destroy(); }
      });
      response.on('end', finish);
      response.on('error', reject);
    });
    const timer = setTimeout(() => request.destroy(new Error('timeout')), Math.max(1, deadline - Date.now()));
    request.on('error', (error: Error) => { clearTimeout(timer); reject(error); });
  });
}

async function load(start: URL, deadline: number): Promise<Page> {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const page = await getOnce(url, deadline);
    const to = page.headers.location;
    if (page.status < 300 || page.status >= 400 || typeof to !== 'string') return page;
    const next = parseAddress(new URL(to, url).href);
    if (!next) throw new Error('blocked');
    url = next;
  }
  throw new Error('redirects');
}

/* ---------------- reading the page ---------------- */

export interface Finding { id: string; state: 'pass' | 'warn' | 'fail' | 'skip'; detail?: string }

const attr = (tag: string, name: string) => {
  const found = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return found ? (found[2] ?? found[3] ?? found[4] ?? '').trim() : null;
};

export function inspect(page: Pick<Page, 'url' | 'html' | 'firstByteMs' | 'headers'>): Finding[] {
  const html = page.html.replace(/<!--[\s\S]*?-->/g, '');
  const body = html.replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, '');
  const tags = (name: string, from = html) => from.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
  const meta = (key: string) => {
    const tag = tags('meta').find((item) => (attr(item, 'name') ?? attr(item, 'property') ?? '').toLowerCase() === key);
    return tag ? attr(tag, 'content') : null;
  };
  // Built in the browser: the server sends a shell, so the content cannot be judged from here.
  const words = body.replace(/<title[\s\S]*?<\/title>/i, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const shell = words.length < 250 && /<script\b/i.test(html);

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim();
  const about = meta('description') ?? '';
  const images = tags('img', body);
  const plain = images.filter((tag) => attr(tag, 'alt') === null && !/\salt(\s|>|\/)/i.test(tag)).length;
  const contact = /href\s*=\s*["']?(tel:|https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com))/i.test(html);
  const hidden = /noindex/i.test(`${meta('robots') ?? ''} ${page.headers['x-robots-tag'] ?? ''}`);

  return [
    { id: 'secure', state: page.url.protocol === 'https:' ? 'pass' : 'fail' },
    { id: 'speed', state: page.firstByteMs < 900 ? 'pass' : page.firstByteMs < 2200 ? 'warn' : 'fail', detail: `${(page.firstByteMs / 1000).toFixed(1)} s` },
    { id: 'phone', state: /width\s*=\s*device-width/i.test(meta('viewport') ?? '') ? 'pass' : 'fail' },
    { id: 'google', state: hidden ? 'fail' : 'pass' },
    { id: 'title', state: !title ? 'fail' : title.length < 12 || title.length > 70 ? 'warn' : 'pass', detail: title ? `${title.length} letters` : undefined },
    { id: 'about', state: !about ? 'fail' : about.length < 50 || about.length > 180 ? 'warn' : 'pass', detail: about ? `${about.length} letters` : undefined },
    { id: 'share', state: meta('og:image') ? 'pass' : meta('og:title') ? 'warn' : 'fail' },
    { id: 'heading', state: /<h1\b/i.test(body) ? 'pass' : shell ? 'skip' : 'fail' },
    { id: 'pictures', state: !images.length ? 'skip' : !plain ? 'pass' : plain / images.length > 0.4 ? 'fail' : 'warn', detail: plain ? `${plain} of ${images.length}` : undefined },
    { id: 'contact', state: contact ? 'pass' : shell || /whatsapp|wa\.me/i.test(html) ? 'skip' : 'fail' },
  ];
}

/* ---------------- handler ---------------- */

interface Req { method?: string; body?: unknown; headers: Record<string, string | string[] | undefined> }
interface Res { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void }

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }

  let body = req.body as { url?: unknown } | null;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const typed = typeof body?.url === 'string' ? body.url.trim() : '';
  const url = parseAddress(typed);
  if (!url) { res.status(400).json({ error: 'address' }); return; }

  const forwarded = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded ?? 'unknown').split(',')[0].trim();
  if (!allowed(ip)) { res.status(429).json({ error: 'busy' }); return; }

  const deadline = Date.now() + TIMEOUT_MS;
  try {
    let page: Page;
    try {
      page = await load(url, deadline);
    } catch (error) {
      // An address typed without a scheme may belong to a site with no https at all.
      if (/^https?:/i.test(typed) || (error as Error).message === 'blocked' || deadline - Date.now() < 1500) throw error;
      page = await load(new URL(url.href.replace(/^https:/, 'http:')), deadline);
    }
    if (page.status >= 400) { res.status(200).json({ error: 'status', status: page.status }); return; }
    if (!/<html|<head|<body|<!doctype/i.test(page.html)) { res.status(200).json({ error: 'unreadable' }); return; }
    res.status(200).json({ host: page.url.hostname, findings: inspect(page) });
  } catch {
    // One answer for every failure, so this cannot be used to probe networks.
    res.status(200).json({ error: 'unreachable' });
  }
}
