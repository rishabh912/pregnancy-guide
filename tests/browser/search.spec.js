import { expect, test } from './helpers.js';

const FROM_GUIDE = 'From the guide, as of';

test('answers come from the guide, and warnings come first', async ({ site }) => {
  await site.open({}, 'library');
  // [question, must show, must not show]
  const cases = [
    ['in which week will I be able to see heartbeat of baby?', 'weeks 6 and 7'],
    ['when can you see the hearbeat', 'weeks 6 and 7'],
    ['how big is my baby at 20 weeks', '26 cm'],
    ['can i have a glass of wine', 'no known safe amount', 'doesn’t mention'],
    ['how long does labor last', '12 to 19 hours'],
    ['what week is the glucose test', '24 and 28'],
    ['how much weight should i gain', '28 to 40 lb'],
    ['what is preeclampsia', 'dangerous condition'],
    ['no heartbeat at 8 weeks', 'Call now', FROM_GUIDE],
    ['stabbing pain under my right ribs', 'Severe pain needs care now', FROM_GUIDE],
    ['my left calf is sore and warm', 'swelling'],
    ['i want to die', '988', 'Read'],
    ['is my baby dead', 'Call them now, day or night', 'after birth'],
    ['i took too many pills', 'Call even if you feel fine', FROM_GUIDE],
    ['my partner hits me', '1-800-799-7233', FROM_GUIDE],
    ['is milk safe', 'Usually fine'],
    ['baby wont stop crying', 'Never shake a baby', 'needs a call now'],
    ['can i use minoxidil', 'doesn’t mention “minoxidil”', FROM_GUIDE],
    ['is it safe to go skydiving', 'doesn’t mention “skydiving”', FROM_GUIDE],
    ['who won the world cup', 'No verified answer yet', 'closest passages'],
    ['i am bleeding when will it stop', 'Bleeding always needs a call', FROM_GUIDE],
  ];
  for (const [question, shows, hides] of cases) {
    await site.ask(question);
    const text = await site.check(question);
    expect(text, question).toContain(shows);
    if (hides) expect(text, question).not.toContain(hides);
  }
});

test('what a reader types is never treated as code', async ({ site, page }) => {
  await site.open();
  await site.ask('can i use minoxidil <img src=x onerror=alert(1)>');
  await expect(site.main.locator('img')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save question for my doctor' }).click();
  await site.go('my-questions');
  await expect(page.locator('.item')).toContainText('<img src=x');
});

test('back from a result keeps the question', async ({ site, page }) => {
  await site.open();
  await site.ask('what helps with heartburn');
  await page.locator('.hit').first().click();
  await expect(page).not.toHaveURL(/#search/);
  await page.goBack();
  await expect(site.search).toHaveValue('what helps with heartburn');
});

test('without the search model, words still find the text', async ({ site, page }) => {
  await page.route('**/*.bin', (r) => r.fulfill({ status: 200, body: '' }));
  await site.open();
  await site.ask('group b strep');
  await expect(site.main).toContainText('Found in the text');
  await site.ask('is my baby dead');
  await expect(site.main).toContainText('Call them now, day or night');
  await expect(site.main).not.toContainText('There is no baby yet');
});
