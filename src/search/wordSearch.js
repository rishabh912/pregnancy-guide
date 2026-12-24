import { answers, weekName, weeks } from '../lib/guide.js';
import { mend, vocabulary } from './spelling.js';
import { buildText, searchText } from './textSearch.js';

// Search by words over the whole guide. It works at once, before the search model has arrived.
const split = (html) => html.split(/<\/(?:p|li|table)>/);

const pages = [
  ...weeks.map((w) => ({
    id: `week-${w.from}`,
    t: weekName(w),
    boost: 0,
    blocks: [w.baby, w.you, ...split(w.art.intro), ...w.art.secs.flatMap((s) => split(s.b))],
  })),
  ...answers.map((a) => ({
    id: `a-${a.id}`,
    t: a.q,
    boost: a.kind === 'topic' ? 1.5 : 0.8,
    blocks: [`${a.q}. ${a.body.slice(0, 300).replace(/<[^>]*$/, '')}`, ...split(a.body)],
  })),
];

let index = null;
let words = null;

export const findByWords = (query) => searchText((index ??= buildText(pages)), query, 8);

export const fixSpelling = (query, knows) =>
  mend((words ??= vocabulary([...pages.flatMap((p) => p.blocks), ...answers.map((a) => a.kw)])), query, knows);
