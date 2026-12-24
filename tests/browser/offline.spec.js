import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
import { expect, test } from './helpers.js';

test.use({ serviceWorkers: 'allow' });

test('first visit, offline use and an update', async ({ site, page, context }) => {
  // A copy of the site, so that the test can publish a new version of it.
  const dir = mkdtempSync(join(tmpdir(), 'guide-'));
  cpSync('dist', dir, { recursive: true });
  const server = await preview({ configFile: false, base: '/guide/', build: { outDir: dir }, preview: { port: 0 } });
  const { port } = server.httpServer.address();
  const url = `http://localhost:${port}/guide/`;
  let asked = [];
  server.httpServer.prependListener('request', (r) => asked.push(r.url));

  await page.goto(url);
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.waitForTimeout(1200);
  expect(
    asked.filter((u) => u.endsWith('.bin')),
    'reading alone does not fetch the search model',
  ).toEqual([]);
  expect(asked.filter((u) => !u.startsWith('/guide/'))).toEqual([]);

  // Warnings don't wait for the model.
  let release;
  const held = new Promise((r) => (release = r));
  await page.route('**/minilm*.bin', (r) => held.then(() => r.continue()));
  await site.go('library');
  await site.search.fill('baby is not moving much today');
  await site.search.press('Enter');
  await expect(page.getByRole('alert')).toContainText('urgent warning sign');
  await expect(page.getByRole('status')).toBeVisible();
  release();
  await expect(page.getByRole('status')).toHaveCount(0, { timeout: 20_000 });
  await page.unroute('**/minilm*.bin');
  await site.ask('how big is my baby at 20 weeks');
  await expect(site.main).toContainText('26 cm');

  await context.setOffline(true);
  await page.goto(`${url}#week-20`);
  await page.reload();
  await expect(page.locator('main h1')).toHaveText('Week 20');
  await site.go('library');
  await site.ask('can i have a glass of wine');
  await expect(page.locator('.ans')).toContainText('no known safe amount');

  await context.setOffline(false);
  asked = [];
  const index = join(dir, 'index.html');
  writeFileSync(index, readFileSync(index, 'utf8').replace('<title>Pregnancy Guide', '<title>New version'));
  const worker = join(dir, 'sw.js');
  writeFileSync(worker, readFileSync(worker, 'utf8').replace(/VERSION = '\w+'/, "VERSION = 'next'"));
  await page.reload();
  await expect.poll(() => page.evaluate(() => caches.keys()).then((k) => k.sort())).toEqual(['guide-files', 'guide-pages-next']);
  await page.reload();
  await expect(page).toHaveTitle('New version');
  expect(
    asked.filter((u) => u.endsWith('.bin')),
    'an update does not fetch the model again',
  ).toEqual([]);
  await server.close();
});

test('the page cannot send anything to another site', async ({ page }) => {
  await page.goto('./');
  const blocked = await page.evaluate(() => fetch('https://example.com').then(() => false, () => true)); // prettier-ignore
  expect(blocked).toBe(true);
});
