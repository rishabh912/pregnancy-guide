import { day, longDate, todayDay } from '../lib/dates.js';
import { CHECKED, RECHECK_MONTHS } from '../lib/guide.js';

const DAYS_PER_MONTH = 30.4;

/**
 * "As of" is the day we last read the sources. The guide can be read offline, so a page that has gone too long
 * without a recheck has to say so itself.
 */
export function AsOf({ date = CHECKED, months = RECHECK_MONTHS }) {
  const old = todayDay() - day(date) > months * DAYS_PER_MONTH;
  return (
    <p className={`${old ? 'alert' : 'dim'} asof`}>
      <strong>As of {longDate(date)}.</strong>{' '}
      {old
        ? 'This has not been rechecked since then and may be out of date. Ask your doctor or midwife for current advice.'
        : 'Advice can change with new findings.'}
    </p>
  );
}

/** Stands at the top of every page until a clinician has reviewed the guide. */
export function NotReviewed() {
  return (
    <p className="unreviewed" role="note">
      <strong>Not medically reviewed.</strong> No doctor or midwife has checked this guide. Always ask yours.
    </p>
  );
}

export function SafetyNote() {
  return (
    <div className="note">
      <strong>Please read.</strong> This is based on past studies and guidance published in papers, books and by health agencies.
      Every pregnancy is different. It does not replace your doctor or midwife. If you notice anything critical or worrying,
      contact them right away.
    </div>
  );
}
