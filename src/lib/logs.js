// 140/90 = call, 160/110 = care now: CDC, and the Preeclampsia Foundation's blood pressure log.
export const pressureLevel = (top, bottom) => (top >= 160 || bottom >= 110 ? 2 : top >= 140 || bottom >= 90 ? 1 : 0);

export const PRESSURE_ADVICE = [
  'Below 140/90. Keep checking as your care team asked.',
  'High. Call your doctor or midwife today, and don’t wait for your next visit.',
  'Very high. Get medical care right now.',
];

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const startGap = (later, earlier) => (new Date(later.s) - new Date(earlier.s)) / 1e3;

/**
 * Sums up the latest run of contractions, newest first. A gap counts from the start of one to the start of the next,
 * and a gap of over an hour starts a new run.
 */
export function contractionRun(contractions) {
  const run = [];
  for (const c of contractions) {
    if (run.length && startGap(run.at(-1), c) > 3600) break;
    run.push(c);
  }
  const gaps = run.slice(0, -1).map((c, i) => startGap(c, run[i + 1]));
  return {
    count: run.length,
    gap: gaps.length ? mean(gaps.slice(0, 5)) : 0,
    length: run.length ? mean(run.slice(0, 5).map((c) => c.d)) : 0,
  };
}

/** level 0: nothing to say, 1: time to call, 2: call now. */
export function contractionAdvice(run, week) {
  if (week && week < 37 && run.count >= 3)
    return {
      level: 2,
      text: 'You are not at 37 weeks yet. Regular tightenings can be early labor. Call your doctor, midwife or hospital right now.',
    };
  if (run.count >= 4 && run.gap <= 330 && run.length >= 55)
    return {
      level: 1,
      text: 'These are about 5 minutes apart and last about a minute. Many hospitals ask you to call at this point. Follow the plan yours gave you.',
    };
  return { level: 0, text: '' };
}
