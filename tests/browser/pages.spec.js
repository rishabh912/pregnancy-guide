import { expect, fromToday, guide, test } from './helpers.js';

const answers = new Set(guide.answers.map((a) => a.id));

/** Everything that can break on a long page. */
const inspect = () => {
  const all = (s) => [...document.querySelectorAll(s)];
  const ids = all('[id]').map((e) => e.id);
  return {
    listed: all('.src li').length,
    highest: Math.max(0, ...all('main [data-n]').map((e) => Number(e.dataset.n))),
    unnumbered: all('main sup').filter((e) => !e.textContent).length,
    links: all('main a[href^="#a-"]').map((a) => a.getAttribute('href').slice(3)),
    sameTab: all('main a[href^=http]').filter((a) => a.target !== '_blank').length,
    repeatedIds: ids.filter((id, i) => ids.indexOf(id) !== i),
    words: document.querySelector('main').innerText.split(/\s+/).length,
    cards: all('.card').length,
    emptyCards: all('.card').filter((c) => c.innerText.trim().length < 12).length,
    toons: all('.toon').length,
  };
};

async function checkPage(site, name) {
  await site.go(name);
  await site.check(name);
  const p = await site.page.evaluate(inspect);
  expect(p.listed, `${name}: every number has its source`).toBe(p.highest);
  expect(
    p.links.filter((id) => !answers.has(id) && id !== 'z'),
    `${name}: dead links`,
  ).toEqual([]);
  expect(p, name).toMatchObject({ unnumbered: 0, sameTab: 0, repeatedIds: [], emptyCards: 0 });
  return p;
}

test('every week is a full article with five cards', async ({ site }) => {
  await site.open();
  for (const { from } of guide.weeks) {
    await site.go(`week-${from}`);
    if (from > 1) await site.page.getByRole('button', { name: 'Open all' }).click();
    const p = await checkPage(site, `week-${from}`);
    expect(p.words, `week ${from}`).toBeGreaterThan(1900);
    expect(p.listed, `week ${from}`).toBeGreaterThanOrEqual(6);
    expect([p.cards, p.toons], `week ${from}`).toEqual([5, 4]);
    await expect(site.page.locator('.asof')).toHaveCount(1);
  }
});

test('topics from the week before are folded, and the contents list opens them', async ({ site, page }) => {
  await site.open({}, 'week-20');
  const topic = page.locator('details.fold', { has: page.getByRole('heading', { name: 'Feeling your baby move' }) });
  await expect(topic).not.toHaveAttribute('open');
  await page.getByText(/^On this page/).click();
  await page.locator('.toc').getByRole('button', { name: 'Feeling your baby move' }).click();
  await expect(topic).toHaveAttribute('open', '');
  await expect(topic.getByRole('heading')).toBeInViewport();
  await site.go('week-21');
  await expect(page.locator('details.fold[open]')).toHaveCount(0);
  await site.go('week-1');
  await expect(page.locator('details.fold')).toHaveCount(0);
});

test('two weeks past the due date the home page points to week 42', async ({ site, page }) => {
  const due = new Date(Date.now() - 15 * 864e5).toISOString().slice(0, 10);
  await site.open({ stage: 'pregnant', date: due }, 'home');
  await page.getByRole('link', { name: 'Read this week' }).click();
  await expect(page).toHaveURL(/#week-42$/);
});

for (const view of ['cards', 'page'])
  test(`every topic page, shown as ${view}`, async ({ site }) => {
    await site.open({ view });
    for (const id of answers) {
      await checkPage(site, `a-${id}`);
      await expect(site.page.locator('.asof')).toHaveCount(1);
    }
  });

test('every page says that it is not medically reviewed', async ({ site, page }) => {
  await page.goto('./');
  const notice = page.getByRole('note').filter({ hasText: 'Not medically reviewed' });
  await expect(notice).toBeVisible(); // also on the first visit
  await site.open();
  for (const name of ['home', 'week-20', 'a-movement', 'library', 'safe', 'search', 'urgent-signs', 'logs', 'about']) {
    await site.go(name);
    await expect(notice, name).toBeInViewport();
  }
});

test('lists and unknown addresses', async ({ site }) => {
  await site.open();
  for (const name of ['a-z', 'library', 's-symptom', 's-myth', 's-nope', 'a-nope', 'week-99', 'constructor', 'about', 'weeks'])
    await checkPage(site, name);
});

test('no cartoons on pages about loss, or a bump after birth', async ({ site, page }) => {
  await site.open();
  for (const id of ['miscarriage', 'after-loss', 'preeclampsia', 'mood']) {
    await site.go(`a-${id}`);
    await expect(page.locator('.toon')).toHaveCount(0);
  }
  for (const name of ['a-birth-week-2', 'a-feeding', 'a-folic-acid', 'week-6']) {
    await site.go(name);
    await expect(page.locator('.toon ellipse[rx="33"]')).toHaveCount(0);
  }
});

test('contents and source numbers lead to their place', async ({ site, page }) => {
  await site.open({}, 'week-6');
  await page.locator('.toc summary').click();
  await page.locator('.toc').getByRole('button', { name: 'Sources' }).click();
  await expect(page.getByRole('heading', { name: 'Sources' })).toBeInViewport();
  await page.locator('.lead [data-n]').first().click();
  await expect(page.locator('.src .on')).toBeInViewport();
  await expect(page.locator('.src .on')).toHaveCount(1);
});

test('going back returns to the same place in the text', async ({ site, page }) => {
  await site.open({}, 'week-20');
  await page.getByRole('button', { name: 'Open all' }).click();
  const link = page.locator('main article a[href^="#a-"]').last();
  await link.scrollIntoViewIfNeeded();
  await site.settled();
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(500);
  await link.click();
  await expect(page).toHaveURL(/#a-/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
});

test('the week bar', async ({ site, page }) => {
  await site.open({ stage: 'pregnant', date: '' }, 'week-20');
  const bar = page.locator('.wnav');
  const current = bar.locator('[aria-current]');
  await expect(current).toHaveText('20');
  await expect(current).toBeInViewport();
  await page.evaluate(() => scrollTo(0, 3000));
  await expect(bar).toBeInViewport();
  await bar.getByLabel('Next, week 21').click();
  await expect(page).toHaveURL(/#week-21$/);
  await expect(current).toHaveText('21');
  await bar.getByLabel('Week 23').click();
  await expect(current).toHaveText('23');
  await site.go('week-1');
  await expect(bar.getByLabel(/^Previous/)).toHaveCount(0);
  await site.go('week-42');
  await expect(bar.getByLabel(/^Next/)).toHaveCount(0);
  await expect(current).toBeInViewport();
});

test('reading cards can be stepped through, or shown as one page', async ({ site, page }) => {
  await site.open({}, 'a-back-pain');
  await page.getByLabel('Next card').click();
  await expect(page.locator('.dnav span')).toHaveText(/^2 of/);
  await page.getByRole('button', { name: 'Show as one page' }).click();
  await expect(page.locator('.card')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show as cards' }).click();
  await expect(page.locator('.card').first()).toBeVisible();
});

test('warnings are in view, not on a later card', async ({ site, page }) => {
  await site.open();
  for (const [id, says] of [
    ['cramps', 'one leg is swollen, red, warm'],
    ['nausea', 'more than three times a day'],
    ['digestion', 'preeclampsia'],
    ['breathless', 'get emergency care'],
    ['symptom-cramps', 'ight away if one leg'],
    ['movement', 'day or night'],
  ]) {
    await site.go(`a-${id}`);
    await expect(page.getByRole('region', { name: 'When to get help' })).toContainText(says);
    await expect(page.locator('.deck')).not.toContainText(says);
  }
  await site.go('a-high-risk');
  await expect(page.locator('.deck')).toContainText('Which signs mean I should call at once?');
});

// Advice gets old. The clock is moved forward to see that the pages say so.
for (const [now, painkillers, sleep] of [
  ['2026-12-23', false, false],
  ['2027-05-01', false, false],
  ['2027-07-15', true, false],
  ['2028-02-01', true, true],
])
  test(`"as of" dates seen on ${now}`, async ({ site, page }) => {
    await page.clock.setFixedTime(new Date(`${now}T12:00:00`));
    await site.open();
    for (const [id, old] of [
      ['can-i-take-painkillers', painkillers],
      ['how-should-my-baby-sleep', sleep],
    ]) {
      await site.go(`a-${id}`);
      const note = page.locator('.asof');
      await expect(note).toContainText(/As of December \d+, 2026/);
      expect((await note.innerText()).includes('out of date'), id).toBe(old);
    }
  });

test('the full list on the home cards opens at the warning signs', async ({ site, page }) => {
  await site.open({ stage: 'pregnant', date: fromToday(100) });
  await page.getByRole('button', { name: 'See the full list' }).click();
  await expect(page).toHaveURL(/#week-/);
  const heading = page.locator('#w4');
  await expect(heading).toBeInViewport();
  const box = await heading.boundingBox();
  const bar = await page.locator('.wnav').boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  expect(box.y).toBeLessThan(300);
  await page.goBack();
  await expect(page).toHaveURL(/#home/);
});

test('urgent signs stay in view on long pages', async ({ site, page }) => {
  await site.open();
  for (const name of ['week-30', 'a-bleeding', 'home', 'a-z']) {
    await site.go(name);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole('link', { name: 'Urgent signs', exact: true })).toBeInViewport();
  }
});

test('white is the standard, and dark mode is a choice that is kept', async ({ site, page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await site.open();
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await background()).toBe('rgb(255, 255, 255)');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  expect(await background()).toBe('rgb(0, 0, 0)');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
  expect(await background()).toBe('rgb(0, 0, 0)');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  expect(await background()).toBe('rgb(255, 255, 255)');
});
