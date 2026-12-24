import { expect, fromToday, guide, test } from './helpers.js';

const pregnant = (daysLeft, more = {}) => ({ stage: 'pregnant', date: fromToday(daysLeft), ...more });

test('first visit: notice, details, home', async ({ site, page }) => {
  await page.goto('./');
  await expect(site.main).toContainText('Before you start');
  await page.getByRole('link', { name: 'Urgent signs' }).click();
  await expect(site.main).toContainText('Get care immediately');
  await page.goBack();
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByLabel('Where are you now?').selectOption('pregnant');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('Check the date');
  await page.getByLabel('Or first day of your last period').fill(fromToday(-143));
  await expect(page.getByLabel('Due date')).toHaveValue(fromToday(137));
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('h1')).toHaveText('20 weeks and 3 days');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('20 weeks and 3 days');
  await expect(site.main).toContainText('Detailed ultrasound');
  await page.locator('.card button').nth(1).click();
  await expect(page).toHaveURL(/#week-20$/);
});

test('birth date, pause, text size and deleting everything', async ({ site, page }) => {
  await site.open(pregnant(100), 'my-details');
  const stage = page.getByLabel('Where are you now?');
  const save = page.getByRole('button', { name: 'Save' });
  await stage.selectOption('born');
  await page.getByLabel('Birth date').fill(fromToday(2));
  await save.click();
  await expect(page.getByRole('alert')).toContainText('can’t be in the future');
  await page.getByLabel('Birth date').fill(fromToday(-9));
  await page.getByLabel('Text size').selectOption('x');
  await save.click();
  await expect(page.locator('h1')).toHaveText('Week 2 after birth');
  await expect(page.locator('html')).toHaveAttribute('data-size', 'x');
  await site.check('home in large text');

  await site.go('my-details');
  await stage.selectOption('pause');
  await save.click();
  await expect(page.locator('h1')).toHaveText('Take the time you need');
  await expect(page.locator('.toon')).toHaveCount(0);
  await site.go('week-20');
  await expect(page.locator('.toon, .say')).toHaveCount(0);
  expect((await site.saved()).date).toBe(fromToday(-9));

  await site.go('my-details');
  await page.getByRole('button', { name: 'Delete all my data' }).click();
  await page.getByRole('button', { name: 'Tap again to delete everything' }).click();
  await expect(site.main).toContainText('Before you start');
  expect(await site.saved()).toBeNull();
});

test('is this safe?', async ({ site, page }) => {
  await site.open({}, 'safe');
  await expect(page.locator('.sf')).toHaveCount(guide.safe.length);
  const box = page.getByLabel('Food, medicine or activity');
  const cases = [
    ['sushi', 'Sushi and raw fish', 'avoid'],
    ['tylenol', 'Acetaminophen', 'ask'],
    ['coffe', 'Coffee', 'limit'],
    ['retinol', 'Retinoid', 'avoid'],
    ['cheddar', 'pasteurized', 'ok'],
    ['nail polish', 'Nail', 'ok'],
  ];
  for (const [typed, name, label] of cases) {
    await box.fill(typed);
    await expect(page.locator('.sf', { hasText: name }).locator(`.vd.${label}`).first()).toBeVisible();
  }
  await box.fill('kryptonite');
  await expect(site.main).toContainText('Not on the list yet');
  await page.getByRole('button', { name: 'Save question for my doctor' }).click();
  expect((await site.saved()).qs).toEqual(['Is kryptonite safe for me?']);
  await site.go('safe-coffee');
  await expect(page.locator('.sf')).toHaveCount(1);
  await page.getByRole('link', { name: 'See the whole list' }).click();
  await expect(page).toHaveURL(/#safe$/);
});

test('timeline, symptoms and partner pages', async ({ site, page }) => {
  await site.open({}, 'timeline');
  await expect(site.main).toContainText('Add my due date');
  await site.open(pregnant(137), 'timeline');
  await expect(page.locator('.tl')).toHaveCount(14);
  await expect(page.locator('.tl.now').first()).toBeVisible();
  await page.getByLabel('Done: First prenatal visit').check();
  expect((await site.saved()).done).toEqual({ p0: 1 });
  await site.go('symptoms');
  await expect(page.getByLabel('Week', { exact: true })).toHaveValue('20');
  await page.getByLabel('Week', { exact: true }).selectOption('9');
  await expect(site.main).toContainText('Nausea');
  await site.check('symptoms');
  await site.go('partner');
  await expect(site.main).toContainText('This week: week 20');
  await site.check('partner');
});

test('blood pressure log', async ({ site, page }) => {
  await site.open({}, 'logs');
  for (const [top, bottom, says] of [
    ['80', '120', 'Check the numbers'],
    ['118', '76', 'Below 140/90'],
    ['139', '90', 'today'],
    ['160', '80', 'medical care right now'],
  ]) {
    await page.getByLabel('Top number').fill(top);
    await page.getByLabel('Bottom number').fill(bottom);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByLabel('Blood pressure', { exact: true })).toContainText(says);
  }
  expect((await site.saved()).bp).toHaveLength(3);
  await page.getByRole('button', { name: 'Remove' }).first().click();
  expect((await site.saved()).bp).toHaveLength(2);
});

test('movements and contractions', async ({ site, page }) => {
  await site.open(pregnant(70), 'logs');
  await page.getByRole('button', { name: 'Less than usual' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Call right away' })).toBeVisible();
  await page.getByRole('button', { name: 'Start noticing' }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'I felt a movement' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(site.main).toContainText('2 movements in');
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'It has started' }).click();
    await page.getByRole('button', { name: 'It has stopped' }).click();
  }
  await expect(site.main).toContainText('not at 37 weeks yet');
});

test('visit summary', async ({ site, page }) => {
  await site.open(pregnant(137, { done: { p0: 1 }, bp: [{ s: 160, d: 80, t: new Date().toISOString() }] }), 'summary');
  const add = async (label, text) => {
    await page.getByLabel(label).fill(text);
    await page.getByLabel(label).press('Enter');
  };
  await add('Something you noticed', 'bad headache that wont go away');
  await expect(page.getByRole('alert')).toContainText('preeclampsia');
  await add('Medicine or supplement', 'Prenatal vitamin');
  await add('New question', 'Can I fly? <b>x</b>');
  const sheet = page.locator('.sheet');
  const parts = [
    '20 weeks and 3 days',
    'Prenatal vitamin',
    'bad headache',
    '160/80 VERY HIGH',
    'First prenatal visit',
    '<b>x</b>',
  ];
  for (const part of parts) await expect(sheet).toContainText(part);
  await page.evaluate(() => (window.print = () => (window.printed = true)));
  await page.getByRole('button', { name: 'Print or save as PDF' }).click();
  expect(await page.evaluate(() => window.printed)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('header')).toBeHidden();
  await expect(page.locator('main h1')).toBeHidden();
});

test('saved answers and questions', async ({ site, page }) => {
  await site.open({}, 'a-nausea');
  await page.getByRole('button', { name: 'Save this answer' }).click();
  await page.getByRole('button', { name: 'Ask my doctor about this' }).click();
  await site.go('my-questions');
  await expect(page.locator('.item')).toHaveText(/Nausea and vomiting/);
  await expect(page.locator('.row')).toHaveText(/Nausea and vomiting/);
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(site.main).toContainText('No questions yet');
});
