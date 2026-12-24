import { expect, test as base } from '@playwright/test';
import { guide } from '../unit/guide.js';

export { expect, guide };

/** A day from today, as a date field writes it. */
export function fromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
}

class Site {
  constructor(page) {
    this.page = page;
    this.main = page.locator('main');
    this.search = page.getByLabel('Ask a question');
  }

  /** Opens the site as a reader who has these details saved. */
  async open(data = {}, at = 'home') {
    await this.page.goto('./');
    await this.page.evaluate((d) => localStorage.setItem('pg1', JSON.stringify(d)), { ok: true, ...data });
    await this.page.reload();
    await this.go(at);
  }

  async go(page) {
    await this.page.evaluate((h) => (location.hash = h), page);
    await expect.poll(() => this.page.evaluate(() => location.hash.slice(1))).toBe(page);
    await this.settled();
  }

  /** Waits until React has shown the page. */
  settled() {
    return this.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }

  async ask(question) {
    await this.search.fill(question);
    await this.search.press('Enter');
    await expect(this.main).toContainText(/Still not answered|You deserve help/);
    await expect(this.main.getByRole('status')).toHaveCount(0, { timeout: 20_000 });
  }

  saved() {
    return this.page.evaluate(() => JSON.parse(localStorage.getItem('pg1')));
  }

  /** Finds text that broke on its way to the page, and content that is wider than the screen. */
  async check(name) {
    const { text, width } = await this.page.evaluate(() => ({
      text: document.querySelector('main').innerText,
      width: document.documentElement.scrollWidth,
    }));
    expect(text, name).not.toMatch(/undefined|NaN|\[object|\[\[|\*\*|<\/?p>|Invalid Date/);
    expect(width, `${name} is too wide`).toBeLessThanOrEqual(390);
    return text;
  }
}

export const test = base.extend({
  site: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await use(new Site(page));
    expect(errors).toEqual([]);
  },
});
