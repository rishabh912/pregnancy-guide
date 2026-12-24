import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The browser enforces this: the page can load only its own files, and nothing on it can send data elsewhere.
// The one exception is the AI server, if the site is built with one.
const policy = (ai) =>
  [
    "default-src 'none'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self'",
    "img-src 'self' data:",
    `connect-src 'self' ${ai}`.trim(),
    "manifest-src 'self'",
    "worker-src 'self'",
    "form-action 'none'",
    "base-uri 'none'",
  ].join(';');

const PUBLIC = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

/** Adds the security policy to the page, and writes sw.js, which keeps the page for offline use. */
export default function offline({ aiUrl }) {
  const ai = aiUrl ? new URL(aiUrl).origin : '';
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy(ai) }, injectTo: 'head-prepend' },
    ],
    generateBundle(_, bundle) {
      const hash = createHash('sha256');
      const files = [];
      for (const [name, file] of Object.entries(bundle).sort(([a], [b]) => (a < b ? -1 : 1))) {
        hash.update(name).update(file.type === 'chunk' ? file.code : file.source);
        // The search files are large. The page stores those itself, once someone uses search.
        if (/\.(js|css)$/.test(name)) files.push(name);
      }
      for (const name of PUBLIC) hash.update(readFileSync(new URL(`../public/${name}`, import.meta.url)));
      const worker = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
      hash.update(worker);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: worker
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace("'__FILES__'", ['./', ...files, ...PUBLIC].map((f) => `'${f}'`).join(', ')),
      });
    },
  };
}
