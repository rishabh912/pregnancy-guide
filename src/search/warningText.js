import { plain } from './words.js';

const URGENT_ADVICE =
  /\b(call|get|go|needs?|tell)\b.*\b(right away|at once|immediately|straight away|now|the same day)\b|\bemergency (care|room)\b|\bis an emergency\b/i;

/** Whether a piece of the guide says when to call or go in. Questions to ask, such as "Which signs mean I should call at once?", don't count. */
export function isWarning(html) {
  if (/^(Call|Get emergency|Go to the emergency|It is probably not)\b(?! as soon as)/.test(plain(html))) return true;
  const sentences = html.split(/<\/(?:p|li)>/).flatMap((block) => plain(block).split(/(?<=[.?!])\s/));
  return sentences.some((s) => !s.endsWith('?') && URGENT_ADVICE.test(s));
}
