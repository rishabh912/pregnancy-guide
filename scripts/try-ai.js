// Asks the AI server a set of questions, checks the answers and prints them, so a person can read them before anyone else
// sees them. The questions and what to expect are in ai-questions.js. The AI doesn't always write the same, so each question
// is asked three times.
// Start the server first with "npm run ai:dev", then run "npm run ai:try" in a second terminal.
// Your own question: npm run ai:try -- "can i eat papaya"
import { readFileSync } from 'node:fs';
import { byPage, helpLines, passagesForAi } from '../src/search/aiPassages.js';
import { embedder } from '../src/search/embedder.js';
import { meaningSearch } from '../src/search/meaning.js';
import { mend, vocabulary } from '../src/search/spelling.js';
import { warningsFor } from '../src/search/warnings.js';
import { plain } from '../src/search/words.js';
import { QUESTIONS } from './ai-questions.js';

const SERVER = process.env.VITE_AI_URL || 'http://localhost:8787';
const ROUNDS = 3;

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

async function ask(question, numbers) {
  const start = Date.now();
  let response;
  try {
    response = await fetch(SERVER, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
      body: JSON.stringify({ question, passages: numbers, version: passages.key }),
    });
  } catch (e) {
    console.log(`The server can't be reached at ${SERVER}. Is "npm run ai:dev" running? (${e.message})`);
    process.exit(1);
  }
  return { ...(await response.json()), seconds: (Date.now() - start) / 1000 };
}

/** What is wrong with an answer, in words. Empty when all is well. */
function faults({ must = [], never = [], no }, { answer, error }, help) {
  if (error) return [`no answer: ${error}`];
  if (no) return answer ? ['the guide does not answer this, but the AI did'] : [];
  if (!answer) return ['not shown to readers'];
  const seen = `${answer}\n${help}`;
  return [
    ...must.filter((r) => !r.test(seen)).map((r) => `missing: ${r.source}`),
    ...never.filter((r) => r.test(answer)).map((r) => `should not be there: ${r.source}`),
  ];
}

function print({ answer, error, details, seconds }) {
  for (const problem of details?.problems ?? []) console.log(`Problem with ${problem}`);
  if (error) console.log(`No answer: ${error}`);
  else if (answer) console.log(answer);
  else console.log(`(Not shown to readers: not in the guide, or it failed a check. The AI wrote:)\n${details?.text ?? ''}`);
  console.log(`(${seconds.toFixed(1)} s, ${details?.model ?? 'no model'})`);
}

const own = process.argv.slice(2).join(' ');
const failed = [];
for (const expected of own ? [{ q: own }] : QUESTIONS) {
  const { q } = expected;
  console.log(`\n=== ${q}`);
  const question = mend(words, q);
  const found = find(question);
  const [warning] = warningsFor(q, question, 0, found);
  if (warning || !found.near) {
    console.log(warning ? `(The site shows its own warning: "${warning.t}". Not sent to the AI.)` : '(Nothing close. Not sent.)');
    if (!own && !expected.alert && !expected.no) failed.push(`${q}: not sent to the AI`);
    continue;
  }
  const numbers = passagesForAi(found);
  const help = found.sure ? helpLines(found) : null;
  const helpText = help ? plain(help.html) : '';
  const rounds = await Promise.all(Array.from({ length: own ? 1 : ROUNDS }, () => ask(question, numbers)));
  const wrong = rounds.map((r) =>
    expected.alert ? ['the site should have shown its own warning'] : faults(expected, r, helpText),
  );
  print(rounds[0]);
  if (help) console.log(`(Beside it, the site shows from "${help.title}": ${helpText})`);
  console.log(
    `(Passages: ${byPage(numbers, passages.P)
      .map((p) => p.p)
      .join(', ')})`,
  );
  rounds.forEach((round, i) => {
    if (!wrong[i].length) return;
    failed.push(`${q}: ${wrong[i].join('; ')}`);
    console.log(`CHECK FAILED in try ${i + 1}: ${wrong[i].join('; ')}`);
    if (i) print(round);
  });
}
if (!own) {
  console.log(
    `\n=== Result: ${failed.length ? `${failed.length} checks failed` : 'all checks passed'}, ${QUESTIONS.length} questions`,
  );
  for (const f of failed) console.log(`- ${f}`);
}
