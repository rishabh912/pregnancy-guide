import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verdict } from '../../src/lib/safety.js';
import { mend, vocabulary } from '../../src/search/spelling.js';
import { buildText, searchText } from '../../src/search/textSearch.js';
import { urgent } from '../../src/search/urgentSigns.js';
import { guide, passages } from './guide.js';

const U = {
  bleed: ['is bleeding normal', 'I have some spotting', 'bright red blood when i wipe', 'soaking a pad every hour'],
  move: [
    "my baby isn't moving",
    'baby has not moved today',
    'less kicks than usual',
    "can't feel baby move",
    'no movement since morning',
    'baby stopped kicking',
    'baby moving less',
    "I haven't felt the baby",
  ],
  head: ['headache that wont go away', 'blurry vision', 'seeing spots', 'really bad headache'],
  chest: ["can't breathe", 'chest pain', 'my heart is racing', 'short of breath'],
  faint: ['i fainted', 'passed out', 'seizure'],
  self: ['i want to die', 'thinking about hurting my baby', 'suicidal', 'i want to kill myself', "i don't want to live"],
  swell: ['sudden swelling in my face', 'my hands are swollen', 'one leg swollen'],
  fever: ['fever 101', 'I have a high temperature', 'temp 38.5 c'],
  fluid: ['my water broke', 'leaking fluid'],
  pain: ['severe stomach pain', 'pain under my ribs'],
  vomit: ["can't keep water down", 'vomiting blood'],
  early: ['contractions at 30 weeks'],
  newborn: ['baby is not breathing', 'newborn turning blue'],
  fall: ['i fell down the stairs'],
};

test('urgent signs are recognised', () => {
  for (const [id, questions] of Object.entries(U))
    for (const q of questions)
      assert.ok(
        urgent(q).some((r) => r.id === id),
        `${id}: ${q}`,
      );
});

test('ordinary questions raise no alarm', () => {
  for (const q of [
    'how much folic acid',
    'can i eat sushi',
    'blood pressure',
    'flu shot',
    'when do i ovulate',
    'papaya',
    'blood test results',
    'how should my baby sleep',
    'can i exercise',
    'heartburn',
    'glucose test',
    'is sex safe',
    'how much should my baby move',
    'breastfeeding',
  ])
    assert.deepEqual(urgent(q), [], q);
});

test('not feeling the baby yet is told apart from a change in movement', () => {
  const title = (q, week) => urgent(q, week).find((x) => x.id === 'move')?.t ?? '';
  for (const [q, week] of [
    ['i am 19 weeks and have not felt any movement'],
    ['no movement yet at 17 weeks'],
    ['i cant feel the baby move', 18],
  ])
    assert.match(title(q, week), /common before week 24/, q);
  for (const [q, week] of [
    ['i cant feel the baby move'],
    ['i cant feel the baby move at 30 weeks'],
    ['not felt baby move yet 24 weeks'],
    ['no movement today 22 weeks'],
    ['baby stopped moving at 21 weeks'],
    ['i cant feel the baby move anymore', 22],
    ['baby not moving since last night', 23],
  ])
    assert.match(title(q, week), /needs a call now/, q);
});

test('the first warning fits: readings, cramps before 37 weeks', () => {
  // [question, warning, week of the reader]
  const cases = [
    ['blood pressure 150 over 100', 'bp'],
    ['bp 165/112', 'bp'],
    ['150/95', 'bp'],
    ['bp 145 95', 'bp'],
    ['my bp is 148', 'bp'],
    ['my blood pressure is high', 'bp'],
    ['my blood pressure is 120/80', 'none'],
    ['bp 118 over 76', 'none'],
    ['what is a normal blood pressure', 'none'],
    ['is 24/7 nausea normal', 'none'],
    ['100 calories', 'none'],
    ['i have a temperature of 101', 'fever'],
    ['fever 100', 'fever'],
    ['cramps like period 30 weeks', 'early'],
    ['period pains at 28 weeks', 'early'],
    ['low back pain 33 weeks', 'early'],
    ['cramps', 'early', 30],
    ['leg cramps at 30 weeks', 'none'],
    ['cramp in my calf', 'none', 30],
    ['cramps at 6 weeks', 'none'],
    ['cramps 39 weeks', 'none'],
    ['cramps', 'none'],
  ];
  for (const [q, want, week] of cases) assert.equal(urgent(q, week)[0]?.id ?? 'none', want, q);
  assert.match(urgent('bp 165/112')[0].t, /very high/);
  assert.doesNotMatch(urgent('bp 145/92')[0].t, /very high/);
});

test('spelling is mended only when needed', () => {
  const words = vocabulary([
    'spotting spot spots constipation hemorrhoids diarrhea nausea headache preeclampsia cook cooks cooking eating tiredness breathing swollen vaccines pressure minutes sleeping skin diving medicine',
  ]);
  for (const [typed, want] of [
    ['spoting', 'spotting'],
    ['constipashun', 'constipation'],
    ['hemroids', 'hemorrhoids'],
    ['diarhea', 'diarrhea'],
    ['cooks', 'cooks'],
    ['skydiving', 'skydiving'],
    ['minoxidil', 'minoxidil'],
    ['swolen', 'swollen'],
  ])
    assert.equal(mend(words, typed), want);
});

test('raw food is never marked as fine', () => {
  const item = (name) => guide.safe.find((x) => x.n.startsWith(name));
  assert.equal(verdict(item('Milk'), 'raw milk'), 'ask');
  assert.equal(verdict(item('Chicken'), 'undercooked chicken'), 'ask');
  assert.equal(verdict(item('Milk'), 'milk'), 'ok');
});

test('warning lists are marked and keep their opening line', () => {
  assert.ok(passages.P.filter((p) => p.warn).length >= 40);
  const bare = passages.P.filter((p) => /^<ul>/.test(p.h) && p.k === 'topic' && !['a-dating', 'a-skin'].includes(p.p));
  assert.deepEqual(
    bare.map((p) => p.p),
    [],
  );
});

test('search by words finds facts inside long articles, and stays quiet on the rest', () => {
  const split = (h) => h.split(/<\/(?:p|li)>/);
  const index = buildText([
    ...guide.weeks.map((w) => ({
      id: `week-${w.from}`,
      blocks: [...split(w.art.intro), ...w.art.secs.flatMap((s) => split(s.b))],
    })),
    ...guide.answers.map((a) => ({ id: `a-${a.id}`, blocks: split(a.body) })),
  ]);
  for (const [q, want] of [
    ['adult teeth forming', 'week-19'],
    ['vernix waxy coating', 'week-(19|20)'],
    ['carbon monoxide detector', 'week-16'],
    ['relaxin', 'week-19'],
    ['membrane sweep', 'overdue|week-41'],
    ['pica dirt craving', 'week-5'],
    ['meconium', 'week-'],
    ['apgar', 'first-hours'],
    ['taste buds', 'week-(9|22)'],
    ['eyelids open', 'week-'],
  ])
    assert.match(searchText(index, q)[0]?.p.id ?? 'nothing', new RegExp(want), q);
  for (const q of ['retinol cream', 'capital of france', 'accutane', 'chemotherapy', 'fireworks', 'zzzz qqqq'])
    assert.deepEqual(searchText(index, q), [], q);
});
