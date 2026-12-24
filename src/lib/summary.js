import { daysAfterBirth, duration, longDate, pregnancyOf, timeOf } from './dates.js';
import { contractionRun, pressureLevel } from './logs.js';
import { timelineFor } from './timeline.js';

const LEVEL = ['', ' high', ' VERY HIGH'];

/** The page to show at a visit, as plain text. */
export function summaryText(store) {
  const p = pregnancyOf(store);
  const born = daysAfterBirth(store);
  const lines = [
    'PREGNANCY SUMMARY for my visit',
    `Made ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`,
  ];
  if (p) lines.push(`${p.w} weeks and ${p.d} days. Due ${longDate(store.date)}.`);
  else if (born !== null && born >= 0) lines.push(`Baby born ${longDate(store.date)}, ${born} days ago.`);

  const section = (title, rows) => rows.length && lines.push('', title, ...rows.map((r) => `- ${r}`));
  section('MY QUESTIONS', store.qs);
  section(
    'WHAT I HAVE NOTICED',
    store.notes.map((n) => `${timeOf(n.t)}: ${n.x}`),
  );
  section('MEDICINES AND SUPPLEMENTS', store.meds);
  section(
    'BLOOD PRESSURE (latest first)',
    store.bp.slice(0, 14).map((b) => `${timeOf(b.t)}: ${b.s}/${b.d}${LEVEL[pressureLevel(b.s, b.d)]}`),
  );
  section(
    'MOVEMENT SESSIONS',
    store.mov.slice(0, 7).map((m) => `${timeOf(m.t)}: ${m.n} in ${duration(m.d)}`),
  );
  const run = contractionRun(store.con);
  if (run.count > 1)
    section('CONTRACTIONS', [
      `${run.count} in the latest run, about ${duration(run.gap)} apart, lasting about ${duration(run.length)}`,
    ]);
  section(
    'DONE SO FAR',
    timelineFor(store)
      .filter((e) => store.done[e.key])
      .map((e) => e.title),
  );
  lines.push('', 'Written by me in the Pregnancy Guide app. Not a medical record.');
  return lines.join('\n');
}
