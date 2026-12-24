import assert from 'node:assert/strict';
import { test } from 'node:test';
import { day, dueFromPeriod, pregnancy } from '../../src/lib/dates.js';
import { contractionAdvice, contractionRun, pressureLevel } from '../../src/lib/logs.js';

const today = day('2026-12-22');

test('weeks are counted from the last period', () => {
  const first = pregnancy(dueFromPeriod('2026-12-22'), today);
  assert.deepEqual([first.days, first.week], [0, 1]);
  assert.equal(dueFromPeriod('2026-01-01'), '2026-10-08');
  const half = pregnancy('2027-05-11', today);
  assert.deepEqual([half.week, half.d, half.left], [20, 0, 140]);
  const due = pregnancy('2026-12-22', today);
  assert.deepEqual([due.week, due.d], [40, 0]);
  assert.equal(pregnancy('2026-12-10', today).week, 41);
  assert.equal(pregnancy('2028-01-01', today), null);
});

test('blood pressure levels', () => {
  const cases = [[118, 76, 0], [139, 89, 0], [139, 90, 1], [140, 80, 1], [160, 80, 2], [150, 110, 2]]; // prettier-ignore
  for (const [top, bottom, level] of cases) assert.equal(pressureLevel(top, bottom), level, `${top}/${bottom}`);
});

const contractions = (gap, length, n) =>
  Array.from({ length: n }, (_, i) => ({ s: new Date(1.8e12 - i * gap * 1e3).toISOString(), d: length }));

test('contraction advice', () => {
  const level = (gap, length, n, week) => contractionAdvice(contractionRun(contractions(gap, length, n)), week).level;
  assert.equal(level(600, 40, 3, 30), 2, 'regular tightenings before 37 weeks');
  assert.equal(level(290, 62, 5, 39), 1, '5 minutes apart, a minute long');
  assert.equal(level(900, 30, 5, 39), 0, 'far apart');
  assert.equal(contractionRun(contractions(4000, 60, 4)).count, 1, 'a gap of over an hour starts a new run');
});
