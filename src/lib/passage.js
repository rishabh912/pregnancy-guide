import { plain } from '../search/words.js';
import { answerById, CHECKED, oldestReading, safe, sourceIds, weekFor, weekName } from './guide.js';

const tidy = (t) =>
  t
    .replace(/\s+/g, ' ')
    .replace(/ ([,.;:?!)])/g, '$1')
    .trim();

/** What the results page shows for the best match: the guide's own passage, never a new text. */
export function passageFor({ p: passage, near }) {
  const isWeek = passage.k === 'week';
  const box = document.createElement('div');
  box.innerHTML = passage.h;

  // Long weekly lists keep only the lines closest to the question.
  const lines = [...box.querySelectorAll('li')];
  if (isWeek && lines.length > 1) {
    const close = (li) => near.some((n) => tidy(n).endsWith(tidy(plain(li.innerHTML))));
    if (lines.some(close)) lines.forEach((li) => close(li) || li.remove());
  }

  const html = box.innerHTML;
  const ids = sourceIds(html);
  const page = passage.p.startsWith('a-') ? answerById(passage.p.slice(2)) : null;
  return {
    html,
    safeItem: safe.find((s) => `safe-${s.id}` === passage.p),
    isWarningList: Boolean(passage.warn && isWeek),
    asOf: oldestReading(ids, ids.length ? [] : [page?.asof ?? CHECKED]),
    evidence: !ids.length && page && page.kind !== 'topic' ? page.evidence : '',
  };
}

export function openLabel(page) {
  if (page.startsWith('safe-')) return 'Open “Is this safe?”';
  if (page.startsWith('week-')) return `Read ${weekName(weekFor(Number(page.slice(5)))).toLowerCase()}`;
  return 'Read the full page';
}
