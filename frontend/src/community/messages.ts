import { attributionSummary } from '../utils/attribution';

/** Opening WhatsApp message for someone who came from a particular page. */
export function intro(page: string, extra: string[] = []): string {
  const lines = [
    'Hello, I found you through the Web Services site and would like to discuss a project.',
    '',
    ...(extra.length ? extra : ['Business:', 'What I need:']),
  ];
  const utm = attributionSummary();
  if (utm) lines.push('', utm);
  lines.push('', `(from the ${page} page)`);
  return lines.join('\n');
}
