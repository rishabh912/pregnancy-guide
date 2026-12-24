import { urgent } from '../../src/search/urgentSigns.js';
import guide from '../../src/search/model/passages.json' with { type: 'json' };
import { byPage } from '../../src/search/aiPassages.js';
import { check, write } from './answer.js';

export { DailyLimit } from './dailyLimit.js';

const MAX_QUESTION = 300;
const MAX_PASSAGES = 40;
const MAX_PASSAGE_TEXT = 12_000;
const MAX_BYTES = 5000;

// Answers one question from passages of the guide. The page sends only the numbers of the passages, and this Worker looks
// up the text itself, so nobody can use it to run the model on a text of their own.
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    if (!isAllowed(origin, request.url, env)) return reply({ error: 'origin' }, 403);
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply({ error: 'method' }, 405, headers);

    const asked = await readQuestion(request);
    if (!asked) return reply({ error: 'request' }, 400, headers);
    // The site was built from another version of the text, so the numbers would point to the wrong passages.
    if (asked.version !== guide.key) return reply({ error: 'version' }, 409, headers);
    // The page never sends these. Someone who may be in danger gets the page's own warning, not an AI answer.
    if (urgent(asked.question).length) return reply({ error: 'urgent' }, 422, headers);
    if (!(await hasTurnsLeft(request, env))) return reply({ error: 'limit' }, 429, headers);

    const passages = byPage(asked.passages, guide.P);
    const { text, model, isUsedUp, problems } = await firstAnswer(env, asked.question, passages);
    const answer = text === undefined ? undefined : check(text, asked.question, passages);
    // On your own computer the reply also says which model wrote it, what it wrote and what went wrong.
    const details = isLocal(request.url) ? { details: { model, text, problems } } : {};
    if (answer === undefined) return reply({ error: isUsedUp ? 'limit' : 'model', ...details }, isUsedUp ? 429 : 502, headers);
    return reply({ answer, ...details }, 200, headers);
  },
};

/** Asks the first model, and the next one if that fails. Cloudflare retires models now and then. */
async function firstAnswer(env, question, passages) {
  const problems = [];
  for (const model of [env.MODEL, env.BACKUP_MODEL].filter(Boolean)) {
    try {
      return { text: await write(env.AI, model, question, passages), model, problems };
    } catch (e) {
      const isRetired = /\b(5028|410)\b|deprecated/i.test(e.message);
      // Only the model's own message is logged, never the question.
      const problem = `${model}: ${isRetired ? 'Cloudflare has retired this model. Choose another in worker/wrangler.jsonc. ' : ''}${e.message}`;
      console.error('AI model failed.', problem);
      problems.push(problem);
      // The allowance is shared by all models, so another one can't help.
      if (/allocation|neurons|limit|quota|\b(4006|3036|429)\b/i.test(e.message)) return { isUsedUp: true, problems };
    }
  }
  return { problems };
}

const reply = (body, status, headers = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

const isLocal = (url) => URL.canParse(url) && ['localhost', '127.0.0.1'].includes(new URL(url).hostname);

/** While trying it out on your own computer, pages from your own computer may ask too. */
function isAllowed(origin, url, env) {
  const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  return allowed.includes(origin) || (isLocal(url) && isLocal(origin));
}

/** Stops reading as soon as a request is too long, whatever length it claims to have. */
async function readJson(request) {
  const parts = [];
  let size = 0;
  for await (const part of request.body ?? []) {
    size += part.byteLength;
    if (size > MAX_BYTES) return null;
    parts.push(part);
  }
  try {
    return JSON.parse(await new Blob(parts).text());
  } catch {
    return null;
  }
}

/** Returns null unless the request has exactly the expected form. */
async function readQuestion(request) {
  const body = await readJson(request);
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  const passages = body?.passages;
  const isFine =
    question.length > 0 &&
    question.length <= MAX_QUESTION &&
    Array.isArray(passages) &&
    passages.length > 0 &&
    passages.length <= MAX_PASSAGES &&
    new Set(passages).size === passages.length &&
    passages.every((n) => Number.isInteger(n) && guide.P[n]) &&
    passages.reduce((sum, n) => sum + guide.P[n].h.length, 0) <= MAX_PASSAGE_TEXT;
  return isFine ? { question, passages, version: body.version } : null;
}

/** One home gets a whole block of new-style (IPv6) addresses, so those count together by their first half. */
function household(address) {
  if (!address.includes(':')) return address;
  const [start, end = ''] = address.split('::');
  const left = start.split(':');
  const right = end.split(':').filter(Boolean);
  const zeros = address.includes('::') ? Array(Math.max(0, 8 - left.length - right.length)).fill('0') : [];
  return [...left, ...zeros, ...right].slice(0, 4).join(':');
}

async function hasTurnsLeft(request, env) {
  const visitor = request.headers.get('CF-Connecting-IP') ?? 'local';
  const counter = env.DAILY_LIMIT.get(env.DAILY_LIMIT.idFromName('all'));
  return counter.take(household(visitor), Number(env.PER_VISITOR), Number(env.PER_DAY));
}
