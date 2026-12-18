/* Reads one sentence about a business and pulls out what the sample website
   needs. Plain word matching: instant, private, and the same every time. */

import { gloss, hasMarathi } from '../../i18n/gloss';

export interface Reading { name?: string; kind?: string; place?: string; colour?: string; look?: string }

const KIND_WORDS: [string, RegExp][] = [
  ['Clinic', /\b(clinic|doctor|dentist|dental|hospital|physio\w*|eye care|optical|optician|pathology|medical|health ?care)\b/i],
  ['Restaurant', /\b(restaurant|cafe|café|hotel|dhaba|bakery|catering|caterers?|kitchen|food|sweets?)\b/i],
  ['Academy', /\b(school|class(es)?|coaching|academy|tuition|institute|college|training|teach(er|es)?)\b/i],
  ['Salon', /\b(salon|parlou?r|spa|beauty|make-?up|hair|gym|fitness|yoga)\b/i],
  ['Property', /\b(real estate|property|properties|builders?|developers?|construction|interiors?|architects?|flats?)\b/i],
  ['Studio', /\b(photo\w*|video\w*|studio|wedding\w*|events?|films?|design(er)?)\b/i],
  ['Manufacturer', /\b(manufactur\w*|factory|industr\w*|engineering|fabricat\w*|machin\w*|exporters?|plant|works|steel|metal|components|spare parts)\b/i],
  ['Technology', /\b(software|it company|technology|tech|app|computers?|electronics|digital|startup|saas)\b/i],
  ['Shop', /\b(shops?|stores?|showroom|boutique|retail\w*|dealers?|mart|jewell?ers?|garments?|sarees?|hardware|furniture|traders?|grocery)\b/i],
];
const COLOUR_WORDS: [string, RegExp][] = [
  ['Teal', /\b(teal|green)\b/i], ['Blue', /\bblue\b/i], ['Maroon', /\b(maroon|red|pink)\b/i],
  ['Orange', /\b(orange|yellow|saffron)\b/i], ['Black', /\b(black|dark|gr[ea]y)\b/i],
];
const LOOK_WORDS: [string, RegExp][] = [
  ['Classic', /\b(classic|elegant|traditional|simple|royal)\b/i],
  ['Catalogue', /\b(catalogue|catalog|products?|range|collection)\b/i],
  ['Bold', /\b(bold|modern|strong|big)\b/i],
];

const find = (text: string, list: [string, RegExp][]) => list.find(([, words]) => words.test(text))?.[0];
const titled = (text: string) => text.replace(/(^|\s)\p{Ll}/gu, (letter) => letter.toUpperCase());

/** Words that end a name or a place when people talk. */
const STOP = '(?=\\s+(?:in|at|near|from|and|is|are|we|which|that|it|with|for|who|where|based|located|selling|offering|making|providing)\\b|\\s*[,.;!]|\\s*$)';

/** Town names change their ending in Marathi: पुणे becomes पुण्यात. */
const TOWNS: [RegExp, string][] = [
  [/पुण(?:े|्या)/, 'पुणे'], [/नवी मुंबई/, 'नवी मुंबई'], [/मुंबई/, 'मुंबई'], [/नाशिक/, 'नाशिक'], [/नागपूर/, 'नागपूर'],
  [/श्रीरामपूर/, 'श्रीरामपूर'], [/अहिल्यानगर|अहमदनगर/, 'अहिल्यानगर'], [/कोल्हापूर/, 'कोल्हापूर'], [/सोलापूर/, 'सोलापूर'],
  [/छत्रपती संभाजीनगर|औरंगाबाद/, 'छत्रपती संभाजीनगर'], [/ठाण(?:े|्या)/, 'ठाणे'], [/सातार/, 'सातारा'], [/सांगली/, 'सांगली'], [/जळगाव/, 'जळगाव'],
  [/शिर्डी/, 'शिर्डी'], [/संगमनेर/, 'संगमनेर'], [/राहुरी/, 'राहुरी'], [/कोपरगाव/, 'कोपरगाव'],
];

/** "पुण्यात सनराइज डेंटल नावाचं क्लिनिक आहे" or "माझ्या दुकानाचं नाव साई मार्ट आहे". */
function describeMarathi(text: string): Reading {
  const place = TOWNS.find(([word]) => word.test(text))?.[1];
  const before = text.match(/(?:^|[,.]\s*)([^,.]{2,60}?)\s+नावा(?:चं|चे|चा|ची|ने)/)?.[1]
    ?.replace(/^(?:.*(?:मध्ये|इथे|येथे)|\S+(?:ात|ीत|ईत|रात|ला))\s+/, '').replace(/^(?:माझं|माझे|माझा|माझी|आमचं|आमचे|आमचा|आमची)\s+/, '');
  // "श्री गणेश ट्रेडर्स हे पुण्यात किराणा दुकान आहे": the words before हे are the name.
  const leading = text.match(/^(.{2,40}?)\s+(?:हे|ही|हा)\s/)?.[1];
  const spoken = leading && !/^(?:माझ|आमच|आम्ही|मी|आपल|तुमच)/.test(leading) ? leading : undefined;
  const name = before ?? text.match(/नाव\s+(.{2,40}?)(?:\s+(?:आहे|असं|असे)|[,.]|$)/)?.[1] ?? spoken;
  const rest = gloss(name ? text.replace(name, ' ') : text);
  return {
    name: name?.trim().slice(0, 28),
    kind: find(rest, KIND_WORDS) ?? (name ? find(gloss(name), KIND_WORDS) : undefined),
    place,
    colour: find(rest, COLOUR_WORDS),
    look: find(rest, LOOK_WORDS),
  };
}

export function describe(sentence: string): Reading {
  const text = sentence.replace(/\s+/g, ' ').trim();
  if (hasMarathi(text)) return describeMarathi(text);
  const named = text.match(new RegExp(`\\b(?:called|named|name is|known as)\\s+(.{2,40}?)${STOP}`, 'i'))?.[1];
  // "Sunrise Dental is a clinic in Pune": the capitals before the verb are the name.
  const leading = text.match(/^((?:(?:[A-Z][\p{L}\p{N}'.&-]*|&)\s+){1,4})(?:is|are|in|at|from|makes?|sells?|offers?)\b/u)?.[1]?.trim();
  const spoken = leading && !/^(We|I|My|Our|It|This|The|A|An|There|They)\b/.test(leading) ? leading : undefined;
  const name = named ?? spoken;

  // The name may hold a misleading word, as in "Blue Sky Interiors".
  const rest = name ? text.replace(name, ' ') : text;
  const place = rest.match(new RegExp(`\\b(?:in|at|near|from)\\s+(?!(?:the|a|an|our|my|all|every|blue|red|green|black|maroon|orange|teal|marathi|hindi|english)\\b)([\\p{L}]{3,}(?:\\s[A-Z][\\p{L}]+)?)${STOP}`, 'iu'))?.[1];

  return {
    name: name ? titled(name.replace(/^(?:the|a)\s+/i, '')).slice(0, 28) : undefined,
    kind: find(rest, KIND_WORDS) ?? (name ? find(name, KIND_WORDS) : undefined),
    place: place ? titled(place) : undefined,
    colour: find(rest, COLOUR_WORDS),
    look: find(rest, LOOK_WORDS),
  };
}
