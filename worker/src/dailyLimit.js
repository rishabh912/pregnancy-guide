import { DurableObject } from 'cloudflare:workers';

/**
 * Counts the answers of each visitor and of everyone together, so that nobody can use up the free allowance.
 * Addresses are kept only as a scrambled code that is different each day, and are dropped when the day ends.
 */
export class DailyLimit extends DurableObject {
  /** Counts one answer and returns true, or returns false when a limit is reached. One caller at a time, so nobody slips past. */
  take(visitor, most, mostForAll) {
    return this.ctx.blockConcurrencyWhile(() => this.count(visitor, most, mostForAll));
  }

  async count(visitor, most, mostForAll) {
    // A missing limit must never mean no limit.
    if (!(most > 0 && mostForAll > 0)) return false;
    // The free allowance also starts again at midnight UTC.
    const day = new Date().toISOString().slice(0, 10);
    const { storage } = this.ctx;
    let today = await storage.get('today');
    if (today?.day !== day) {
      await storage.deleteAll();
      today = { day, salt: crypto.randomUUID() };
      await storage.put('today', today);
    }
    const all = (await storage.get('all')) ?? 0;
    if (all >= mostForAll) return false;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(today.salt + visitor));
    const key = `count-${btoa(String.fromCharCode(...new Uint8Array(digest)))}`;
    const used = (await storage.get(key)) ?? 0;
    if (used >= most) return false;
    await storage.put({ [key]: used + 1, all: all + 1 });
    return true;
  }
}
