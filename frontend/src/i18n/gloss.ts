/* Adds the English words behind a Marathi sentence, so the matching written
   for English (MIRA's answers, the site builder) understands both. The result
   is only ever used for matching, never shown. Word endings change in Marathi,
   so beginnings are matched: दुकान also finds दुकानात and दुकानाची. */

const WORDS: [RegExp, string][] = [
  // Kinds of business
  [/चष्म/, 'optical clinic'],
  [/क्लिनिक|दवाखान|रुग्णाल|हॉस्पिटल|डॉक्टर|डेंट/, 'clinic doctor'],
  [/रेस्टॉरंट|हॉटेल|कॅफे|खानावळ|ढाब|बेकरी|केटरिंग/, 'restaurant'],
  [/क्लासेस|क्लास|शाळ|कॉलेज|अकॅडमी|शिकवण/, 'coaching classes'],
  [/सलून|पार्लर|ब्युटी|जिम|योग वर्ग/, 'salon'],
  [/बिल्डर|बांधकाम|प्रॉपर्टी|रिअल इस्टेट|फ्लॅट|इंटेरिअर/, 'construction property'],
  [/फोटोग्राफ|फोटो स्टुडिओ|स्टुडिओ|व्हिडिओग्राफ/, 'photography studio'],
  [/कारखान|पार्ट्स|फॅक्टरी|उत्पादक|मशीन|मशिन|इंजिनिअरिंग|कंपनी बनव/, 'manufacturer factory'],
  [/सॉफ्टवेअर|आयटी|कॉम्प्युटर/, 'software'],
  [/मिठाई|स्वीट्स/, 'sweets shop'], [/दुकान|शोरूम|बुटीक|किराणा|ज्वेलर|कापड|साड्य|हार्डवेअर/, 'shop'],
  [/स्टार्टअप/, 'startup'],
  [/कन्सल्टंट|वकील|सल्लागार/, 'consultant'],
  // Colours and styles
  [/निळ/, 'blue'], [/हिरव/, 'green'], [/मरून|लाल|गुलाबी/, 'red'], [/केशरी|भगव|पिवळ/, 'orange'], [/काळ(?:ा|ी|े|्या)(?:\s|,|$)/, 'black'],
  [/साध|पारंपरिक|क्लासिक/, 'simple classic'], [/कॅटलॉग/, 'catalogue'], [/बोल्ड|आधुनिक|मॉडर्न/, 'bold modern'],
  // What people ask about
  [/मोफत|फुकट|फ्री/, 'free'], [/सवलत|डिस्काउंट/, 'discount'],
  [/रेट लिस्ट|दर पत्रक/, 'fixed price list'],
  [/किंमत|किमत|खर्च|पैसे|किती रुपय|कोटेशन|बजेट|रेट|दर किती/, 'cost price quotation'],
  [/किती वेळ|किती दिवस|कधी होईल|कधी मिळेल|आठवड/, 'how long timeline weeks'],
  [/डोमेन/, 'domain'], [/होस्टिंग/, 'hosting'], [/सर्व्हर/, 'dedicated server'], [/डेटाबेस/, 'database'],
  [/मालकी|मालक|कोणाच्या नावावर/, 'who owns ownership'], [/पासवर्ड/, 'password registrar'],
  [/मेंटेनन्स|देखभाल/, 'maintenance compulsory'], [/ईमेल|इमेल/, 'email own domain'],
  [/गुगलवर पहिल|Google वर पहिल|रँक/, 'rank first google'], [/मॅप|नकाश/, 'maps location'],
  [/व्हॉट्सॲप|व्हॉट्सअॅप|वॉट्सॲप|व्हाट्सअप/, 'whatsapp'], [/इन्स्टा|फेसबुक/, 'facebook instagram'],
  [/मोबाईल|मोबाइल|फोनवर/, 'mobile phone'], [/लॉगिन/, 'login'], [/पेमेंट/, 'payments'],
  [/ॲडमिन|अॅडमिन/, 'admin panel'], [/पहिली पायरी|सुरुवात कश|कशी सुरुवात|कुठून सुरू/, 'first step start'],
  [/नाव काय/, 'what is your name mira'], [/चंद्रकांत/, 'chandrakant kale'],
  [/तुमच(?:ं|े|ी) काम(?:ं)? (?:दाखव|पाह|बघ)|पोर्टफोलिओ|नमुने/, 'portfolio examples'],
  // What a website should do
  [/प्रॉडक्ट|उत्पादन(?!क)|वस्तू|माल /, 'products'], [/ग्राहक|चौकशी/, 'customers enquiries'], [/माहिती द|ओळख/, 'present profile'],
  [/गॅलरी/, 'gallery'], [/मराठी|हिंदी|भाषा/, 'language marathi'],
  // The photo card
  [/वाढदिवस/, 'birthday'], [/शुभेच्छा/, 'greeting'], [/कार्ड बनव|कार्ड हव|फोटो कार्ड/, 'make photo card'],
];

const MARATHI = /[\u0900-\u097F]/;
export const hasMarathi = (text: string) => MARATHI.test(text);

/** The English words that a Marathi sentence stands for, or an empty string. */
export const englishWords = (text: string) =>
  (hasMarathi(text) ? [...new Set(WORDS.filter(([word]) => word.test(text)).flatMap(([, words]) => words.split(' ')))].join(' ') : '');

/** The sentence with those words added, ready for the English matching. */
export const gloss = (text: string) => {
  const extra = englishWords(text);
  return extra ? `${text} ${extra}` : text;
};
