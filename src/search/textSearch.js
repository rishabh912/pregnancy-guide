import { near, toks } from './words.js';

// Full-text search over every paragraph of every page. Rare words count for more.
export function buildText(pages) {
  const u = [],
    df = new Map();
  for (const p of pages)
    for (const b of p.blocks) {
      const t = b
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim();
      if (t.split(' ').length < 5) continue;
      const s = new Set(toks(t));
      u.push({ p, t, s });
      for (const w of s) df.set(w, (df.get(w) || 0) + 1);
    }
  return { u, df, n: u.length };
}

export function searchText(ix, query, max = 8) {
  const t = [...new Set(toks(query))];
  if (!t.length) return [];
  const exp = t.map((w) => (ix.df.has(w) ? [w] : [...ix.df.keys()].filter((x) => near(w, x))));
  if (exp.some((e) => !e.length) && exp.filter((e) => e.length).length < exp.length / 2) return [];
  const idf = (w) => Math.log(1 + ix.n / (ix.df.get(w) || 1)),
    all = exp.reduce((a, e) => a + (e.length ? idf(e[0]) : Math.log(1 + ix.n)), 0);
  const best = new Map();
  for (const x of ix.u) {
    let s = 0;
    for (const e of exp) {
      const h = e.find((w) => x.s.has(w));
      if (h) s += idf(h);
    }
    const cov = s / all;
    if (cov < 0.6) continue;
    s += x.p.boost || 0;
    const o = best.get(x.p.id);
    if (!o || s > o.s) best.set(x.p.id, { p: x.p, t: x.t, s, cov, n: t.length });
  }
  return [...best.values()].sort((a, b) => b.s - a.s).slice(0, max);
}
