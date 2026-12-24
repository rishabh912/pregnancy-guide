import { isWarning } from './warningText.js';

const MOST = 5;
const WHOLE_PAGES = 2;

const isTopic = ({ p }) => p.p.startsWith('a-');

/** The closest pages of the guide: the best one, and others that come near it. */
const closest = ({ top }) => top.filter((x) => x.s > top[0].s - 0.2).slice(0, MOST);

const numbersOf = (page, all) => all.flatMap((p, n) => (p.p === page ? [n] : []));

/**
 * The numbers of the passages worth giving to the AI. The two closest topics go in full, and so does a week's page if it
 * answers best, because their most important line is often not the one closest to the question.
 */
export function passagesForAi(found) {
  const pages = closest(found);
  const whole = new Set(
    pages
      .filter((x, i) => i === 0 || isTopic(x))
      .slice(0, WHOLE_PAGES)
      .map((x) => x.p.p),
  );
  return pages.flatMap((x) => (whole.has(x.p.p) ? numbersOf(x.p.p, found.all) : [x.n]));
}

/** The passages of one page together, so that the AI and the reader see one numbered source for each page. */
export function byPage(numbers, all) {
  const pages = new Map();
  for (const n of numbers) {
    const { p, t, s, h } = all[n];
    if (!pages.has(p)) pages.set(p, { p, t, s, h });
    else {
      const page = pages.get(p);
      page.h += h;
      page.s = ''; // several parts of the page, so no single heading fits
    }
  }
  return [...pages.values()];
}

/** The found topics that say when to get help. Next to an alarm, only these are listed, never a page such as "Week 1". */
export const topicsWithHelp = ({ top, all }) =>
  top.filter((x) => isTopic(x) && x.p.p !== 'a-after-loss' && numbersOf(x.p.p, all).some((n) => isWarning(all[n].h)));

/**
 * What the topic that answers best, or one almost as close, says about when to get help. The page itself shows it, so it
 * never depends on the AI. Null when the best answer isn't a topic, because the lines could then be about something else.
 */
export function helpLines(found) {
  const [best] = found.top;
  if (!isTopic(best)) return null;
  for (const { p } of found.top.filter((x) => isTopic(x) && x.s > best.s - 0.12)) {
    const lines = numbersOf(p.p, found.all)
      .map((n) => found.all[n].h)
      .filter(isWarning);
    if (lines.length) return { page: p.p, title: p.t, html: lines.join('') };
  }
  return null;
}
