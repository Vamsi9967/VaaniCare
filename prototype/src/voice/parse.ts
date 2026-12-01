// Small, predictable intent matching for a scripted onboarding.
// Each intent lists words people actually say, in all four languages and common romanised forms.

export const INTENTS = {
  yes: ['yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'correct', 'right', 'that is me', "it's me", "that's me", 'this is me',
    'fine', 'alright', 'go on', 'continue',
    'అవును', 'ఔను', 'సరే', 'సరేనండి', 'అవునండి', 'కొనసాగ', 'యస్', 'ఎస్', 'ఓకే', 'ఓకె', 'avunu', 'sare', 'avunandi',
    'हाँ', 'हां', 'हा', 'जी', 'ठीक', 'सही', 'यस', 'ओके', 'बिल्कुल', 'haan', 'han', 'ji', 'theek',
    'ஆம்', 'ஆமாம்', 'ஆமா', 'சரி', 'யெஸ்', 'ஓகே', 'தொடர', 'aam', 'aamaam', 'sari'],
  no: ['no', 'nope', 'not me', 'wrong', 'change', 'other', 'ledu', 'vaddu', 'kaadu',
    'మార్చు', 'కాదు', 'వద్దు', 'లేదు', 'నో',
    'बदलो', 'नहीं', 'नही', 'ना', 'गलत', 'ग़लत', 'नो', 'nahi',
    'மாற்று', 'இல்லை', 'வேண்டாம்', 'தவறு', 'நோ', 'illai'],
  next: ['continue', 'next', 'go ahead', 'proceed', 'done', 'agree',
    'కొనసాగ', 'ముందుకు', 'అంగీకరి', 'తర్వాతది', 'తర్వాతి', 'నెక్స్ట్', 'కంటిన్యూ',
    'आगे', 'जारी', 'अगला', 'अगले', 'सहमत', 'नेक्स्ट', 'कंटिन्यू',
    'தொடர', 'அடுத்த', 'ஒப்புக்', 'நெக்ஸ்ட்'],
  start: ['start', 'begin', "let's go", 'ప్రారంభ', 'మొదలు', 'స్టార్ట్', 'शुरू', 'स्टार्ट', 'தொடங்க', 'ஆரம்பி', 'ஸ்டார்ட்'],
  // "తర్వాత" / "பிறகு" also mean "next", so VS1 always confirms before switching to touch only.
  later: ['later', 'not now', 'skip', 'touch only', 'తర్వాత', 'వదిలేయ', 'ఇప్పుడు వద్దు', 'ఇప్పుడు కాదు', 'टच', 'बाद में', 'अभी नहीं', 'छोड़',
    'பிறகு', 'அப்புறம்', 'இப்போது வேண்டாம்', 'தவிர்'],
  allow: ['allow', 'permit', 'అనుమతించు', 'అనుమతించండి', 'అనుమతిస్తా', 'అనుమతి ఇ', 'అలౌ', 'अनुमति', 'अलाउ', 'इजाज़त', 'इजाजत', 'அனுமதி', 'அலவ்'],
  deny: ["don't", 'do not', 'deny', 'block', 'అనుమతించవద్దు', 'అనుమతించను', 'వద్దు', 'अनुमति न', 'अनुमति नहीं', 'न दें', 'मत', 'அனுமதிக்க வேண்டாம்', 'அனுமதிக்காதே', 'வேண்டாம்'],
  hear: ['i can hear', 'can hear you', 'hear you', 'clear', 'loud and clear',
    'వినిపిస్తోంది', 'వినిపిస్తుంది', 'వినబడుతోంది', 'వినిపిస్తున్నది', 'బాగా విన',
    'सुनाई दे', 'सुन रहा', 'सुन रही', 'साफ़', 'साफ',
    'கேட்கிறது', 'கேக்குது', 'கேட்குது', 'தெளிவா'],
  repeat: ['repeat', 'again', 'say that again', 'pardon', 'మళ్ళీ', 'మళ్లీ', 'మరోసారి', 'रिपीट', 'फिर से', 'दोबारा', 'दुबारा', 'மீண்டும்', 'திரும்ப'],
  back: ['go back', 'back', 'previous', 'వెనుకకు', 'వెనక్కి', 'वापस', 'पीछे', 'பின்னால்', 'பின்செல்'],
  hello: ['hello', 'hi', 'hey', 'namaste', 'namaskaram', 'vanakkam', 'నమస్కారం', 'నమస్తే', 'హలో', 'नमस्ते', 'नमस्कार', 'हेलो', 'हैलो', 'வணக்கம்', 'ஹலோ'],
  first: ['first', 'new', 'never', 'మొదటి', 'కొత్త', 'మొదటిసారి', 'पहली', 'पहला', 'नया', 'नई', 'முதல்', 'புதிய', 'புது'],
  quiet: ['quiet', 'louder', 'low', "can't hear", 'cannot hear', 'volume', 'తక్కువ', 'వినిపించలేదు', 'వినిపించడం లేదు', 'గట్టిగా', 'धीमी', 'धीमा', 'तेज़', 'सुनाई नहीं', 'குறைவு', 'சத்தமாக', 'கேட்கவில்லை', 'கேக்கல'],
  scan: ['scan', 'barcode', 'స్కాన్', 'स्कैन', 'ஸ்கேன்'],
  // Prescription reader
  prescription: ['prescription', 'prescriptions', 'medicine', 'medicines', 'medication', 'tablet', 'tablets', 'slip', 'chit', 'read my',
    'మందు', 'మందుల', 'మందులు', 'చీటీ', 'చిటీ', 'ప్రిస్క్రిప్షన్', 'మాత్ర', 'mandu', 'chiti',
    'दवा', 'दवाई', 'दवाइयाँ', 'दवाएँ', 'पर्ची', 'परची', 'प्रिस्क्रिप्शन', 'गोली', 'davai', 'parchi',
    'மருந்து', 'மருந்துச்', 'மாத்திரை', 'சீட்டு', 'சீட்டை', 'பிரிஸ்கிரிப்ஷன்', 'marundhu'],
  photo: ['take the photo', 'take photo', 'take a photo', 'photo', 'picture', 'capture', 'click', 'shoot', 'snap',
    'ఫోటో', 'ఫొటో', 'తియ్యి', 'తీయి', 'photo teeyi',
    'फ़ोटो', 'फोटो', 'तस्वीर', 'खींच', 'लो',
    'புகைப்படம்', 'படம்', 'எடு'],
  nav: ['department', 'directions', 'guide me', 'navigate', 'where is', 'take me to', 'route', 'way',
    'డిపార్ట్‌మెంట్', 'దారి', 'ఎక్కడ', 'తీసుకెళ్ళు',
    'विभाग', 'रास्ता', 'कहाँ', 'ले चलो',
    'துறை', 'வழி', 'எங்கே', 'அழைத்துச்'],
  record: ['record', 'recording', 'consultation', 'remember what', 'రికార్డ్', 'రికార్డు', 'रिकॉर्ड', 'रेकॉर्ड', 'பதிவு', 'ரெக்கார்ட்'],
  other: ['other', 'others', 'ఇతర', 'ఇతరం', 'अन्य', 'மற்றவை', 'மற்ற'],
  female: ['female', 'woman', 'lady', 'స్త్రీ', 'ఆడ', 'महिला', 'औरत', 'பெண்'],
  male: ['male', 'man', 'gents', 'పురుష', 'మగ', 'पुरुष', 'आदमी', 'ஆண்'],
  sample: ['sample', 'example', 'నమూనా', 'सैंपल', 'नमूना', 'மாதிரி'],
  // ---- The rest of the app: navigation, visit, booking, payments, help ----
  token: ['token', 'my number', 'queue', 'my turn', 'how long', 'waiting',
    'టోకెన్', 'నా నంబరు', 'క్యూ', 'నా వంతు', 'ఎంత సేపు',
    'टोकन', 'मेरा नंबर', 'क़तार', 'कतार', 'मेरी बारी', 'कितनी देर',
    'டோக்கன்', 'என் எண்', 'வரிசை', 'என் முறை', 'எவ்வளவு நேரம்'],
  visit: ['my visit', 'visit', 'journey', 'next step', 'what next', 'where do i go next',
    'నా విజిట్', 'విజిట్', 'తర్వాత ఏమిటి', 'తర్వాతి అడుగు',
    'मेरी विज़िट', 'विज़िट', 'आगे क्या', 'अगला क़दम', 'अगला कदम',
    'என் வருகை', 'வருகை', 'அடுத்து என்ன', 'அடுத்த படி'],
  book: ['book', 'booking', 'appointment', 'appointments', 'reserve',
    'బుక్', 'అపాయింట్‌మెంట్', 'అపాయింట్మెంట్',
    'बुक', 'अपॉइंटमेंट', 'अपाइंटमेंट', 'समय लेना',
    'பதிவு செய்', 'சந்திப்பு', 'அப்பாயின்ட்மென்ட்'],
  cancel: ['cancel', 'cancel it', 'రద్దు', 'క్యాన్సిల్', 'रद्द', 'कैंसिल', 'ரத்து', 'கேன்சல்'],
  reschedule: ['reschedule', 'change the time', 'change time', 'change the day', 'another time', 'postpone',
    'సమయం మార్చు', 'రోజు మార్చు', 'వేరే సమయం',
    'समय बदल', 'दिन बदल', 'दूसरा समय',
    'நேரத்தை மாற்று', 'நாளை மாற்று', 'வேறு நேரம்'],
  pay: ['bill', 'bills', 'pay', 'payment', 'how much do i owe', 'upi', 'money', 'rupees',
    'బిల్లు', 'బిల్లులు', 'చెల్లించు', 'కట్టు', 'డబ్బు', 'రూపాయలు', 'యూపీఐ',
    'बिल', 'भुगतान', 'भरना', 'पैसे', 'रुपये', 'यूपीआई',
    'கட்டணம்', 'பில்', 'செலுத்து', 'பணம்', 'ரூபாய்', 'யுபிஐ'],
  help: ['help', 'staff', 'assistance', 'someone', 'volunteer', 'help desk',
    'సహాయం', 'సహాయ', 'సిబ్బంది', 'ఎవరైనా', 'హెల్ప్',
    'मदद', 'सहायता', 'स्टाफ़', 'स्टाफ', 'कोई', 'हेल्प',
    'உதவி', 'பணியாளர்', 'யாராவது', 'ஹெல்ப்'],
  sos: ['emergency', 'sos', 'urgent', 'ambulance', 'danger', 'i am falling', 'chest pain',
    'అత్యవసరం', 'అత్యవసర', 'ఎమర్జెన్సీ', 'అంబులెన్స్',
    'आपात', 'आपातकाल', 'इमरजेंसी', 'एम्बुलेंस', 'ख़तरा',
    'அவசரம்', 'அவசர', 'எமர்ஜென்சி', 'ஆம்புலன்ஸ்'],
  settings: ['settings', 'setting', 'change the language', 'speak slower', 'speak faster',
    'సెట్టింగ్స్', 'సెట్టింగ్', 'భాష మార్చు', 'నెమ్మదిగా మాట్లాడు', 'వేగంగా మాట్లాడు',
    'सेटिंग', 'सेटिंग्स', 'भाषा बदल', 'धीरे बोल', 'तेज़ बोल',
    'அமைப்பு', 'அமைப்புகள்', 'மொழியை மாற்று', 'மெதுவாகப் பேசு', 'வேகமாகப் பேசு'],
  notifications: ['notification', 'notifications', 'alerts', 'messages', 'what is new', 'updates',
    'నోటిఫికేషన్', 'నోటిఫికేషన్లు', 'సందేశాలు', 'కొత్తవి',
    'सूचना', 'सूचनाएँ', 'नोटिफिकेशन', 'संदेश', 'नया क्या',
    'அறிவிப்பு', 'அறிவிப்புகள்', 'செய்திகள்', 'புதிதாக என்ன'],
  whereAmI: ['where am i', 'where i am', 'my location', 'which floor',
    'నేను ఎక్కడ', 'నేనెక్కడ', 'ఏ అంతస్తు',
    'मैं कहाँ', 'कौन सी मंज़िल', 'कौनसी मंजिल',
    'நான் எங்கே', 'எந்த தளம்'],
  around: ['around me', 'what is around', "what's around", 'near me', 'beside me',
    'నా చుట్టూ', 'చుట్టుపక్కల', 'పక్కన ఏముంది',
    'आसपास', 'आस पास', 'मेरे पास क्या',
    'என்னைச் சுற்றி', 'அருகில் என்ன'],
  lost: ['lost', 'i am lost', 'confused', 'wrong way', 'not finding',
    'దారి తప్ప', 'తప్పిపోయా', 'కనిపించడం లేదు',
    'भटक', 'खो गया', 'रास्ता नहीं', 'ग़लत रास्ता',
    'வழி தவறி', 'தொலைந்து', 'கிடைக்கவில்லை'],
  stop: ['stop', 'stop it', 'enough', 'quit', 'end',
    'ఆపు', 'ఆపండి', 'చాలు', 'ఆపేయ్',
    'रोक', 'रोको', 'बस', 'बंद कर',
    'நிறுத்து', 'போதும்'],
  arrived: ['arrived', 'reached', 'i am there', 'i am here',
    'చేరుకున్నా', 'వచ్చేశా', 'ఇక్కడ ఉన్నా',
    'पहुँच गया', 'पहुंच गया', 'आ गया',
    'வந்துவிட்டேன்', 'சேர்ந்துவிட்டேன்'],
  play: ['play', 'listen', 'hear it', 'ప్లే', 'విను', 'చలాయించు', 'चलाओ', 'सुनाओ', 'प्ले', 'இயக்கு', 'கேட்க', 'பிளே'],
  del: ['delete', 'remove', 'erase', 'తొలగించు', 'తీసేయ్', 'డిలీట్', 'मिटा', 'हटा', 'डिलीट', 'நீக்கு', 'அழி', 'டிலீட்'],
  tomorrow: ['tomorrow', 'రేపు', 'कल', 'நாளை'],
  second: ['second', 'two', 'number two', 'రెండవ', 'రెండో', 'రెండు', 'दूसरा', 'दूसरी', 'दो', 'இரண்டாவது', 'ரெண்டாவது', 'இரண்டு'],
  third: ['third', 'three', 'number three', 'మూడవ', 'మూడో', 'మూడు', 'तीसरा', 'तीसरी', 'तीन', 'மூன்றாவது', 'மூன்று'],
  fourth: ['fourth', 'four', 'number four', 'నాలుగవ', 'నాలుగో', 'నాలుగు', 'चौथा', 'चौथी', 'चार', 'நான்காவது', 'நான்கு'],
  lang_en: ['english', 'inglish', 'ఇంగ్లీష్', 'ఇంగ్లిష్', 'ఆంగ్లం', 'अंग्रेज़ी', 'अंग्रेजी', 'इंग्लिश', 'ஆங்கிலம்', 'இங்கிலீஷ்'],
  lang_te: ['telugu', 'తెలుగు', 'तेलुगु', 'தெலுங்கு'],
  lang_hi: ['hindi', 'हिंदी', 'हिन्दी', 'హిందీ', 'இந்தி', 'ஹிந்தி'],
  lang_ta: ['tamil', 'தமிழ்', 'तमिल', 'తమిళం', 'తమిళ'],
  lang_kn: ['kannada', 'ಕನ್ನಡ', 'कन्नड़', 'कन्नड', 'కన్నడ', 'கன்னடம்'],
} as const;

export type Intent = keyof typeof INTENTS;

export function normalize(s: string) {
  return s.toLowerCase().replace(/[“”"'.,!?।]/g, (c) => (c === "'" ? "'" : ' ')).replace(/\s+/g, ' ').trim();
}

const isAscii = (s: string) => /^[\x00-\x7f]+$/.test(s);

/**
 * True when the text contains any phrase for the intent.
 * Latin phrases match whole words. Indian-script phrases must start a word (so suffixes like
 * అనుమతించండి or தொடரவும் still match), and very short ones (ना, मत, जी, ఆడ) must be the whole word,
 * otherwise "करना" would count as "no" and "सहमत" as "don't".
 */
export function has(text: string, intent: Intent): boolean {
  const t = ` ${normalize(text)} `;
  return INTENTS[intent].some((p) => {
    const q = p.toLowerCase();
    if (isAscii(q)) return new RegExp(`(^|[^a-z])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(t);
    const whole = [...q].length <= 3;
    for (let i = t.indexOf(q); i !== -1; i = t.indexOf(q, i + 1)) {
      if (t[i - 1] !== ' ') continue;
      if (whole && t[i + q.length] !== ' ') continue;
      return true;
    }
    return false;
  });
}

/** True when the user said (most of) a button's label, e.g. "అనుమతించండి" for "మైక్రోఫోన్‌ను అనుమతించండి". */
export function saysLabel(text: string, label: string): boolean {
  const t = ` ${normalize(text)} `;
  const l = normalize(label);
  if (!l) return false;
  if (t.includes(` ${l} `) || t.includes(` ${l}`)) return true;
  const words = l.split(' ').filter((w) => [...w].length >= 3);
  if (!words.length) return false;
  const hit = words.filter((w) => t.includes(` ${w}`)).length;
  return hit / words.length >= 0.5;
}

const NATIVE_DIGITS: Record<string, string> = {};
['०१२३४५६७८९', '౦౧౨౩౪౫౬౭౮౯', '௦௧௨௩௪௫௬௭௮௯', '೦೧೨೩೪೫೬೭೮೯'].forEach((set) =>
  [...set].forEach((ch, i) => (NATIVE_DIGITS[ch] = String(i))),
);

const NUMBER_WORDS: Record<string, string> = {
  zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  సున్నా: '0', ఒకటి: '1', రెండు: '2', మూడు: '3', నాలుగు: '4', ఐదు: '5', అయిదు: '5', ఆరు: '6', ఏడు: '7', ఎనిమిది: '8', తొమ్మిది: '9',
  शून्य: '0', ज़ीरो: '0', जीरो: '0', एक: '1', दो: '2', तीन: '3', चार: '4', पांच: '5', पाँच: '5', छह: '6', छः: '6', छे: '6', सात: '7', आठ: '8', नौ: '9',
  பூஜ்ஜியம்: '0', சைபர்: '0', ஒன்று: '1', ஒண்ணு: '1', இரண்டு: '2', ரெண்டு: '2', மூன்று: '3', மூணு: '3', நான்கு: '4', நாலு: '4', ஐந்து: '5', அஞ்சு: '5', ஆறு: '6', ஏழு: '7', எட்டு: '8', ஒன்பது: '9',
};

/** Pull every digit out of what was said: "two zero two four", "2024", "రెండు సున్నా", "double seven". */
export function digitsFrom(text: string): string {
  let t = text.toLowerCase();
  t = [...t].map((c) => NATIVE_DIGITS[c] ?? c).join('');
  let out = '';
  let mult = 1;
  for (const tok of t.split(/[\s,.\-–]+/).filter(Boolean)) {
    if (tok === 'double') { mult = 2; continue; }
    if (tok === 'triple') { mult = 3; continue; }
    const w = NUMBER_WORDS[tok];
    if (w) { out += w.repeat(mult); mult = 1; continue; }
    const d = tok.match(/\d/g);
    if (d) { out += d.join(''); if (mult > 1 && d.length === 1) out += d[0].repeat(mult - 1); }
    mult = 1;
  }
  return out;
}

/** "2 0 2 4, 0 7 1 8" — digits read one by one, which every voice pronounces clearly. */
export function spellDigits(d: string, groups = 4): string {
  const chunks: string[] = [];
  for (let i = 0; i < d.length; i += groups) chunks.push(d.slice(i, i + groups).split('').join(' '));
  return chunks.join(', ');
}

export function nameFrom(text: string): string {
  let s = text.trim();
  s = s.replace(/^(my name is|my name's|name is|i am|i'm|this is|it is|it's)\s+/i, '');
  s = s.replace(/^(నా పేరు|मेरा नाम|என் பெயர்|என் பேரு)\s*/, '');
  s = s.replace(/\s*(है|हैं|అండి|ఉంది)\s*$/, '').replace(/[.।]+$/, '').trim();
  if (isAscii(s)) s = s.replace(/\b\w/g, (c) => c.toUpperCase());
  return s.split(/\s+/).slice(0, 4).join(' ');
}

/* ------------------------------------------------------------------ */
/* Dates: "10/27/1999", "27 October 1999", "October twenty seventh,   */
/* nineteen ninety nine", "27 అక్టోబర్ 1999", "27 अक्टूबर 1999".        */
/* ------------------------------------------------------------------ */

const MONTHS: string[][] = [
  ['january', 'jan', 'జనవరి', 'जनवरी', 'ஜனவரி'],
  ['february', 'feb', 'ఫిబ్రవరి', 'ఫిబ్రవరీ', 'फ़रवरी', 'फरवरी', 'பிப்ரவரி'],
  ['march', 'mar', 'మార్చి', 'मार्च', 'மார்ச்'],
  ['april', 'apr', 'ఏప్రిల్', 'अप्रैल', 'ஏப்ரல்'],
  ['may', 'మే', 'मई', 'மே'],
  ['june', 'jun', 'జూన్', 'जून', 'ஜூன்'],
  ['july', 'jul', 'జూలై', 'జులై', 'जुलाई', 'ஜூலை'],
  ['august', 'aug', 'ఆగస్టు', 'ఆగస్ట్', 'अगस्त', 'ஆகஸ்ட்', 'ஆகஸ்டு'],
  ['september', 'sep', 'sept', 'సెప్టెంబర్', 'సెప్టెంబరు', 'सितंबर', 'सितम्बर', 'செப்டம்பர்'],
  ['october', 'oct', 'అక్టోబర్', 'అక్టోబరు', 'अक्टूबर', 'அக்டோபர்'],
  ['november', 'nov', 'నవంబర్', 'నవంబరు', 'नवंबर', 'नवम्बर', 'நவம்பர்'],
  ['december', 'dec', 'డిసెంబర్', 'డిసెంబరు', 'दिसंबर', 'दिसम्बर', 'டிசம்பர்'],
];

const UNITS: Record<string, number> = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9 };
const TEENS: Record<string, number> = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19 };
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, twentieth: 20, thirtieth: 30 };

/** Numbers in the order they were said. English number words are combined: "twenty seven" → 27, "two thousand five" → 2005. */
function numbersIn(tokens: string[]): number[] {
  const out: number[] = [];
  let acc: number | null = null; // after "hundred" / "thousand", the next small number adds on
  const push = (n: number) => {
    if (acc !== null && n < 1000) {
      out.push(acc + n);
      acc = null;
    } else {
      if (acc !== null) out.push(acc);
      acc = null;
      out.push(n);
    }
  };
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    if (/^\d+$/.test(w)) push(parseInt(w, 10));
    else if (w in TENS) {
      const nx = tokens[i + 1];
      if (nx && nx in UNITS && UNITS[nx] > 0 && !/th$|tieth$/.test(w)) {
        push(TENS[w] + UNITS[nx]);
        i++;
      } else push(TENS[w]);
    } else if (w in TEENS) push(TEENS[w]);
    else if (w in UNITS) push(UNITS[w]);
    else if (w === 'hundred' && out.length) acc = out.pop()! * 100;
    else if (w === 'thousand' && out.length) acc = out.pop()! * 1000;
    else if (w === 'thousand') acc = 1000;
  }
  if (acc !== null) out.push(acc);
  return out;
}

export interface SpokenDate {
  y: number;
  m: number; // 1-12
  d: number;
  /** Day and month could be either way round (both 12 or less, no month name). */
  ambiguous: boolean;
}

/** Pull a date of birth out of what was said. Returns null if there is no complete, real, past date. */
export function dateFrom(text: string): SpokenDate | null {
  let t = [...text.toLowerCase()].map((c) => NATIVE_DIGITS[c] ?? c).join('');
  t = t.replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[\/\-.,:–]/g, ' ').replace(/\s+/g, ' ').trim();
  let tokens = t.split(' ').filter(Boolean);

  // Month name (word start; "మే", "मई", "மே" and the short English forms only as whole words).
  let m = 0;
  tokens = tokens.filter((tok) => {
    if (m) return true;
    for (let i = 0; i < 12; i++) {
      if (MONTHS[i].some((name) => (isAscii(name) || [...name].length <= 2 ? tok === name : tok.startsWith(name)))) {
        m = i + 1;
        return false;
      }
    }
    return true;
  });

  // Native number words for single digits ("రెండు" etc.); English number words are combined below.
  tokens = tokens.map((tok) => (isAscii(tok) ? tok : NUMBER_WORDS[tok] ?? tok));
  let nums = numbersIn(tokens);

  // Eight digits read one by one: 10271999 or 27101999.
  if (nums.length >= 8 && nums.every((n) => n < 10)) {
    const s = nums.join('');
    nums = [parseInt(s.slice(0, 2), 10), parseInt(s.slice(2, 4), 10), parseInt(s.slice(4, 8), 10)];
  } else if (nums.length === 1 && String(nums[0]).length === 8) {
    const s = String(nums[0]);
    nums = [parseInt(s.slice(0, 2), 10), parseInt(s.slice(2, 4), 10), parseInt(s.slice(4, 8), 10)];
  }

  // Year: a 4-digit number, or "nineteen ninety nine" (19 then 99).
  let y = 0;
  const yi = nums.findIndex((n) => n >= 1900 && n <= 2100);
  if (yi >= 0) {
    y = nums[yi];
    nums.splice(yi, 1);
  } else {
    for (let i = nums.length - 2; i >= 0; i--) {
      if ((nums[i] === 19 || nums[i] === 20) && nums[i + 1] < 100) {
        y = nums[i] * 100 + nums[i + 1];
        nums.splice(i, 2);
        break;
      }
    }
  }
  if (!y) return null;

  let d = 0;
  let ambiguous = false;
  if (m) {
    d = nums.find((n) => n >= 1 && n <= 31) ?? 0;
  } else {
    const [p, q] = nums;
    if (p == null || q == null) return null;
    if (p > 12 && q <= 12) [d, m] = [p, q];
    else if (q > 12 && p <= 12) [m, d] = [p, q]; // 10/27/1999
    else if (p <= 12 && q <= 12) {
      [d, m] = [p, q]; // India writes day first
      ambiguous = p !== q;
    } else return null;
  }
  const date = new Date(y, m - 1, d);
  if (!d || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  if (date > new Date() || y < 1900) return null;
  return { y, m, d, ambiguous };
}

export const isoDate = (x: SpokenDate) => `${x.y}-${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
