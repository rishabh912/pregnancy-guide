import { daysAfterBirth, pregnancyOf, weekDate } from './dates.js';

// [first week, last week, what, page with the sources, note]. The weeks come from the guide's own pages.
const PREGNANCY = [
  [4, 10, 'First prenatal visit', 'first-visit', 'Call as soon as you think you are pregnant.'],
  [11, 14, 'First trimester screening', 'prenatal-tests', 'Optional. A blood test and an ultrasound.'],
  [15, 20, 'Second screening blood test', 'prenatal-tests', 'Optional.'],
  [18, 20, 'Detailed ultrasound', 'anatomy-scan', 'It may also show the sex, if you want to know.'],
  [18, 24, 'First movements', 'movement', 'Most women first feel the baby in these weeks. Ask at your visit if you haven’t yet.'],
  [24, 28, 'Glucose test', 'glucose', 'Checks for diabetes in pregnancy.'],
  [27, 36, 'Whooping cough vaccine (Tdap)', 'vaccines', 'Recommended in every pregnancy.'],
  [
    28,
    28,
    'Start going to sleep on your side',
    'how-should-i-sleep',
    'Left or right is fine. Visits often become twice a month.',
  ],
  [32, 36, 'RSV vaccine', 'vaccines', 'In season only. Ask if it is right for you.'],
  [36, 36, 'Bag packed, last flights done', 'baby-gear', 'Visits often become weekly.'],
  [36, 37, 'Group B strep test', 'group-b-strep', 'A quick swab.'],
  [39, 40, 'Full term', 'labor-signs', 'Know when to go in. Your due date is at 40 weeks.'],
  [41, 41, 'Past your due date', 'overdue', 'Ask about extra checks or starting labor.'],
  [42, 42, 'Two weeks past your due date', 'overdue', 'Have a firm plan with your doctor or midwife.'],
];

// The same, counted in weeks after the birth.
const AFTER_BIRTH = [
  [0, 1, 'First week', 'birth-week-1', 'Rest, bleeding, feeding and warning signs.'],
  [1, 2, 'Second week', 'birth-week-2', 'Your baby should be back to birth weight by days 10 to 14.'],
  [2, 3, 'Be in touch with your care provider', 'when-is-my-checkup', 'By the end of week 3.'],
  [4, 6, 'Weeks 5 and 6', 'birth-week-5', 'Healing, sex, exercise and birth control.'],
  [6, 12, 'Full checkup', 'when-is-my-checkup', 'Within 12 weeks of the birth.'],
];

/** The reader's own dates for visits, tests and vaccines. Empty when no date is set. The keys are saved, so keep the order of the lists. */
export function timelineFor(store) {
  const p = pregnancyOf(store);
  const born = daysAfterBirth(store);
  const date = (w) => weekDate(w, store.date);
  if (p) {
    const n = p.days / 7;
    return PREGNANCY.map(([from, to, title, page, note], i) => ({
      key: `p${i}`,
      title,
      page,
      note,
      now: n >= from && n < to + 1,
      past: n >= to + 1,
      when: from === to ? `Week ${from}, from ${date(from)}` : `Weeks ${from} to ${to}, ${date(from)} to ${date(to + 6 / 7)}`,
    }));
  }
  if (born !== null && born >= 0) {
    const n = born / 7;
    return AFTER_BIRTH.map(([from, to, title, page, note], i) => ({
      key: `b${i}`,
      title,
      page,
      note,
      now: n >= from && n < to,
      past: n >= to,
      when: `${date(from + 40)} to ${date(to + 40)}`,
    }));
  }
  return [];
}
