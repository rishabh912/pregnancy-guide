import { norm } from '../search/words.js';

// "Milk" is fine but raw milk is not. If the question says raw (or similar) and the entry found is not about that, its green or yellow label must not show.
export const RISKY = /\b(raw|unpasteuri[sz]ed|undercooked|uncooked|high mercury|rare|unripe|green papaya)\b/;
const RAW = /\b(raw|unpasteuri[sz]ed|undercooked|uncooked|half cooked|rare|unripe|unwashed|expired|spoiled|moldy)\b/;

export function verdict(item, query) {
  const m = norm(query).match(RAW);
  return m && 'ok limit'.includes(item.v) && !norm(item.n + ' ' + item.kw).includes(m[1]) ? 'ask' : item.v;
}
