// Dates are handled as local calendar days.
export function day(s) {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
}

export function todayDay(n = new Date()) {
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5;
}

export function pregnancy(due, today) {
  const d = 280 - (day(due) - today);
  if (d < 0 || d > 300) return null;
  return { days: d, week: d < 28 ? Math.floor(d / 7) + 1 : Math.floor(d / 7), w: Math.floor(d / 7), d: d % 7, left: 280 - d };
}

export function dueFromPeriod(p) {
  return new Date((day(p) + 280) * 864e5).toISOString().slice(0, 10);
}

export const longDate = (s) =>
  new Date(`${s}T12:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

/** The calendar day a pregnancy week starts, such as "Mar 4". */
export const weekDate = (week, due) =>
  new Date((day(due) - 280 + week * 7) * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export const now = () => new Date().toISOString();

export const timeOf = (iso) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export const secondsSince = (iso) => (Date.now() - new Date(iso)) / 1e3;

export const duration = (s) =>
  s < 60 ? `${Math.round(s)} sec` : `${Math.floor(s / 60)} min${Math.round(s % 60) ? ` ${Math.round(s % 60)} sec` : ''}`;

/** How far along the reader is, or null. */
export const pregnancyOf = (store) => (store.stage === 'pregnant' && store.date ? pregnancy(store.date, todayDay()) : null);

/** Days since the birth, or null. */
export const daysAfterBirth = (store) => (store.stage === 'born' && store.date ? todayDay() - day(store.date) : null);
