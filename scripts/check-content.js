import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Stops a build when the text in content/ was changed but "npm run content" was not run, because the site would then
// still show the old text. With --save, which "npm run content" uses, it records that the text has been taken over.
const root = fileURLToPath(new URL('..', import.meta.url));
const record = new URL('../src/data/content-hash.txt', import.meta.url);

const hash = createHash('sha256');
for (const file of globSync('content/**/*.{md,html,json,txt}', { cwd: root }).sort())
  hash.update(readFileSync(root + file, 'utf8').replaceAll('\r\n', '\n'));
const current = hash.digest('hex');

if (process.argv.includes('--save')) {
  writeFileSync(record, `${current}\n`);
} else if (readFileSync(record, 'utf8').trim() !== current) {
  console.error('\nThe text in content/ has changed. Run "npm run content" first, then build again.\n');
  process.exit(1);
}
