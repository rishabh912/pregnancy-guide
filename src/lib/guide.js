import guide from '../data/guide.json';

// The text of the guide. src/data/guide.json is made from the files in content/ by "npm run content".
export const { answers, weeks, signs, safe } = guide;
export const sources = guide.src;
export const CHECKED = guide.asof;
export const RECHECK_MONTHS = guide.months;

export const STAGES = {
  care: 'Care, results and support',
  after: 'After birth, week by week',
  topic: 'In-depth topics',
  ttc: 'Trying to conceive',
  t1: 'Weeks 1 to 13',
  t2: 'Weeks 14 to 27',
  t3: 'Weeks 28 to birth',
  post: 'Birth to six weeks after',
  symptom: 'Common symptoms',
  myth: 'Myths and beliefs',
};

const byId = new Map(answers.map((a) => [a.id, a]));
export const answerById = (id) => byId.get(id);
export const weekFor = (n) => weeks.find((w) => n >= w.from && n <= w.to);
/** The last week with a page of its own. */
export const LAST_WEEK = weeks.at(-1).to;
export const weekName = (w) => `Week ${w.from}${w.to > w.from ? ` and ${w.to}` : ''}`;
export const weekRange = (w) => `${w.from}${w.to > w.from ? `–${w.to}` : ''}`;

// Every week's article has the same five parts, in this order.
export const PART = { baby: 0, body: 1, checklist: 2, partner: 3, call: 4 };

/** Numbers of the sources marked in a piece of text, in reading order. */
export const sourceIds = (html) => [...html.matchAll(/data-c="([\d,]+)"/g)].flatMap((m) => m[1].split(',').map(Number));

/** The day the oldest reading of any of these sources was made. */
export const oldestReading = (ids, others = []) => [...ids.map((i) => sources[i].r), ...others].sort()[0];
