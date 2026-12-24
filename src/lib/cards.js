import { isWarning } from '../search/warningText.js';
import { plain } from '../search/words.js';
import { PART } from './guide.js';
import { bumpAt, NO_BUMP, TOPIC_TOONS, WEEK_CARDS } from '../components/toons/casting.js';

// Pages that never get a cartoon.
const NO_TOONS = new Set([
  'bleeding',
  'miscarriage',
  'ectopic',
  'mood',
  'preeclampsia',
  'preterm',
  'after-loss',
  'high-risk',
  'movement',
  'is-this-the-baby-blues-or-depression',
]);

/** The first sentence of a section, with the next ones only if they are short. The rest is in the article below the cards. */
function opening(html, max = 110) {
  const text = (html.match(/<p>[\s\S]*?<\/p>/) || [''])[0].slice(3, -4);
  let out = '';
  for (const s of text.split(/(?<=[.!?”](?:<sup[^>]*><\/sup>)?)\s+(?=[A-Z“])/)) {
    if (out && plain(out + s).length > max) break;
    out += (out ? ' ' : '') + s;
  }
  return `<p>${out}</p>`;
}

const firstItems = (html, n) => `<ul>${(html.match(/<li>[\s\S]*?<\/li>/g) || []).slice(0, n).join('')}</ul>`;

/** A week in five cards. "part" is the section of the week's article that a card opens. */
export function weekCards(week) {
  const text = Object.fromEntries(Object.entries(PART).map(([k, i]) => [k, week.art.secs[i].b]));
  const cast = WEEK_CARDS[week.from] || { baby: 'float', line: '', mother: 'mom', partner: 'dad' };
  const bump = bumpAt(week.from);
  return [
    { toon: { name: cast.baby }, line: cast.line, title: 'Your baby', html: opening(text.baby), part: 'w0', more: 'Read more' },
    { toon: { name: cast.mother, bump }, title: 'Your body', html: opening(text.body), part: 'w1', more: 'Read more' },
    {
      toon: { name: 'plan', bump },
      title: 'Three things to do',
      html: firstItems(text.checklist, 3),
      part: 'w2',
      more: 'Full checklist',
    },
    { toon: { name: cast.partner }, title: 'For your partner', html: opening(text.partner), part: 'w3', more: 'Read more' },
    { warn: true, title: 'Call your doctor or midwife', html: firstItems(text.call, 4), part: 'w4', more: 'See the full list' },
  ];
}

/** Splits a page into cards at its paragraphs and lists. A short heading line stays with what follows it. */
export function pageCards(answer) {
  const box = document.createElement('div');
  box.innerHTML = answer.body;
  const chunks = [];
  let lead = '';
  for (const el of box.children) {
    const text = el.textContent.trim();
    const listNext = /^[UO]L$/.test(el.nextElementSibling?.tagName);
    const isLead = text.split(/\s+/).length <= 6 || text.endsWith(':') || (listNext && !text.endsWith('.'));
    if (el.tagName === 'P' && isLead) {
      if (lead) chunks.push(lead);
      lead = el.outerHTML;
    } else {
      chunks.push(lead + el.outerHTML);
      lead = '';
    }
  }
  if (lead) chunks.push(lead);

  return chunks.map((html, i) => {
    const { title, rest } = takeTitle(html);
    return {
      toon: i === 0 ? toonFor(answer) : null,
      title,
      html: rest,
      warn: isWarning(html),
    };
  });
}

/** Bold words that open a card become its title. */
function takeTitle(html) {
  const box = document.createElement('div');
  box.innerHTML = html;
  const first = box.firstElementChild;
  const strong = box.querySelector('p>strong:first-child');
  const opens = strong && strong.parentElement === first && !strong.previousSibling && strong.textContent.length < 60;
  if (!opens) return { title: '', rest: html };
  const title = strong.textContent.replace(/\.$/, '');
  strong.remove();
  // The text went on from the bold words, so it now needs its own capital letter.
  const text = first.firstChild;
  if (text?.nodeType === Node.TEXT_NODE) text.data = text.data.trimStart().replace(/^[a-z]/, (c) => c.toUpperCase());
  if (!first.textContent.trim() && !first.querySelector('sup')) first.remove();
  return { title, rest: box.innerHTML };
}

function toonFor({ id, kind, stage }) {
  if (NO_TOONS.has(id)) return null;
  const name = TOPIC_TOONS[id] || { symptom: 'ache', myth: 'mom' }[kind];
  const flat = ['after', 'post', 'ttc'].includes(stage) || NO_BUMP.has(id);
  return name ? { name, bump: flat ? 0 : 1 } : null;
}
