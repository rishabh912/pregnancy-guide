// Turns text into comparable words. Pure functions: no AI and no network.
// Search and safety rules. Pure functions, no AI and no network.
export const STOP = new Set(
  'a an the is are am i my me it to of in on for and or do does did can could should would will be been have has had how what when why which with at this that if you your am im s t about get getting got much many during while week weeks able possible soon early late long just really going go will whens ill ive im pregnancy pregnant there any normal safe ok okay best buy feel feeling need want like'.split(
    ' ',
  ),
);

export const SYN = {
  mum: 'mom',
  tummy: 'belly',
  stomach: 'belly',
  abdominal: 'belly',
  baby: 'baby',
  labour: 'labor',
  paracetamol: 'acetaminophen',
  puke: 'vomit',
  puking: 'vomit',
  nauseous: 'nausea',
  poo: 'poop',
  bleeding: 'bleed',
  alcoholic: 'alcohol',
  beer: 'alcohol',
  wine: 'alcohol',
  espresso: 'coffee',
  jab: 'vaccine',
  shots: 'vaccine',
  shot: 'vaccine',
  ultrasounds: 'ultrasound',
  tired: 'tiredness',
  exhausted: 'tiredness',
  exhaustion: 'tiredness',
  fatigue: 'tiredness',
  workout: 'exercise',
  gym: 'exercise',
  jogging: 'exercise',
  uterus: 'womb',
  sonogram: 'ultrasound',
  scan: 'ultrasound',
  scans: 'ultrasound',
  gender: 'sex',
  boy: 'sex',
  girl: 'sex',
  cesarean: 'csection',
  caesarean: 'csection',
  flight: 'fly',
  flying: 'fly',
  plane: 'fly',
  airplane: 'fly',
  pile: 'hemorrhoid',
  piles: 'hemorrhoid',
  urine: 'pee',
  urinate: 'pee',
  urinating: 'pee',
  wee: 'pee',
  deliver: 'birth',
  delivery: 'birth',
  delivering: 'birth',
  childbirth: 'birth',
  born: 'birth',
  hearing: 'hear',
  heard: 'hear',
  crib: 'crib',
  cot: 'crib',
  nappy: 'diaper',
  nappies: 'diaper',
  nauseated: 'nausea',
  sickness: 'nausea',
  swollen: 'swell',
  swelling: 'swell',
  physician: 'doctor',
  obgyn: 'doctor',
  anaemia: 'anemia',
  hospitalbag: 'bag',
  husband: 'partner',
  dad: 'partner',
  father: 'partner',
  wife: 'partner',
  antenatal: 'prenatal',
  postnatal: 'postpartum',
  kicking: 'kick',
  hurt: 'pain',
  painful: 'pain',
  sore: 'pain',
  soreness: 'pain',
  nursing: 'breastfeed',
  breastfeeding: 'breastfeed',
};

export function norm(s) {
  return (s || '')
    .toLowerCase()
    .replace(/heart burn/g, 'heartburn')
    .replace(/\bhe?a?rt[ -]?(beat|beet)\b/g, 'heartbeat')
    .replace(/\bc[ -]?sections?\b/g, 'csection')
    .replace(/\bwork(ing)? out\b/g, 'exercise')
    .replace(/\be[ -]?cig(s|arettes?)?\b/g, 'vape')
    .replace(/\bob[ /-]?gyn\b/g, 'obgyn')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function stem(w) {
  w = SYN[w] || w;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 4 && /(ches|shes|xes)$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return SYN[w] || w;
}

export function toks(s) {
  return norm(s)
    .split(' ')
    .filter((w) => w && !STOP.has(w))
    .map(stem);
}

export function near(a, b) {
  // one typing slip in a longer word
  if (a === b) return true;
  if (a.length < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0,
    j = 0,
    e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++e > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else if (a[i] === b[j + 1] && a[i + 1] === b[j]) {
      i += 2;
      j += 2;
    } else {
      i++;
      j++;
    }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}

export function weekAsked(query) {
  const m = norm(query).match(/\b(?:weeks? (\d{1,2})|(\d{1,2}) ?(?:weeks?|wks?|w))\b/),
    n = m ? +(m[1] || m[2]) : 0;
  return n >= 1 && n <= 42 && !/postpartum|after (birth|delivery)|(weeks?|wks?) old/.test(norm(query)) ? n : 0;
}

export const plain = (html) =>
  html
    .replace(/<sup.*?<\/sup>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
