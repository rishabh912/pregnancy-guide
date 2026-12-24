import { isCrisis } from './warnings.js';
import { isWarning } from './warningText.js';

const MOST = 5;
const WHOLE_PAGES = 3;

const isTopic = ({ p }) => p.p.startsWith('a-');

/** The closest pages of the guide: the best one, and others that come near it. */
const closest = ({ top }) => top.filter((x, i) => x.s > top[0].s - 0.2 || (i < 3 && x.s > 0.55)).slice(0, MOST);

const numbersOf = (page, all) => all.flatMap((p, n) => (p.p === page ? [n] : []));

// Someone afraid for the baby gets these pages, and never one about a newborn or how the baby grows.
const AFRAID_FOR_BABY = ['a-movement', 'a-bleeding', 'a-miscarriage'];
// For these signs, the page about them comes first, whatever the search found.
const PAGE_ABOUT = { move: 'a-movement', late: 'a-overdue', bleed: 'a-bleeding', bp: 'a-preeclampsia', head: 'a-preeclampsia' };
const MOST_BESIDE_ALARM = 4;

const titled = (page, all) => ({ page, title: all.find((p) => p.p === page).t });

/** The pages to show and to give to the AI next to an alarm: [{ page, title }]. */
export function pagesForAlarm(found, warnings) {
  if (warnings.some((w) => ['loss', 'beat', 'unsure'].includes(w.id)))
    return AFRAID_FOR_BABY.map((page) => titled(page, found.all));
  const about = warnings.map((w) => PAGE_ABOUT[w.id]).filter(Boolean);
  const pages = new Set([...about, ...topicsWithHelp(found).map((x) => x.p.p)]);
  return [...pages].slice(0, MOST_BESIDE_ALARM).map((page) => titled(page, found.all));
}

/** The numbers of the passages to send with a question. None if nothing in the guide is close, or in a crisis. */
export function passagesToSend(found, warnings) {
  if (warnings.some((w) => isCrisis(w.id))) return [];
  if (warnings.length)
    return pagesForAlarm(found, warnings)
      .slice(0, AFRAID_FOR_BABY.length)
      .flatMap(({ page }) => numbersOf(page, found.all));
  return found.near ? passagesForAi(found) : [];
}

/**
 * The numbers of the passages worth giving to the AI. The three closest topics go in full, and so does a week's page if it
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
    const { p, t, s, h, kw } = all[n];
    if (!pages.has(p)) pages.set(p, { p, t, s, h, kw });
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
