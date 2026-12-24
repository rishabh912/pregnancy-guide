import { movementWarning, pressure, RULES, urgent } from './urgentSigns.js';

/**
 * The urgent signs in a question. The word rules read it as typed and with its spelling mended, and the search by
 * meaning adds what the words don't show. "found" is its result, or null while it isn't ready.
 */
export function warningsFor(query, fixed, week, found) {
  const all = new Map([...urgent(query, week), ...urgent(fixed, week)].map((w) => [w.id, w]));
  const id = found?.urgent;
  if (id && !all.has(id) && !(id === 'bp' && isNormal(pressure(query))))
    all.set(id, id === 'move' ? movementWarning(query, week) : ruleOf(id));
  return [...all.values()];
}

/** The parts of a rule that are shown. */
function ruleOf(id) {
  const { t, d } = RULES.find((r) => r.id === id) ?? { t: 'High blood pressure needs a call today' };
  return { id, t, d };
}

const isNormal = (reading) => reading && reading.a < 140 && reading.b < 90;
