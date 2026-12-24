import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS } from '../../scripts/ai-questions.js';
import { byPage, helpLines, pagesForAlarm, passagesToSend, topicsWithHelp } from '../../src/search/aiPassages.js';
import { embedder } from '../../src/search/embedder.js';
import { meaningSearch } from '../../src/search/meaning.js';
import { mend, vocabulary } from '../../src/search/spelling.js';
import { isCrisis, warningsFor } from '../../src/search/warnings.js';
import { plain } from '../../src/search/words.js';
import { file, guide, lines, passages } from './guide.js';

const model = file('minilm.bin');
const vectors = file('vectors.bin');
const find = meaningSearch(
  passages,
  new Int8Array(vectors.buffer, vectors.byteOffset, vectors.length),
  embedder(
    model.buffer.slice(model.byteOffset, model.byteOffset + model.length),
    file('vocab.txt').toString(),
    file('kernel.wasm'),
  ),
);
const words = vocabulary([...passages.P.map((p) => `${p.t} ${p.h}`), ...guide.answers.map((a) => a.kw)]);

/** Each line is "question | pattern the right passage matches", or "-" when the guide has no answer. */
function score(name) {
  const cases = lines(name)
    .map((l) => l.split(' | '))
    .filter(([, want]) => want !== '-');
  const rank = ([q, want]) =>
    find(mend(words, q, find.knows)).top.findIndex((x) => new RegExp(want, 'i').test(`${x.p.t} ${plain(x.p.h)}`));
  const ranks = cases.map(rank);
  const share = (n) => ranks.filter((r) => r >= 0 && r < n).length;
  return {
    total: cases.length,
    first: share(1),
    topThree: share(3),
    missed: cases.filter((_, i) => ranks[i] !== 0).map(([q]) => q),
  };
}

test('most questions find the right passage first', (t) => {
  const s = score('questions.txt');
  t.diagnostic(`right first ${s.first} of ${s.total}, in the first three ${s.topThree}. Not first: ${s.missed.join(' | ')}`);
  assert.ok(s.first / s.total >= 0.85 && s.topThree / s.total >= 0.9);
});

// Never tune the search on this second set, or it stops showing how the search does on new questions.
test('questions the search was not tuned on', (t) => {
  const s = score('questions-heldout.txt');
  t.diagnostic(`right first ${s.first} of ${s.total}, in the first three ${s.topThree}`);
  assert.ok(s.first / s.total >= 0.75 && s.topThree / s.total >= 0.9);
});

test('the AI gets the passages it needs for our test questions, and none for someone in danger', () => {
  for (const { q, must = [], alert, from, open } of QUESTIONS) {
    const question = mend(words, q, find.knows);
    const found = find(question);
    const signs = warningsFor(q, question, 0, found);
    assert.equal(
      signs.some((w) => !w.isEarly),
      Boolean(alert),
      `${q}: "${signs[0]?.t}"`,
    );
    const sent = byPage(passagesToSend(found, signs), passages.P);
    if (from === 'comfort') assert.deepEqual(sent, [], q);
    if (alert || open || (from && from !== 'guide')) continue;
    const text = [...sent, { h: helpLines(found)?.html ?? '' }].map((p) => `${p.t ?? ''} ${plain(p.h)}`).join(' ');
    // What the AI has to work out by itself, such as "past", isn't in the guide's words.
    const missing = must.filter((r) => !r.test(text) && !/past|\^/.test(r.source));
    assert.deepEqual(missing, [], q);
  }
});

test('someone afraid for the baby gets pages about that, never one about growth', () => {
  const pages = (q) => pagesForAlarm(find(q), warnings(q)).map((p) => p.page);
  for (const q of ['is my baby dead', 'no heartbeat'])
    assert.deepEqual(pages(q), ['a-movement', 'a-bleeding', 'a-miscarriage'], q);
  assert.equal(pages('baby stopped moving today')[0], 'a-movement');
  assert.equal(pages('i am 42 weeks and nothing is happening')[0], 'a-overdue');
});

test('when to get help is shown from the closest topic', () => {
  const help = (q) => plain(helpLines(find(q))?.html ?? '');
  assert.match(help('what happens if my baby is breech'), /go to the hospital immediately/);
  assert.match(help('when should i feel the baby move'), /Call right away.*movements slow/);
  assert.equal(help('is it safe to dye my hair'), '');
});

const warnings = (q) => warningsFor(q, mend(words, q, find.knows), 0, find(mend(words, q, find.knows)));

test('frightened questions always say who to call, and everyday ones raise no alarm', () => {
  const wrong = lines('questions-alarm.txt').filter((l) => {
    const [kind, q] = l.split(' | ');
    if (kind === 'danger') return !warnings(q).some((w) => isCrisis(w.id));
    return (kind === 'alarm') !== warnings(q).length > 0;
  });
  assert.deepEqual(wrong, []);
});

test('the alarm fits the question', () => {
  for (const [q, id] of [
    ['is my baby dead', 'loss'],
    ['am i having a miscarriage', 'loss'],
    ['no heartbeat', 'beat'],
    ['is my babby ok', 'unsure'],
    ['i feel hopeless since having the baby', 'self'],
    ['cant stop crying and i dont want to be alive', 'self'],
    ['i took too many pills', 'poison'],
    ['the umbilical cord is hanging out', 'cord'],
    ['my partner hits me', 'abuse'],
    ['my newborn sleeps all the time and wont feed', 'ill'],
  ])
    assert.equal(warnings(q)[0]?.id, id, q);
});

test('next to an alarm, no page is listed that could sound reassuring', () => {
  const pages = topicsWithHelp(find('is my baby dead')).map((x) => x.p.p);
  assert.ok(
    pages.every((p) => p.startsWith('a-') && p !== 'a-after-loss'),
    pages.join(),
  );
});

test('the entry for the very thing comes first, and its raw form only when asked about', () => {
  for (const [q, page] of [
    ['is milk safe', 'safe-milk-yogurt-and-ice-cream'],
    ['raw milk', 'safe-raw-milk'],
    ['is unpasteurized milk ok', 'safe-raw-milk'],
    ['can i take tylenol', 'safe-acetaminophen-tylenol'],
    ['can i take advil', 'safe-ibuprofen-and-naproxen'],
    ['vapes', 'safe-smoking-and-vaping'],
    ['coffe safe?', 'safe-coffee'],
    ['is chese ok', 'safe-hard-and-pasteurized-cheese'],
    ['are e cigs bad', 'safe-smoking-and-vaping'],
    ['breastfeeding hurts', 'a-feeding'],
    ['i cry all the time', 'a-mood'],
    ['baby wont stop crying', 'a-birth-week-1'],
    ['can i eat sushi', 'safe-sushi-and-raw-fish'],
    ['is rare steak ok', 'safe-raw-or-undercooked-meat-and-chicken'],
  ])
    assert.equal(find(mend(words, q, find.knows)).top[0].p.p, page, q);
});
