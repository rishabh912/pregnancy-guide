import { near } from './words.js';

// Spelling by sound: "constipashun" and "constipation" come out the same.
const sound = (w) =>
  w
    .replace(/(sh|ci|ti|si|ssi)[ou]n/g, 'tion')
    .replace(/ph/g, 'f')
    .replace(/rrh|rh/g, 'r')
    .replace(/ck/g, 'k')
    .replace(/[ea]e|ea/g, 'e')
    .replace(/(.)\1+/g, '$1');

function apart(a, b) {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = n;
  }
  return p[b.length];
}

// Mends typing slips in words the guide never uses, so "hartbeat" finds "heartbeat".
// "knows" tells whether a word that isn't in the guide is still a real one, such as "stopped".
export function mend(vocab, query, knows = null) {
  let ch = false;
  const out = query
    .split(/(\s+)/)
    .map((w) => {
      const c = w
        .toLowerCase()
        .replace(/[’']/g, '')
        .replace(/[^a-z]/g, '');
      // Without that knowledge, a short word is too likely to be a real one.
      if (c.length < (knows ? 5 : 6) || vocab.has(c) || knows?.(c)) return w;
      let b = null,
        f = 0;
      // "cooks" is only another form of a known word, but "spoting" is a slip: the guide has the same form with a doubled letter.
      if (['s', 'es', 'ed', 'd', 'ing', 'ly', 'er'].some((e) => c.endsWith(e) && vocab.has(c.slice(0, -e.length)))) {
        const v = c.replace(/([b-df-hj-np-tv-z])(ing|ed|er)$/, '$1$1$2');
        if (v === c || !vocab.has(v)) return w;
        ch = true;
        return v;
      }
      // One slip away. A word that sounds the same wins, so "chese" is "cheese" and not "chest". Then the more common word.
      const common = ([v, n]) => (sound(v) === sound(c) ? 1e6 : 0) + n;
      for (const entry of vocab)
        if (common(entry) > f && near(c, entry[0]) && entry[0].length >= c.length - 1) {
          b = entry[0];
          f = common(entry);
        }
      if (!b) {
        const k = sound(c);
        let e0 = 3;
        for (const [v, n] of vocab) {
          if (v[0] !== c[0] || v.length < 6 || Math.abs(v.length - c.length) > 3) continue;
          const e = apart(k, sound(v));
          if (e <= (k.length > 8 ? 2 : k.length > 5 ? 1 : 0) && (e < e0 || (e === e0 && n > f))) {
            b = v;
            f = n;
            e0 = e;
          }
        }
      }
      if (!b) return w;
      ch = true;
      return b;
    })
    .join('');
  return ch ? out : query;
}

export function vocabulary(texts) {
  const v = new Map();
  for (const t of texts)
    for (const w of t
      .toLowerCase()
      .replace(/<[^>]+>/g, ' ')
      .replace(/[’']/g, '')
      .split(/[^a-z]+/))
      if (w.length > 2) v.set(w, (v.get(w) || 0) + 1);
  return v;
}
