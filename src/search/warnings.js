import { movementWarning, NOT_YET, pressure, RULES, urgent } from './urgentSigns.js';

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
  const { t, d } = RULES.find((r) => r.id === id) ?? {
    t: id === 'late' ? 'At 42 weeks, call your doctor or midwife today' : 'High blood pressure needs a call today',
  };
  return { id, t, d };
}

// Someone who may be in immediate danger. The page shows only how to get help, and an AI answer may only back that up.
const CRISES = ['self', 'poison', 'abuse', 'newborn', 'cord', 'born'];
export const isCrisis = (id) => CRISES.includes(id);

const EARLY = 'move-early';

/** What the page tells the AI server about its warning. The server knows the texts itself, so this is only a name. */
export function alarmName(warnings) {
  const main = warnings.find((w) => w.id === 'self') ?? warnings.find((w) => isCrisis(w.id)) ?? warnings[0];
  if (!main) return '';
  return main.isEarly ? EARLY : main.id;
}

/** The warning with that name, or undefined. */
export const warningNamed = (name) =>
  name === EARLY ? NOT_YET : name === 'bp' || name === 'late' || RULES.some((r) => r.id === name) ? ruleOf(name) : undefined;

const isNormal = (reading) => reading && reading.a < 140 && reading.b < 90;
