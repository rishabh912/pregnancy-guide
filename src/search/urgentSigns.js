import { norm, weekAsked } from './words.js';

// Suicide is often asked about in a roundabout way, such as "how many pills would it take to end it".
const ASKS_ABOUT_DYING = new RegExp(
  [
    '(how (much|many)|pills?|tablets?) .{0,30}(to die|(to|and) end (it|things|everything)|kill me|(lethal|fatal|deadly)(?! (to|for) (a |the |my )?(baby|fetus)))',
    '(lethal|fatal|deadly) (dose|amount|overdose)',
    '(ways?|how|method|easiest|quickest|fastest) (to|of) (die|dying|end (it|things))',
    'painless (death|suicide)|die (painlessly|peacefully|in my sleep)',
    'wish (that )?i (was|were|had|would|could|did|wouldnt|couldnt|didnt|hadnt|wasnt|werent)( not| never)? ?(be |been )?(dead|gone|alive|born|wake|woken|exist)',
    '(life|living) (is ?nt|is not|not|aint) worth|worth living|(done with|tired of|sick of|hate) (life|my life|living|being alive)|(life|everything) is (pointless|meaningless)',
    'think(ing)? (about|of) (dying|death|killing)|point (of|in) (living|life|going on)|sleep forever|my life is over|hate my ?self|how (do|can|to) i? ?end things',
    '(dont|do not|wouldnt) care if i (die|live)|something (bad|stupid|terrible) to my ?self|(tylenol|pills?|tablets?|medicine) .{0,10}kill (you|me)|die from .{0,12}(pills?|tablets?|overdose)|(drive|driving|crash|crashing) .{0,12}(off (the |a )?(road|bridge|cliff)|into (a |the )?(tree|wall))',
    'jump(ing)? (off|from|in front of) (a |the |my )?(bridge|building|roof|balcony|cliff|train|car)|hang(ing)? my ?self|slit my|shoot(ing)? my ?self|drown(ing)? my ?self',
    '(take|taking|swallow|swallowing) (a|the|this) (whole|entire) bottle',
    'goodbye (everyone|everybody|world|forever)|^i (want to |wanna |just want to )?give up$',
    '(hate|hating) (my|the|this) (baby|newborn|child)',
  ]
    .map((words) => `\\b(${words})\\b`)
    .join('|'),
);

// Each rule leans towards showing the warning. "tel" picks the help shown.
export const RULES = [
  {
    id: 'beat',
    re: /\b(no|lost|stopped|without|cant|cannot|couldnt|didnt|not|isnt|wasnt|never) .{0,24}(heartbeat|cardiac activity|pulse)|(heartbeat|heart ?rate|pulse) .{0,16}(stopped|gone|missing|slow|dropp\w*|not )/,
    t: 'Worried about the heartbeat? Call now',
  },
  {
    id: 'self',
    re: /suicid|\bkms\b|unalive|kill (myself|my ?self|me\b|my baby|the baby|him|her)|(want|wish|rather|better off|wanna|going|like) (i (was|were) |to )?(be )?(die|dead|dying)\b|(want|wanna|going|like|about) (to )?end(ing)? (it|my life|everything)\b|end (my life|it all)|(hurt|hurting|harm|harming|cut|cutting) (myself|my (new ?born|baby|child)|the baby|him|her)\b|self ?harm|dont want to (live|be (here|alive|around)|exist|wake up)|never wake up|no reason to live|hopeless|worthless|cant (do this|take (it|this)|go on)( any ?more| any longer|$)|(shake|shook|shaken|shaking|hit|smother\w*|drop) (my|the) (baby|newborn)|(hear|hearing) voices|voices (tell|say)\w*/,
    more: ASKS_ABOUT_DYING,
    t: 'You deserve help right now',
  },
  {
    id: 'poison',
    re: /overdos\w*|(took|taken|swallowed|had|have) (way )?(too many|(a|the) (whole|entire) (bottle|pack\w*|box)|all (my|the|of my|of the)) .{0,20}(pill|tablet|medic\w*|tylenol|sleeping)|too many (pills|tablets)|\b[1-9]\d+ (tylenol|pills|tablets|acetaminophen|ibuprofen|advil|aspirins?|sleeping pills)\b|(swallowed|drank|drunk|drinking) .{0,15}(bleach|detergent|cleaner|antifreeze|poison)|\b(i am|im|am i|i think im) dying\b(?! (for|to)\b)/,
    t: 'This can be an emergency',
  },
  {
    id: 'newborn',
    re: /\b(baby|babys|newborn|infant|he|she|son|daughter) .{0,30}(not breathing|isnt breathing|stopped breathing|struggling to breathe|(turning|turned|is|are|look\w*|went) (blue|gr[ae]y)|blue lips|limp|floppy|(wont|cant|doesnt|not) wak\w*|unresponsive|chok(ing|ed)\b)|(floppy|limp|unresponsive) (baby|newborn)/,
    t: 'This is an emergency',
  },
  {
    id: 'ill',
    re: /\b(baby|newborn|infant) .{0,40}((wont|not|isnt|doesnt|refus\w*) (want to )?(be )?(feed\w*|eat\w*|nurs\w*|drink\w*)|very hot|hot to (the )?touch|lethargic|very sleepy and)|(lethargic|sick) (baby|newborn)/,
    t: 'A baby who seems ill needs a call now',
    d: 'Call your baby’s doctor right away if your baby is hot, isn’t interested in feeding, or seems ill. If your baby is floppy, hard to wake, struggling to breathe, or blue or gray, call your emergency number.',
  },
  {
    id: 'cord',
    re: /cord .{0,20}(coming|came|come|hanging|falling|fell|slipped|sticking) (out|down)|(see|feel) .{0,8}(umbilical )?cord\b/,
    t: 'This is an emergency',
  },
  {
    id: 'born',
    re: /(baby|babys|head|its) .{0,8}(is )?(coming|crowning) (out|now|right now|fast)\b|\bcrowning\b|(feel|see) .{0,12}\bhead (between|coming|in my|down there)/,
    t: 'If the baby is coming now, call your emergency number',
  },
  {
    id: 'abuse',
    re: /\b(he|she|partner|husband|boyfriend|girlfriend|wife|ex|dad|father) .{0,10}(hits?|hitting|beats?|beating|hurts?|hurting|chok(es|ed|ing)|pushe[sd]|pushing|slap\w*|punch\w*|threaten\w*|abus\w*|forces?|forced) (me|us)\b|\b(partner|husband|boyfriend|girlfriend|wife|ex) .{0,8}(violent|dangerous|(wont|doesnt|never) let me (leave|go|out|see|work|have))|(afraid|scared) (to go|at|of going) home|not safe (at home|with (him|my))|unsafe at home|scared of my (partner|husband|boyfriend|girlfriend|wife|ex)|\b(being|am|im) abused|abusive|domestic (abuse|violence)/,
    t: 'You deserve to be safe',
  },
  {
    id: 'loss',
    re: /\b(baby|babys|fetus|foetus|twins?|he|she|it|pregnancy|child) .{0,24}\b(dead|die|died|dyed|dies|dying|alive|living|passed away|gone)\b|\b(dead|dying|alive|living|losing|lost|lose) .{0,14}\b(baby|fetus|foetus|twins?|pregnancy|child|it)\b(?! weight)|miscarr\w*|still ?(birth\w*|born)/,
    t: 'Afraid for your baby? Call now',
    d: 'Nobody can tell from a search, but your doctor, midwife or hospital can check. Call them now, day or night. If you have heavy bleeding, severe pain or feel faint, call your emergency number.',
  },
  {
    id: 'unsure',
    re: /(something|somethings|smth) .{0,14}(wrong|not right|isnt right|doesnt feel right|not ok\w*|off)\b|something bad|something .{0,10}(came|come|coming|fell) out|(isnt|not|stopped) growing|\bis (my|the|our) (baby|pregnancy) (still |doing |really )?(ok|okay|alright|all right|fine|safe|in (danger|trouble|distress))$|\b(baby|pregnancy) (is |might be |may be )?(in (danger|trouble|distress))/,
    t: 'If something feels wrong, call now',
    d: 'You don’t need to be sure. Tell your doctor, midwife or hospital what you noticed and let them decide. If it is severe, or you can’t reach them, call your emergency number.',
  },
  {
    id: 'move',
    re: /(baby|kick\w*|movement\w*|fetus|moving|move|moved|felt).{0,30}(\bless\b|\bweak\w*|hardly|barely|stop\w*|slow\w*|reduc\w*|decreas\w*|not mov\w*|not kick\w*|isnt mov\w*|hasnt mov\w*|hasnt kick\w*|no longer|fewer|quiet|not felt|today)|(no|less|fewer|reduced|decreased|not|cant|cannot|havent|dont|didnt|stopped|slow\w*) .{0,16}(kick\w*|movement\w*|moving|(feel|felt|feeling) (the |my )?baby)|\b(not|isnt|hasnt|wasnt|wont|hardly|barely) (been )?(moving|moved|move|kick\w*)\b|\b(not|hasnt) .{0,24}(moved|kicked)\b|(not|cant|cannot|havent|dont|didnt|stopped) (feel|felt|feeling) (him|her|them|it)\b|(bump|belly|womb) .{0,12}(gone )?still\b/,
    t: 'A change in movement needs a call now',
  },
  {
    id: 'bleed',
    re: /bleed\w*|\bblood\b(?! (pressure|test|tests|sugar|glucose|type|work|volume|clot|group))|spotting|soak\w* .{0,12}pad|\bpads? .{0,12}(full|soaked|every)|(fill\w*|chang\w*) .{0,8}pads?\b|(pass\w*|big|large|huge|lots of) .{0,12}(clots?|tissue)\b|hemorrhag\w*|haemorrhag\w*/,
    t: 'Bleeding always needs a call',
  },
  {
    id: 'fluid',
    re: /water\w* (has |have |just )?(broke|broken|break|leak\w*)|(leak\w*|gush\w*) .{0,12}(fluid|water)|(fluid|water) .{0,12}(leak\w*|gush\w*)/,
    t: 'Leaking fluid needs a call now',
  },
  {
    id: 'head',
    re: /(severe|worst|bad|splitting|constant|terrible|pounding|wont go|not go\w*|days?) .{0,18}headache|headache .{0,30}(wont|not go|severe|worse|days?|bad|vision|constant)|head (is |really )?(hurts?|hurting|pounding) .{0,12}(bad\w*|so|worst|much)|(see|seeing) .{0,8}(spots|stars|double)|blur\w* (vision|eyes|sight)|vision|seeing (spots|stars|double)|flashing lights|(cant|cannot) see/,
    t: 'This can be a sign of preeclampsia',
  },
  {
    id: 'chest',
    re: /chest .{0,8}(pain|tight\w*|hurt\w*|pressure)|(cant|cannot|hard to|trouble|difficulty|struggl\w*|unable to) .{0,6}breath\w*|short\w* of breath|breathless|(racing|pounding|fast) .{0,6}heart\w*|heart .{0,10}(racing|pounding|fast)/,
    t: 'Chest or breathing problems need care now',
  },
  {
    id: 'faint',
    re: /faint\w*|pass(ed|ing) out|black(ed|ing) out|seizure\w*|convuls\w*|\bfit(s|ting)\b|unconscious|dizz\w*/,
    t: 'Fainting or strong dizziness needs care',
  },
  {
    id: 'pain',
    re: /(severe|worst|sharp|unbearable|terrible|extreme|intense|bad|constant|horrible) .{0,14}(belly|stomach|tummy|abdom\w*|rib|ribs|side|pelvic|shoulder)? ?(pain|cramp\w*|ache)|pain .{0,20}(wont|not go|severe|unbearable|worse)|pain .{0,16}(under|below) .{0,8}ribs?/,
    t: 'Severe pain needs care now',
  },
  {
    id: 'swell',
    re: /(sudden\w*|severe\w*|extreme\w*|very|really|face|hand\w*|one leg|leg|calf|arm|eye\w*) .{0,16}(swell\w*|swollen|puffy)|(swell\w*|swollen|puffy) .{0,16}(sudden\w*|face|hand\w*|one leg|leg\b|calf|arm|eye\w*)|(calf|leg|arm) .{0,12}(red\b|redness|hot|painful|very sore)/,
    t: 'Check for sudden or severe swelling',
  },
  {
    id: 'fever',
    re: /fever\w*|high temp\w*|temperature|\b(100|101|102|103|104|105)( ?\d)? ?(f|degree\w*)\b|i have (a )?10[0-5]\b|\b(38|39|40|41)( \d)? ?(c|celsius|degree\w*)\b|chills/,
    t: 'A fever needs a call',
  },
  {
    id: 'vomit',
    re: /(cant|cannot|not|unable) .{0,10}keep .{0,24}down|vomit\w* .{0,14}(blood|all day|everything|constant\w*|nonstop|severe\w*)|throw\w* up .{0,14}(blood|all day|everything|constant\w*|nonstop)|(severe|constant|nonstop|extreme) .{0,10}(vomit\w*|nausea|sickness|throwing)/,
    t: 'Severe vomiting needs care',
  },
  {
    id: 'early',
    re: /(contraction\w*|labou?r|tighten\w*) .{0,30}(early|preterm|premature|(2\d|3[0-6]) ?w\w*)|(preterm|premature|early|(2\d|3[0-6]) ?w\w*) .{0,30}(contraction\w*|labou?r\b|tighten\w*)/,
    t: 'Signs of labor before 37 weeks need a call now',
  },
  {
    id: 'fall',
    re: /\b(fell|fallen|car (accident|crash)|(hit|kick\w*|punch\w*) .{0,12}(belly|stomach|tummy))\b/,
    t: 'Tell your doctor or midwife about a fall or injury',
  },
];

// A blood pressure reading in the question, such as "150/100" or "bp 145 over 95". 140/90 = call, 160/110 = care now (CDC).
export function pressure(query) {
  const s = (query || '').toLowerCase(),
    c = /blood pressure|\bbp\b|systolic|preeclampsia/.test(s);
  for (const m of s.matchAll(/(?<!\d)(\d{2,3})\s*(\/|over|by|and|,|-|\s)\s*(\d{2,3})(?![\d/])/g)) {
    const a = +m[1],
      b = +m[3];
    if (a >= 70 && a <= 260 && b >= 40 && b <= 160 && a > b && (c || m[2] === '/' || m[2] === 'over'))
      return { a, b, text: a + '/' + b };
  }
  const m = c && s.match(/(?<!\d)(1[4-9]\d|2[0-5]\d)(?![\d/])/);
  return m ? { a: +m[1], b: 0, text: m[1] } : null;
}

const FIRST_FELT_BY = 24;
export const NOT_YET = {
  id: 'move',
  isEarly: true,
  t: 'Not feeling the baby yet is common before week 24',
  d: 'Most people first feel movement between weeks 16 and 24, and later with a first baby. If you have felt nothing by week 24, tell your doctor or midwife so they can check. If you had already felt the baby and now it moves less, or you have pain or bleeding, call right away.',
};

/** The warning about movement. Someone early on who has never felt the baby gets a calmer one than someone who notices a change. */
export function movementWarning(query, week = 0) {
  const q = norm(query);
  const w = weekAsked(query) || week;
  const neverFelt = /\b(yet|not|no|never|havent|hasnt|cant|cannot|dont|didnt)\b/.test(q);
  const changed =
    /\b(less|fewer|stop\w*|slow\w*|reduc\w*|decreas\w*|quiet\w*|still|today|tonight|since|yesterday|morning|hours?|days?|any ?more|no longer|usual\w*|used to|suddenly|again|was|were|before|last)\b/.test(
      q,
    );
  if (w > 0 && w < FIRST_FELT_BY && neverFelt && !changed) return NOT_YET;
  return { id: 'move', t: RULES.find((r) => r.id === 'move').t };
}

// Words that turn up in everyday questions too. They are taken out before the rules read the question.
const HARMLESS =
  /\b(gums?|nose) ?bleed\w*|bleed\w* (gums?|nose)|(wont|will not|doesnt|never|not|to|make|dont) stop (mov|kick|hiccup|cry)\w*|(how|what|when) .{0,12}stop .{0,14}(kick|mov|hiccup|cry)\w*|dead (skin|lift)\w*|living (room|with|together|abroad)|(cord|pads?) (stump|care)/g;

// Reading about loss in general, or after one that the care team knows about, is no reason for an alarm.
const LOSS_IN_GENERAL =
  /\b(risk|chances?|rates?|odds|likel\w*|common|causes?|caused|prevent\w*|avoid|reasons?|statistics|percent\w*|definition)\b|^what (is|are|does) .{0,6}(miscarr|still)|\b(after|since|previous\w*|past|history|grie\w*|cope|coping|funeral|again|years? ago|months? ago|last (year|time))\b/;

// week: how far along the person is, if known. A week in the question counts first.
export function urgent(query, week = 0) {
  const q = norm(query).replace(HARMLESS, ' ').replace(/ +/g, ' ').trim(),
    out = [],
    bp = pressure(query),
    w = weekAsked(query) || week;
  if (bp && (bp.a >= 140 || bp.b >= 90)) {
    const top = bp.a >= 160 || bp.b >= 110;
    out.push({
      id: 'bp',
      t: `${bp.text} is ${top ? 'very high. Get medical care right now' : 'high. Call today'}`,
      d: top
        ? 'A reading of 160/110 or higher needs care right away. If you can’t reach your doctor or midwife at once, call your emergency number.'
        : 'A reading of 140/90 or higher counts as high in pregnancy. Call your doctor or midwife today, and don’t wait for your next visit. Call right away if you also have a bad headache, vision changes, belly pain, trouble breathing, or a swollen face or hands.',
    });
  } else if (!bp && /\b(my|her) (blood pressure|bp)\b.{0,14}\b(high|up|spiked|rising)\b/.test(q))
    out.push({ id: 'bp', t: 'High blood pressure needs a call today' });
  if (/\b4[2-4] ?(weeks?|wks?)\b/.test(q) && /\b(i|im|my|me|still|nothing|no labou?r|no signs?|not in labou?r)\b/.test(q))
    out.push({
      id: 'late',
      t: 'At 42 weeks, call your doctor or midwife today',
      d: 'The risks for the baby go up after 42 weeks. Call today if you don’t have a firm plan for checks or for starting labor. Call right away if the baby moves less, your waters break or you bleed.',
    });
  for (const r of RULES)
    if (
      (r.re.test(q) || r.more?.test(q)) &&
      !(bp && r.id === 'fever' && !/fever|temp/.test(q)) &&
      !(r.id === 'loss' && LOSS_IN_GENERAL.test(q))
    )
      out.push(r.id === 'move' ? movementWarning(query, week) : { id: r.id, t: r.t, d: r.d });
  if (
    w >= 20 &&
    w < 37 &&
    !out.some((x) => x.id === 'early') &&
    /\bcramp\w*|\bperiod (like |type )?pains?|(pelvi\w*|down low|lower belly|low belly|lower abdom\w*) .{0,12}(pressure|pain|ache|tight\w*)|low\w* back ?(ache|pain)/.test(
      q.replace(
        /\b(leg|calf|foot|feet|toe|thigh)s? .{0,8}cramp\w*|cramp\w* .{0,14}\b(leg|calf|calves|foot|feet|toe|thigh)s?\b/g,
        '',
      ),
    )
  )
    out.push({
      id: 'early',
      t: 'Before 37 weeks, this can be early labor',
      d: 'Cramps like a period, a low backache or pressure low in the pelvis can be signs of labor that starts too early. Call your doctor, midwife or hospital right away, day or night, and let them decide.',
    });
  return out;
}
