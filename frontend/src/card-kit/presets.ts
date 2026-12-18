/* The Web Services brand for the photo card kit. The engine (card.js) is a
   copy of the shared photo-card-kit project and holds nothing of ours, so
   colours, fonts and wording all live here. */

export type Lang = 'en' | 'mr' | 'hi';

const copy = (en: string, mr: string, hi: string) => {
  const line = (greet: string, scan: string, fromLabel: string) => ({ greet, fromLabel, from: 'Manoj Rashinkar Venture', credit: 'Made with Web Services', scan });
  return { en: line(en, 'SCAN TO VISIT', 'From'), mr: line(mr, 'स्कॅन करा', 'शुभेच्छुक'), hi: line(hi, 'स्कैन करें', 'शुभेच्छुक') };
};

export const OCCASIONS = [
  { id: 'birthday', label: 'Birthday' },
  { id: 'anniversary', label: 'Anniversary' },
  { id: 'festival', label: 'Festival' },
  { id: 'opening', label: 'Grand opening' },
  { id: 'thanks', label: 'Thank you' },
];

const occasions = {
  birthday: copy('HAPPY BIRTHDAY', 'वाढदिवसाच्या हार्दिक शुभेच्छा', 'जन्मदिन की हार्दिक शुभकामनाएँ'),
  anniversary: copy('HAPPY ANNIVERSARY', 'लग्नाच्या वाढदिवसाच्या शुभेच्छा', 'सालगिरह की हार्दिक शुभकामनाएँ'),
  festival: copy('FESTIVE GREETINGS', 'सणाच्या हार्दिक शुभेच्छा', 'त्योहार की हार्दिक शुभकामनाएँ'),
  opening: copy('GRAND OPENING', 'भव्य शुभारंभ', 'भव्य शुभारंभ'),
  thanks: copy('THANK YOU', 'मनःपूर्वक धन्यवाद', 'हार्दिक धन्यवाद'),
};

/** Written out in full: a Marathi name changes its ending in a greeting. */
export const FESTIVALS: { id: string; label: string; greet: Record<Lang, string> }[] = [
  { id: 'diwali', label: 'Diwali', greet: { en: 'HAPPY DIWALI', mr: 'दिवाळीच्या हार्दिक शुभेच्छा', hi: 'दीपावली की हार्दिक शुभकामनाएँ' } },
  { id: 'ganesh', label: 'Ganesh Chaturthi', greet: { en: 'HAPPY GANESH CHATURTHI', mr: 'गणेश चतुर्थीच्या हार्दिक शुभेच्छा', hi: 'गणेश चतुर्थी की हार्दिक शुभकामनाएँ' } },
  { id: 'padwa', label: 'Gudi Padwa', greet: { en: 'HAPPY GUDI PADWA', mr: 'गुढीपाडव्याच्या हार्दिक शुभेच्छा', hi: 'गुड़ी पड़वा की हार्दिक शुभकामनाएँ' } },
  { id: 'dasara', label: 'Dasara', greet: { en: 'HAPPY DUSSEHRA', mr: 'दसऱ्याच्या हार्दिक शुभेच्छा', hi: 'दशहरे की हार्दिक शुभकामनाएँ' } },
  { id: 'holi', label: 'Holi', greet: { en: 'HAPPY HOLI', mr: 'होळीच्या हार्दिक शुभेच्छा', hi: 'होली की हार्दिक शुभकामनाएँ' } },
  { id: 'eid', label: 'Eid', greet: { en: 'EID MUBARAK', mr: 'ईद मुबारक', hi: 'ईद मुबारक' } },
  { id: 'christmas', label: 'Christmas', greet: { en: 'MERRY CHRISTMAS', mr: 'नाताळच्या हार्दिक शुभेच्छा', hi: 'क्रिसमस की हार्दिक शुभकामनाएँ' } },
  { id: 'newyear', label: 'New Year', greet: { en: 'HAPPY NEW YEAR', mr: 'नवीन वर्षाच्या हार्दिक शुभेच्छा', hi: 'नव वर्ष की हार्दिक शुभकामनाएँ' } },
];

/** The festival line: a typed name first, then the chosen one, then a general greeting. */
export function festivalGreeting(typed: string, chosen: string, lang: Lang): string {
  const name = typed.trim();
  if (!name) return FESTIVALS.find((item) => item.id === chosen)?.greet[lang] ?? occasions.festival[lang].greet;
  // Somebody who types the whole greeting gets exactly that.
  if (/happy|merry|mubarak|greeting|wish|शुभ|मुबारक/i.test(name)) return lang === 'en' ? name.toUpperCase() : name;
  if (lang === 'en') return `HAPPY ${name.toUpperCase()}`;
  return lang === 'mr' ? `${name} निमित्त हार्दिक शुभेच्छा` : `${name} की हार्दिक शुभकामनाएँ`;
}

const shade = (ink: string, inkSoft: string, accent: string, accentDeep: string, accentLight: string, accentDark: string, lightGround: string) =>
  ({ ink, inkSoft, accent, accentDeep, accentLight, accentDark, paper: '#FAFAF8', lightGround });

export const COLOURS = [
  { id: 'gold', label: 'Gold', dot: '#E0A028', colors: shade('#0D0E13', '#191B23', '#E0A028', '#C08828', '#FFE6A8', '#8A5F10', '#F6F0E2') },
  { id: 'rose', label: 'Rose', dot: '#E8788F', colors: shade('#1C0B12', '#2C121D', '#F08FA3', '#DD6F88', '#FFD9E0', '#B94863', '#FBEFF1') },
  { id: 'green', label: 'Green', dot: '#3FAE7E', colors: shade('#06170F', '#0D261A', '#5BC795', '#43AD80', '#CFF5E1', '#2F8A63', '#EDF6F0') },
  { id: 'blue', label: 'Blue', dot: '#5B9BE8', colors: shade('#081224', '#0F1E3A', '#74AEF2', '#5A95E0', '#D6E8FF', '#4480CF', '#EEF3FA') },
];

const mark = '<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#fff"/><rect x="2" y="2" width="24" height="24" rx="4.5" fill="#fff" stroke="#d41f38" stroke-width="2"/><path d="M14 2h7.5A4.5 4.5 0 0126 6.5v15a4.5 4.5 0 01-4.5 4.5H14z" fill="#d41f38"/></svg>';

/** Deeper accents for the light designs, where the usual ones are too pale to read. */
const ON_LIGHT = [['#8A5F10', '#6B4808'], ['#A33D58', '#7E2740'], ['#1F7450', '#145238'], ['#2B62AD', '#1B4480']];

export const brandFor = (colour: number, light = false) => ({
  id: 'web-services',
  name: 'Web Services',
  // Printed under the sender's name; the QR code opens the same address.
  site: 'webservices.manojrashinkar.com',
  url: 'https://webservices.manojrashinkar.com',
  social: '',
  logo: { src: `data:image/svg+xml,${encodeURIComponent(mark)}`, width: 84, height: 84, onDarkOnly: false },
  colors: light ? { ...COLOURS[colour].colors, accentDeep: ON_LIGHT[colour][0], accentDark: ON_LIGHT[colour][1] } : COLOURS[colour].colors,
  fonts: {
    href: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@900&family=Rozha+One&family=Archivo:wght@500;700&family=Noto+Sans+Devanagari:wght@500;700&display=swap',
    display: { en: '"Playfair Display"', mr: '"Rozha One"', hi: '"Rozha One"' },
    micro: { en: 'Archivo', mr: '"Noto Sans Devanagari"', hi: '"Noto Sans Devanagari"' },
    displayWeight: { en: 900, mr: 400, hi: 400 },
  },
  occasions,
});
