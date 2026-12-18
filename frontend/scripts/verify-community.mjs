// Draws each page the way the build does and checks what came out: the right
// headings, the links, and nothing missing from the shell.
//
// Run with: node scripts/verify-community.mjs

import { loadSite } from './page-render.mjs';

const site = await loadSite();

const CHECKS = [
  // The "awaiting permission" card is deliberately NOT here — it belongs on
  // the Work page, which explains it, and on the home grid it turned a row of
  // three into a row of four whose fourth was a disclaimer.
  { path: '/', name: 'Home', must: ['What is inside a good website', 'From rough idea to finished website', 'See your business as a website', 'Follow one customer', 'Websites we have built', 'Check it now', 'Make a photo card', 'Yojit Enterprises', 'RB Ads'] },
  { path: '/about', name: 'About', must: ['About Web Services', 'Why we do this', 'Ownership, not dependency', 'Navi Mumbai'] },
  { path: '/services', name: 'Services', must: ['What we build', 'Business websites', 'Social and messaging integration', 'Who it suits', 'Worth knowing'] },
  { path: '/work', name: 'Work', must: ['Our work', 'Yojit Enterprises', 'manojrashinkar.com/yojit-enterprises', 'Shri Dhanwantari Chashmawala', 'dhanwantarichashmawala-euep.vercel.app', 'Awaiting client permission'] },
  { path: '/plan', name: 'Plan', must: ['Plan your website', 'Business profile website', 'What it costs', 'What your quotation covers', 'What other companies charge', 'Questions, answered'] },
  { path: '/process', name: 'Process', must: ['How a project runs', 'Discovery', 'Launch and handover', 'What you provide', 'What you get', 'What do you already have?', 'What happens when someone opens it'] },
  { path: '/contact', name: 'Contact', must: ['Start a conversation', 'What to expect', 'Reach us directly'] },
];

// Present on every page — the shell must survive each route.
const SHELL = ['Web Services', 'Site pages', 'All rights reserved'];

let failures = 0;
console.log('');

for (const { path, name, must } of CHECKS) {
  let html = '';
  try {
    html = (await site.render(path)).html;
  } catch (error) {
    console.log(`  FAIL  ${name.padEnd(9)} threw: ${error.message}`);
    failures += 1;
    continue;
  }

  // Matched against the rendered text, not the markup. The hero headline is
  // split into a span per word so they can arrive in sequence, which leaves
  // the words separated by tags in the HTML while reading as one sentence on
  // the page and to a screen reader. Checking the markup would fail on a
  // presentational detail and say nothing about what the visitor sees.
  const text = html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  // Either is a pass: some needles are visible copy, others live in
  // attributes — an aria-label, or an href now that the browser frame shows
  // the project name instead of its address.
  const missing = [...must, ...SHELL]
    .filter((needle) => !text.includes(needle) && !html.includes(needle));
  const h1 = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '')
    .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() || '(none)';
  const navLinks = ((html.match(/<nav[^>]*class="n-nav[\s\S]*?<\/nav>/) || [''])[0].match(/<a /g) || []).length;

  if (missing.length === 0 && html.length > 4000) {
    console.log(`  ok    ${name.padEnd(9)} ${String(html.length).padStart(6)} chars  nav=${navLinks}  h1="${h1.slice(0, 46)}"`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${name.padEnd(9)} ${String(html.length).padStart(6)} chars  missing: ${missing.join(', ') || '(too short)'}`);
  }
}

const home = (await site.render('/')).html;
const strays = (home.match(/href="[^"]*(\/community|website-offer)[^"]*"/g) || []).length;
console.log('');
console.log(`  links to retired addresses: ${strays} ${strays === 0 ? '(ok)' : '(FAIL)'}`);
if (strays) failures += 1;

// The assistant is deliberately absent from first paint — it appears after 3s.
console.log(`  assistant absent from first paint: ${!home.includes('advisor-launcher') ? 'ok (by design)' : 'FAIL — it should be delayed'}`);
if (home.includes('advisor-launcher')) failures += 1;

site.clean();
console.log('');
console.log(failures === 0 ? '  ALL PASS' : `  ${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
