import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fakeAi, fakeLimit } from './fakeWorker.js';
import { passages as guide } from './guide.js';

// Stands in for the module that Cloudflare's own runtime provides.
const durableObject = 'data:text/javascript,export class DurableObject{constructor(ctx){this.ctx=ctx}}';
registerHooks({
  resolve: (name, context, next) =>
    name === 'cloudflare:workers' ? { url: durableObject, shortCircuit: true } : next(name, context),
});
const { check, PROMPT } = await import('../../worker/src/answer.js');
const { default: worker, DailyLimit } = await import('../../worker/src/index.js');

const wine = guide.P.findIndex((p) => /no known safe amount/i.test(p.h));
const passages = [guide.P[wine]];

test('an answer is kept only when it names its passages and adds no numbers', () => {
  const kept = (text, question = 'can i drink wine') => check(text, question, passages) !== null;
  assert.ok(kept('There is no known safe amount of alcohol. [1]'));
  assert.ok(kept('At 20 weeks there is still no known safe amount. [1]', 'wine at 20 weeks'));
  assert.ok(!kept('There is no known safe amount.'), 'names no passage');
  assert.ok(!kept('There is no known safe amount. [2]'), 'names a passage it did not get');
  assert.ok(!kept('Up to 175 ml a week is fine. [1]'), 'made-up number');
  assert.ok(!kept('NOT IN GUIDE'));
  assert.ok(!kept('[NOT IN GUIDE].'));
  const added = '- Avoid alcohol [1].\n\nA doctor or midwife can judge your specific case [NOT IN GUIDE].';
  assert.equal(check(added, '', passages), '- Avoid alcohol [1].', 'a stray mark does not hide a good answer');
  assert.ok(!kept('<think>Let me see [1]'), 'unfinished thoughts');
  assert.equal(check('<think>hm 99</think>\n**None** is safe. [1, 1]', '', passages), 'None is safe. [1][1]');
});

const SITE = 'https://rishabh912.github.io';
const good = { question: 'can i have wine', passages: [wine], version: guide.key };

async function send(
  body,
  {
    ai = fakeAi('No known safe amount. [1]'),
    origin = SITE,
    method = 'POST',
    left = 5,
    at = 'https://ai.example.workers.dev/',
  } = {},
) {
  const request = new Request(at, {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
  const env = {
    AI: ai,
    MODEL: '@cf/google/gemma-test',
    BACKUP_MODEL: '@cf/openai/gpt-oss-test',
    ALLOWED_ORIGINS: SITE,
    PER_VISITOR: '20',
    PER_DAY: '400',
    DAILY_LIMIT: fakeLimit(left),
  };
  const response = await worker.fetch(request, env);
  return { status: response.status, headers: response.headers, body: response.status === 204 ? null : await response.json(), ai };
}

test('a question is answered from the text of the guide, with our own instructions', async () => {
  const { status, body, headers, ai } = await send(good);
  assert.deepEqual([status, body], [200, { answer: 'No known safe amount. [1]' }]);
  assert.equal(headers.get('Access-Control-Allow-Origin'), SITE);
  const [{ messages, chat_template_kwargs }] = ai.asked;
  assert.deepEqual(chat_template_kwargs, { enable_thinking: false });
  assert.equal(messages[0].content, PROMPT);
  assert.match(messages[1].content, /no known safe amount[\s\S]*Question: can i have wine/i);
});

test('a retired model is named, and the backup model answers', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const ai = fakeAi((model) =>
    model.includes('gemma') ? Error('5028: was deprecated on 2026-11-20') : 'No known safe amount. [1]',
  );
  const { status, body } = await send(good, { ai });
  assert.deepEqual([status, body], [200, { answer: 'No known safe amount. [1]' }], 'visitors get no details');
  assert.equal(ai.asked[1].reasoning_effort, 'low');
  assert.match(log.mock.calls[0].arguments.join(' '), /gemma-test: Cloudflare has retired this model/);

  const local = await send(good, { ai, at: 'http://localhost:8787/', origin: 'http://localhost' });
  assert.equal(local.body.details.model, '@cf/openai/gpt-oss-test');
  assert.match(local.body.details.problems[0], /5028/);
});

test('models that answer in the other form are understood too', async (t) => {
  t.mock.method(console, 'error', () => {});
  const ai = fakeAi({ choices: [{ message: { content: 'No known safe amount. [1]' }, finish_reason: 'stop' }] });
  assert.equal((await send(good, { ai })).status, 200);
  const cut = fakeAi({ choices: [{ message: { content: 'No known safe [1]' }, finish_reason: 'length' }] });
  assert.equal((await send(good, { ai: cut })).status, 502);
});

test('nothing reaches the model unless the request is as expected', async () => {
  const refused = [
    [403, good, { origin: 'https://other.example' }],
    [403, good, { origin: 'http://localhost:5173' }],
    [405, null, { method: 'GET' }],
    [400, { ...good, question: '' }],
    [400, { ...good, question: 'x'.repeat(301) }],
    [400, { ...good, passages: [] }],
    [400, { ...good, passages: [1e9] }],
    [400, { ...good, passages: ['my own text'] }],
    [400, { ...good, passages: [wine, wine] }],
    [400, { ...good, padding: 'x'.repeat(6000) }],
    [400, { ...good, passages: Array.from({ length: 41 }, (_, i) => i) }],
    [409, { ...good, version: 'old' }],
    [422, { ...good, question: 'i am bleeding, can i have wine' }],
    [422, { ...good, question: 'i want to die' }],
    [429, good, { left: 0 }],
  ];
  for (const [status, body, options] of refused) {
    const got = await send(body, options);
    assert.equal(got.status, status, JSON.stringify([body, options]).slice(0, 150));
    assert.equal(got.ai.asked.length, 0);
  }
  assert.equal((await send(null, { method: 'OPTIONS' })).status, 204);
});

test('problems with the model are told apart', async (t) => {
  t.mock.method(console, 'error', () => {});
  const used = await send(good, { ai: fakeAi(Error('4006: you have used up your daily free allocation of 10,000 neurons')) });
  assert.deepEqual([used.status, used.body.error, used.ai.asked.length], [429, 'limit', 1]);
  const broken = await send(good, { ai: fakeAi(Error('something else')) });
  assert.deepEqual([broken.status, broken.body.error], [502, 'model']);
});

test('the daily limit counts each visitor, and starts again the next day', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-23T12:00:00Z') });
  const data = new Map();
  const storage = {
    get: async (k) => data.get(k),
    put: async (k, v) => Object.entries(typeof k === 'object' ? k : { [k]: v }).forEach(([a, b]) => data.set(a, b)),
    deleteAll: async () => data.clear(),
  };
  const limit = new DailyLimit({ storage, blockConcurrencyWhile: (f) => f() });
  assert.deepEqual(
    [await limit.take('1.2.3.4', 2, 99), await limit.take('1.2.3.4', 2, 99), await limit.take('1.2.3.4', 2, 99)],
    [true, true, false],
  );
  assert.equal(await limit.take('5.6.7.8', 2, 99), true);
  assert.doesNotMatch(JSON.stringify([...data]), /1\.2\.3\.4/, 'addresses are not stored');
  t.mock.timers.setTime(new Date('2026-12-24T00:01:00Z').getTime());
  assert.equal(await limit.take('1.2.3.4', 2, 99), true);
  assert.equal(data.size, 3, 'yesterday is dropped');
  assert.deepEqual([await limit.take('5.6.7.8', 9, 2), await limit.take('9.9.9.9', 9, 2)], [true, false], 'limit for everyone');
  assert.equal(await limit.take('8.8.8.8', NaN, 9), false, 'a missing limit is no free pass');
});
