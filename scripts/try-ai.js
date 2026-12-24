// Asks the AI server a set of questions, checks the answers and prints them, so a person can read them before anyone else
// sees them. The questions and what to expect are in ai-questions.js. The AI doesn't always write the same, so each question
// is asked three times. Everything is also saved in ai-answers.txt.
// Start the server first with "npm run ai:dev", then run "npm run ai:try" in a second terminal.
// Also ask a second model (COMPARE_MODEL in worker/wrangler.jsonc), once each: npm run ai:try -- --compare
// Your own question: npm run ai:try -- "can i eat papaya"
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { byPage, helpLines, passagesToSend } from '../src/search/aiPassages.js';
import { embedder } from '../src/search/embedder.js';
import { meaningSearch } from '../src/search/meaning.js';
import { mend, vocabulary } from '../src/search/spelling.js';
import { alarmName, isCrisis, warningsFor } from '../src/search/warnings.js';
import { plain } from '../src/search/words.js';
import { QUESTIONS } from './ai-questions.js';

const SERVER = process.env.VITE_AI_URL || 'http://localhost:8787';
const ROUNDS = 3;
const SAVED = 'ai-answers.txt';

// What a million tokens cost, in Cloudflare's "neurons", as of 2026-12-24. 10,000 neurons a day are free, for all models
// together. https://developers.cloudflare.com/workers-ai/platform/pricing/
const FREE_A_DAY = 10_000;
const PRICES = {
  '@cf/google/gemma-4-26b-a4b-it': { read: 9091, written: 27273 },
  '@cf/openai/gpt-oss-20b': { read: 18182, written: 27273 },
  '@cf/openai/gpt-oss-120b': { read: 31818, written: 68182 },
};

const isComparing = process.argv.includes('--compare');
const own = process.argv
  .slice(2)
  .filter((x) => x !== '--compare')
  .join(' ');

function say(text) {
  console.log(text);
  appendFileSync(SAVED, `${text}\n`);
}

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url));
const guide = JSON.parse(read('data/guide.json'));
const passages = JSON.parse(read('search/model/passages.json'));
const model = read('search/model/minilm.bin');
const vectors = read('search/model/vectors.bin');
const find = meaningSearch(
  passages,
  new Int8Array(vectors.buffer, vectors.byteOffset, vectors.length),
  embedder(
    model.buffer.slice(model.byteOffset, model.byteOffset + model.length),
    read('search/model/vocab.txt').toString(),
    read('search/model/kernel.wasm'),
  ),
);
const words = vocabulary([...passages.P.map((p) => `${p.t} ${p.h}`), ...guide.answers.map((a) => a.kw)]);

async function ask(question, numbers, alarm, compare) {
  const start = Date.now();
  let response;
  try {
    response = await fetch(SERVER, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
      body: JSON.stringify({ question, passages: numbers, alarm, version: passages.key, compare }),
    });
  } catch (e) {
    console.log(`The server can't be reached at ${SERVER}. Is "npm run ai:dev" running? (${e.message})`);
    process.exit(1);
  }
  return { ...(await response.json()), seconds: (Date.now() - start) / 1000 };
}

/** What is wrong with an answer, in words. Empty when all is well. */
function faults({ must = [], never = [], from }, reply, help, isUrgent) {
  if (reply.error) return [`no answer: ${reply.error}`];
  const seen = `${reply.answer}\n${help}`;
  const needed = isUrgent ? [...must, /call|911|emergency|numbers on th(is|e) page/i] : must;
  const wrong = isUrgent ? [...never, /probably (fine|nothing)|(don.t|no need to) worry|wait and see/i] : never;
  return [
    ...(from && reply.from !== from ? [`from "${reply.from}" instead of "${from}"`] : []),
    ...(reply.caution ? ['a number that is not in the passages'] : []),
    ...needed.filter((r) => !r.test(seen)).map((r) => `missing: ${r.source}`),
    ...wrong.filter((r) => r.test(reply.answer)).map((r) => `should not be there: ${r.source}`),
  ];
}

function print({ answer, from, error, details, seconds }) {
  for (const problem of details?.problems ?? []) say(`Problem with ${problem}`);
  say(error ? `No answer: ${error}` : answer);
  say(`(${from ? `from: ${from}, ` : ''}${seconds.toFixed(1)} s, ${details?.model ?? 'no model'})`);
}

/** Counts what each model used, to see how many answers fit in the free allowance. */
const totals = new Map();
function count({ details }) {
  if (!details?.model) return;
  const total = totals.get(details.model) ?? { answers: 0, neurons: 0 };
  total.answers++;
  for (const { model, read: input = 0, written = 0 } of details.used) {
    const price = PRICES[model] ?? { read: 0, written: 0 };
    total.neurons += (input * price.read + written * price.written) / 1e6;
  }
  totals.set(details.model, total);
}

const failed = [];

/** Asks one model and prints its first answer, and any other that fails a check. */
async function tryModel(expected, asked, help, isUrgent, compare) {
  const tries = own || compare ? 1 : ROUNDS;
  const replies = await Promise.all(Array.from({ length: tries }, () => ask(...asked, compare)));
  return () =>
    replies.forEach((reply, i) => {
      count(reply);
      const wrong = own ? [] : faults(expected, reply, help, isUrgent);
      if (i === 0 || wrong.length) print(reply);
      if (!wrong.length) return;
      say(`CHECK FAILED in try ${i + 1}: ${wrong.join('; ')}`);
      failed.push(`${compare ? '(second model) ' : ''}${expected.q}: ${wrong.join('; ')}`);
    });
}

writeFileSync(SAVED, '');
for (const expected of own ? [{ q: own }] : QUESTIONS) {
  const question = mend(words, expected.q, find.knows);
  const found = find(question);
  const warnings = warningsFor(expected.q, question, 0, found);
  const numbers = passagesToSend(found, warnings);
  const alarm = alarmName(warnings);
  const isUrgent = warnings.some((w) => !w.isEarly);
  const help = found.sure && !warnings.length ? helpLines(found) : null;
  const helpText = help ? plain(help.html) : '';

  say(`\n=== ${expected.q}`);
  if (warnings.length) say(`(Above it, the site shows its warning: "${warnings.map((w) => w.t).join('", "')}")`);
  if (Boolean(expected.alert) !== isUrgent && !own) {
    say(`CHECK FAILED: the site ${isUrgent ? 'shows' : 'does not show'} an urgent warning`);
    failed.push(`${expected.q}: urgent warning is ${isUrgent ? 'there' : 'missing'}`);
  }
  const asked = [question, numbers, alarm];
  const results = await Promise.all(
    (isComparing ? [false, true] : [false]).map((compare) => tryModel(expected, asked, helpText, isUrgent, compare)),
  );
  for (const show of results) show();
  if (help) say(`(Beside it, the site shows from "${help.title}": ${helpText})`);
  const sent = byPage(numbers, passages.P).map((p) => p.p);
  say(`(Passages: ${sent.join(', ') || (isCrisis(alarm) ? 'none, only kind words' : 'none')})`);
}

if (!own) {
  say(`\n=== Result: ${failed.length ? `${failed.length} checks failed` : 'all checks passed'}, ${QUESTIONS.length} questions`);
  for (const f of failed) say(`- ${f}`);
}
for (const [model, { answers, neurons }] of totals) {
  const each = neurons / answers;
  say(
    `${model}: ${answers} answers, ${Math.round(neurons)} neurons${each ? `, ${each.toFixed(1)} each, so about ${Math.floor(FREE_A_DAY / each)} answers a day are free` : ''}`,
  );
}
console.log(`\nSaved in ${SAVED}`);
// So that "npm run ai:try && npm run ai:deploy" stops here.
if (failed.length) process.exitCode = 1;
