// Draws every page in Marathi and lists any English sentence left on it, then
// checks that each of MIRA's answers has a Marathi version with the same links.
//
// Run with: node scripts/verify-marathi.mjs

import { readFileSync } from 'node:fs';
import { loadSite } from './page-render.mjs';

// Names, addresses, codes and samples that are meant to stay as they are.
const KEEP = [
  'Web Services', 'Yojit Enterprises', 'RB Ads', 'Shri Dhanwantari Chashmawala', 'Om Kale Photography', 'QuantDesk', 'English', 'MIRA',
  'WhatsApp', 'Google', 'Google Maps', 'https://…',
  'Anand Traders', 'Sunrise Foods', 'Metro Clinic', 'Blue Hill Resort', // sample customers
  'Your City, State', '+91XXXXXXXXXX', // local placeholders; the real details come from the host's settings
];
const site = await loadSite();
const left = new Map();
const plain = (text) => text.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

for (const address of site.addresses) {
  const { html, meta } = await site.render(address, 'mr');
  const body = html.replace(/<pre>[\s\S]*?<\/pre>/g, '').replace(/<!--.*?-->/g, '');
  const texts = [...body.matchAll(/>([^<]+)</g), ...body.matchAll(/(?:aria-label|placeholder|title|alt)="([^"]+)"/g)].map((hit) => plain(hit[1]));
  [...texts, meta.title, meta.description].forEach((text) => {
    const words = KEEP.reduce((line, name) => line.split(name).join(''), text);
    if (/[\u0900-\u097F]/.test(text) || !/[a-z]{3}/i.test(words) || /^\S+\.\S+$|@/.test(text)) return;
    left.set(text, [...(left.get(text) ?? []), address]);
  });
}

const faqs = JSON.parse(readFileSync('src/data/faq.json', 'utf8'));
const { answers, categories } = site.marathiAnswers;
const links = (text) => (text.match(/https?:\/\/[^\s,;)]+/g) ?? []).map((link) => link.replace(/[.,]$/, '')).sort().join(' ');
const wrong = faqs.flatMap((item) => {
  const own = answers[item.id];
  if (!own) return [`${item.id}: no Marathi answer`];
  if (links(own[1]) !== links(item.answer)) return [`${item.id}: links differ`];
  return [];
});
const shelves = new Set(faqs.map((item) => item.category).filter((name) => !categories[name] && !site.marathi[name] && !/^[A-Z][A-Za-z]*$/.test(name)));
shelves.forEach((name) => wrong.push(`category "${name}": no Marathi name`));

left.forEach((where, text) => console.log(`  English on ${[...new Set(where)].join(' ')}: ${text}`));
wrong.forEach((line) => console.log(`  ${line}`));
console.log(left.size + wrong.length ? `\n  ${left.size + wrong.length} to translate` : '\n  ALL IN MARATHI');
site.clean();
process.exit(left.size + wrong.length ? 1 : 0);
