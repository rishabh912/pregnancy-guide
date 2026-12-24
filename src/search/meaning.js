import { RISKY } from '../lib/safety.js';
import { norm, plain, stem, STOP, SYN, toks, weekAsked } from './words.js';

// The search database: every sentence of the guide as a list of 384 numbers, held in memory.
// A question becomes numbers the same way, and the closest sentences win. Nothing is written by the app: it only shows the guide's own words.
const squash = (h) => plain(h).replace(/\s/g, '');
const LAY = {
  bp: 'blood pressure',
  advil: 'ibuprofen',
  motrin: 'ibuprofen',
  nurofen: 'ibuprofen',
  aleve: 'naproxen',
  tylenol: 'acetaminophen',
  panadol: 'acetaminophen',
  paracetamol: 'acetaminophen',
  wine: 'alcohol',
  beer: 'alcohol',
  champagne: 'alcohol',
  vodka: 'alcohol',
  cocktail: 'alcohol',
  whiskey: 'alcohol',
  sushi: 'raw fish',
  sashimi: 'raw fish',
  weed: 'marijuana',
  cannabis: 'marijuana',
  vape: 'smoking',
  vaping: 'smoking',
  cigarette: 'smoking',
  cigarettes: 'smoking',
  piles: 'hemorrhoids',
  gender: 'sex',
  obgyn: 'doctor',
};
const LAY_ = new Set(Object.keys(LAY));
// The page for bereaved parents only shows when the question speaks of a loss, never to someone who is just sad or worried.
const LOSS = /\b(los[est]\w*|died|dead|death|dying|stillb\w*|miscarr\w*|griev\w*|grief|gone|no heartbeat|angel)\b/i;
const ASKS =
  /\?\s*$|^(when|what|which|who|why|how|is|are|can|could|should|do|does|did|will|would|in which|at what|until when|until|best)\b/i;
const ASKS_IF_SAFE =
  /\b(can|could|may|should) i (still )?(eat|drink|have|take|use|try|do)\b|\b(safe|ok|okay|allowed|fine|harmful|bad)\b/;
// brain: {P: passages, U: [passage number, sentence], X: ids of the urgent examples, "none" for harmless ones}, vec: Int8Array, embed: text -> numbers
export function meaningSearch(brain, vec, embed) {
  const { P, U, X } = brain,
    Q = 384,
    sets = P.map((p) => new Set(toks(p.t + ' ' + (p.s || '') + ' ' + (p.kw || '') + ' ' + plain(p.h)))),
    names = P.map((p) => new Set(toks(p.t + ' ' + (p.kw || '')))),
    df = new Map(),
    words = new Set();
  sets.forEach((s) => s.forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  P.forEach((p) =>
    norm(p.t + ' ' + (p.kw || '') + ' ' + p.h)
      .split(' ')
      .forEach((w) => words.add(w)),
  );
  const idf = (w) => Math.log(1 + P.length / (df.get(w) || 0.5)),
    dot = (v, u) => {
      let s = 0;
      const o = u * Q;
      for (let i = 0; i < Q; i++) s += v[i] * vec[o + i];
      return s / 254;
    };
  const memo = new Map(),
    full = P.map((p) => squash(p.h));
  // The sentence to show and mark: the closest one that is neither the page title nor the whole passage.
  const line = (x, n) => {
    const y = x.all
      .filter((z) => {
        const t = squash(U[z[1]][1]);
        return t !== full[n] && t !== squash(P[n].t) && t !== squash(`${P[n].t} ${P[n].kw}`) && t.length > 24;
      })
      .sort((a, b) => b[0] - a[0])[0];
    return y ? U[y[1]][1] : plain(P[n].h);
  };
  const closestExample = (v) => {
    let id = null,
      um = 0;
    X.forEach((x, i) => {
      // When two are about as close, thoughts of self-harm come first.
      const s = dot(v, U.length + i) + (x === 'self' ? 0.04 : 0);
      if (s > um) {
        um = s;
        id = x;
      }
    });
    return { id, um };
  };
  // Each part of a longer question is also read by itself, so that "I can't stop crying and I don't want to live" isn't
  // taken for its harmless half. A question ("when does…") needs a much closer match than a statement ("my calf is hot").
  const warningSign = (query, v) => {
    const parts = query.split(/[,.;!]|\b(?:and|but|because|or)\b/i).filter((p) => p.trim().split(/\s+/).length > 2);
    const all = [closestExample(v), ...(parts.length > 1 ? parts.map((p) => closestExample(embed(p))) : [])];
    const least = (id) => (ASKS.test(query.trim()) ? 0.72 : id === 'self' ? 0.52 : 0.57);
    const sign = all.find((x) => x.id !== 'none' && x.um >= least(x.id));
    return { urgent: sign?.id ?? null, um: all[0].um };
  };
  const find = (query) => {
    if (memo.has(query)) return memo.get(query);
    const lay = norm(query)
        .split(' ')
        .map((w) => LAY[w] ?? LAY[stem(w)])
        .filter(Boolean),
      q = query + (lay.length ? ' (' + lay.join(', ') + ')' : '');
    const v = embed(q),
      wn = weekAsked(query),
      ws = [...new Set(toks(q))],
      asksIfSafe = ASKS_IF_SAFE.test(norm(query)),
      risky = RISKY.test(norm(q)),
      all = ws.reduce((a, w) => a + idf(w), 0) || 1,
      S = new Array(P.length).fill(null);
    for (let u = 0; u < U.length; u++) {
      const n = U[u][0],
        s = dot(v, u);
      if (!S[n]) S[n] = { s, u, all: [] };
      else if (s > S[n].s) {
        S[n].s = s;
        S[n].u = u;
      }
      S[n].all.push([s, u]);
    }
    // "Can I take…" is answered best by the entry for that very thing. An entry about the raw or unsafe form of a food
    // stands back unless the question is about that form, so that "is milk safe" isn't answered with raw milk.
    const safeBonus = (p, n) =>
      !p.p.startsWith('safe-')
        ? 0
        : (asksIfSafe && ws.some((w) => names[n].has(w)) ? 0.1 : 0) - (!risky && RISKY.test(norm(p.t)) ? 0.2 : 0);
    const r = S.map((x, n) => {
      const p = P[n];
      let hit = 0;
      for (const w of ws) if (sets[n].has(w)) hit += idf(w);
      return {
        p,
        n,
        sim: x.s,
        s:
          x.s +
          (0.2 * hit) / all +
          (p.k === 'week' ? 0 : 0.04) -
          (p.warn ? 0.05 : 0) +
          safeBonus(p, n) +
          (wn && ((D) => wn >= D[0] && wn <= D[1])(p.w || [0, 0]) ? 0.15 : 0),
        best: line(x, n),
        near: x.all.filter((y) => y[0] > x.s - 0.06).map((y) => U[y[1]][1]),
      };
    }).sort((a, b) => b.s - a.s);
    const loss = LOSS.test(query),
      seen = new Set(),
      top = r.filter((x) => (loss || x.p.p !== 'a-after-loss') && !seen.has(x.p.p) && seen.add(x.p.p)).slice(0, 8);
    const { urgent, um } = warningSign(query, v);
    // Words the guide never uses, such as the name of a medicine it doesn't cover.
    const unknown = lay.length
      ? []
      : norm(query)
          .split(' ')
          .filter(
            (w) =>
              w.length > 3 && /^[a-z]+$/.test(w) && !STOP.has(w) && !SYN[w] && !LAY_.has(w) && !words.has(w) && !df.has(stem(w)),
          );
    const out = {
      version: brain.key,
      top,
      all: P,
      urgent,
      um,
      unknown,
      sure: top[0].s >= (unknown.length ? 0.62 : 0.5),
      near: top[0].s >= 0.42,
    };
    memo.set(query, out);
    return out;
  };
  find.knows = embed.knows;
  return find;
}
