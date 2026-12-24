// Runs the small language model all-MiniLM-L6-v2 in the browser, with no network and no other library.
// It turns a sentence into 384 numbers, so that sentences with a similar meaning get similar numbers.
function tokenizer(vocabText) {
  const V = new Map(vocabText.split('\n').map((w, i) => [w, i]));
  const words = (text, max = 96) => {
    const s = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u200b-\u200d\ufeff\ufffd]/g, ' ');
    const out = [101];
    for (const w of s.match(/[\p{L}\p{N}\p{M}]+|[^\s\p{L}\p{N}\p{M}]/gu) || []) {
      const ids = [];
      let a = 0;
      while (a < w.length) {
        let b = w.length,
          id;
        while (b > a && (id = V.get((a ? '##' : '') + w.slice(a, b))) === undefined) b--;
        if (b <= a) break;
        ids.push(id);
        a = b;
      }
      if (a < w.length) out.push(100);
      else out.push(...ids);
      if (out.length >= max - 1) break;
    }
    return [...out.slice(0, max - 1), 102];
  };
  words.knows = (word) => V.has(word);
  return words;
}
// With "kernel" (a small WebAssembly file) the sums run several times faster. Old browsers without it use the JavaScript loop.
export function embedder(buf, vocabText, kernel) {
  const dv = new DataView(buf),
    n = dv.getUint32(0, true),
    H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))),
    base = 4 + n,
    T = {};
  for (const [name, shape, q, at, at2] of H.t) {
    const len = shape.reduce((a, b) => a * b, 1);
    if (!q) {
      T[name] = new Float32Array(buf, base + at, len);
      continue;
    }
    const i8 = new Int8Array(buf, base + at, len),
      sc = new Float32Array(buf, base + at2, shape[0]);
    if (name === 'word' || name === 'pos') {
      T[name] = { i8, sc };
      continue;
    }
    const f = new Float32Array(len),
      c = shape[1];
    for (let r = 0; r < shape[0]; r++) {
      const s = sc[r];
      for (let j = r * c, e = j + c; j < e; j++) f[j] = i8[j] * s;
    }
    T[name] = f;
  }
  let fast = null;
  if (kernel)
    try {
      const X = new WebAssembly.Instance(new WebAssembly.Module(kernel)).exports,
        al = (n) => {
          const p = top;
          top = (top + n * 4 + 15) & ~15;
          return p;
        };
      let top = X.heap();
      const at = {};
      for (const [name] of H.t) if (/^\d[qkvoif]\.[wb]$/.test(name)) at[name] = al(T[name].length);
      const xp = al(96 * H.ff),
        yp = al(96 * H.ff);
      X.memory.grow(Math.ceil((top - X.memory.buffer.byteLength) / 65536) + 1);
      const F = new Float32Array(X.memory.buffer);
      for (const k in at) {
        F.set(T[k], at[k] >> 2);
        T[k] = null;
      }
      fast = (x, L, n, inn, out) => {
        F.set(x, xp >> 2);
        X.linear(xp, L, at[n + '.w'], at[n + '.b'], inn, out, yp);
        return F.slice(yp >> 2, (yp >> 2) + L * out);
      };
    } catch {
      fast = null;
    }
  const D = H.dim,
    N = H.heads,
    K = D / N,
    tok = tokenizer(vocabText);
  function linear(x, L, n, inn, out) {
    if (fast) return fast(x, L, n, inn, out);
    const W = T[n + '.w'],
      B = T[n + '.b'];
    // Four words at a time against each row of weights, which keeps the row in fast memory.
    const y = new Float32Array(L * out),
      M = L - (L % 4);
    for (let o = 0; o < out; o++) {
      const w = o * inn,
        z = B[o];
      for (let t = 0; t < M; t += 4) {
        let p = t * inn,
          q = p + inn,
          r = q + inn,
          s = r + inn,
          a = 0,
          b = 0,
          c = 0,
          d = 0;
        for (let i = w, e = w + inn; i < e; i++) {
          const v = W[i];
          a += x[p++] * v;
          b += x[q++] * v;
          c += x[r++] * v;
          d += x[s++] * v;
        }
        y[t * out + o] = a + z;
        y[(t + 1) * out + o] = b + z;
        y[(t + 2) * out + o] = c + z;
        y[(t + 3) * out + o] = d + z;
      }
      for (let t = M; t < L; t++) {
        let p = t * inn,
          a = 0;
        for (let i = w, e = w + inn; i < e; i++) a += x[p++] * W[i];
        y[t * out + o] = a + z;
      }
    }
    return y;
  }
  function norm(x, L, w, b) {
    for (let t = 0; t < L; t++) {
      const o = t * D;
      let m = 0,
        v = 0;
      for (let i = 0; i < D; i++) m += x[o + i];
      m /= D;
      for (let i = 0; i < D; i++) {
        const d = x[o + i] - m;
        v += d * d;
      }
      v = 1 / Math.sqrt(v / D + 1e-12);
      for (let i = 0; i < D; i++) x[o + i] = (x[o + i] - m) * v * w[i] + b[i];
    }
    return x;
  }
  // GELU through a table: exact to about 1e-4, much faster than erf for every value.
  const G = new Float32Array(16385);
  {
    const erf = (x) => {
      const t = 1 / (1 + 0.3275911 * Math.abs(x)),
        y =
          1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return x < 0 ? -y : y;
    };
    for (let i = 0; i <= 16384; i++) {
      const x = i / 1024 - 8;
      G[i] = x * 0.5 * (1 + erf(x / Math.SQRT2));
    }
  }
  const gelu = (x) => (x >= 8 ? x : x <= -8 ? 0 : G[((x + 8) * 1024 + 0.5) | 0]);
  const embed = (text) => {
    const ids = tok(text),
      L = ids.length;
    let x = new Float32Array(L * D);
    for (let t = 0; t < L; t++) {
      const w = ids[t] * D,
        p = t * D,
        sw = T.word.sc[ids[t]],
        sp = T.pos.sc[t];
      for (let i = 0; i < D; i++) x[p + i] = T.word.i8[w + i] * sw + T.pos.i8[p + i] * sp + T.type[i];
    }
    norm(x, L, T['ln.w'], T['ln.b']);
    for (let l = 0; l < H.layers; l++) {
      const q = linear(x, L, l + 'q', D, D),
        k = linear(x, L, l + 'k', D, D),
        v = linear(x, L, l + 'v', D, D),
        c = new Float32Array(L * D),
        a = new Float32Array(L);
      for (let h = 0; h < N; h++)
        for (let t = 0; t < L; t++) {
          const qo = t * D + h * K;
          let mx = -1e9,
            s = 0;
          for (let u = 0; u < L; u++) {
            const ko = u * D + h * K;
            let d = 0;
            for (let i = 0; i < K; i++) d += q[qo + i] * k[ko + i];
            a[u] = d / Math.sqrt(K);
            if (a[u] > mx) mx = a[u];
          }
          for (let u = 0; u < L; u++) s += a[u] = Math.exp(a[u] - mx);
          for (let u = 0; u < L; u++) {
            const w = a[u] / s,
              vo = u * D + h * K;
            for (let i = 0; i < K; i++) c[qo + i] += w * v[vo + i];
          }
        }
      const o = linear(c, L, l + 'o', D, D);
      for (let i = 0; i < o.length; i++) x[i] += o[i];
      norm(x, L, T[l + 'n1.w'], T[l + 'n1.b']);
      const f = linear(x, L, l + 'i', D, H.ff);
      for (let i = 0; i < f.length; i++) f[i] = gelu(f[i]);
      const g = linear(f, L, l + 'f', H.ff, D);
      for (let i = 0; i < g.length; i++) x[i] += g[i];
      norm(x, L, T[l + 'n2.w'], T[l + 'n2.b']);
    }
    const y = new Float32Array(D);
    for (let t = 0; t < L; t++) for (let i = 0; i < D; i++) y[i] += x[t * D + i];
    let s = 0;
    for (let i = 0; i < D; i++) s += y[i] * y[i];
    s = 1 / Math.sqrt(s);
    for (let i = 0; i < D; i++) y[i] *= s;
    return y;
  };
  embed.knows = tok.knows; // whether a word is an ordinary one, so that the spelling isn't "mended"
  return embed;
}
