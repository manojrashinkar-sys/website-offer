/* The site in two languages at one address, as on RB Ads.

   Components are written in plain English. While Marathi is on, the JSX
   runtime beside this file passes each piece of visible text through tr(),
   which looks it up by its English wording. Anything missing stays English, so
   a gap can be seen but never breaks a page. */

import { useSyncExternalStore } from 'react';

export type Lang = 'en' | 'mr';
const KEY = 'ws_lang';

let lang: Lang = 'en';
const words = new Map<string, string>();
let patterns: { test: RegExp; order: string[]; out: string }[] = [];
let cache = new Map<string, string | null>();
const listeners = new Set<() => void>();

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Adds entries. A key may hold {0}, {1} where a name will stand, or {#0} where
    only a number may. */
export function addWords(entries: Record<string, string>) {
  Object.entries(entries).forEach(([english, other]) => {
    const key = tidy(english);
    if (!/\{#?\d\}/.test(key)) { words.set(key, other); return; }
    const order: string[] = [];
    const source = key.split(/(\{#?\d\})/).map((part) => {
      if (!/^\{#?\d\}$/.test(part)) return escaped(part);
      order.push(part.replace('#', ''));
      // \u0001 marks a link or bold word; see whole() in jsx-runtime.ts.
      return part.includes('#') ? '(\\d[\\d.,]*|\\u0001\\d+\\u0001)' : '(.+?)';
    }).join('');
    patterns.push({ test: new RegExp(`^${source}$`), order, out: other });
  });
  cache = new Map();
}

/** Each part of a comma list that has a Marathi word; names stay as they are. */
const loose = (text: string): string =>
  find(text) ?? text.split(', ').map((part) => find(part) ?? part).join(', ');

/** The Marathi for one whole phrase, or null when there is none. */
export function find(text: string): string | null {
  const key = tidy(text);
  if (!key) return null;
  const exact = words.get(key);
  if (exact !== undefined) return exact;
  const known = cache.get(key);
  if (known !== undefined) return known;

  let answer: string | null = null;
  for (const { test, order, out } of patterns) {
    const hit = key.match(test);
    if (hit) {
      answer = order.reduce((line, slot, i) => line.split(slot).join(loose(hit[i + 1])), out);
      break;
    }
  }
  // A list joined with commas is translated when every part of it is known.
  if (answer === null && key.includes(', ')) {
    const parts = key.split(', ').map((part) => find(part));
    if (parts.every((part) => part !== null)) answer = parts.join(', ');
  }
  if (cache.size > 3000) cache.clear();
  cache.set(key, answer);
  return answer;
}

/** Translates a phrase for text that does not pass through JSX. */
export function tr(text: string): string {
  if (lang === 'en') return text;
  const found = find(text);
  if (found === null) return text;
  return `${/^\s/.test(text) ? ' ' : ''}${found}${/\s$/.test(text) ? ' ' : ''}`;
}

/** A WhatsApp message line by line, where a line may be "Label: what was chosen". */
export const trMessage = (message: string) => (lang === 'en' ? message : message.split('\n').map((line) => {
  const pair = line.match(/^([^:]{2,40}):(?:\s(.*))?$/);
  return pair ? `${tr(pair[1])}:${pair[2] ? ` ${loose(pair[2])}` : ''}` : tr(line);
}).join('\n'));

export const getLang = () => lang;
export const isMarathi = () => lang === 'mr';
/** For dates. Digits stay 1, 2, 3, as on the rest of the page. */
export const dateLocale = () => (lang === 'mr' ? 'mr-IN-u-nu-latn' : 'en-IN');

/** Their saved choice, a ?lang=mr link, or a phone set to Marathi. */
export function firstLang(): Lang {
  try {
    const asked = new URLSearchParams(window.location.search).get('lang');
    if (asked === 'mr' || asked === 'en') return asked;
    const saved = localStorage.getItem(KEY);
    if (saved === 'mr' || saved === 'en') return saved;
  } catch {
    // Blocked storage: the phone's own language still decides.
  }
  return (navigator.languages ?? [navigator.language]).some((tag) => /^mr\b/i.test(tag)) ? 'mr' : 'en';
}

/** Switches language. The Marathi text is downloaded only when first needed. */
export async function setLang(next: Lang, remember = true) {
  if (next === 'mr' && words.size === 0) {
    const { default: entries } = await import('./mr');
    addWords(entries);
  }
  lang = next;
  if (typeof document !== 'undefined') document.documentElement.lang = next;
  if (remember) {
    try { localStorage.setItem(KEY, next); } catch { /* It still works for this visit. */ }
  }
  listeners.forEach((run) => run());
}

const subscribe = (run: () => void) => { listeners.add(run); return () => { listeners.delete(run); }; };
export const useLang = () => useSyncExternalStore(subscribe, getLang, getLang);
