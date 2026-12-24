import WeekGrid from '../components/WeekGrid.jsx';
import { pregnancyOf } from '../lib/dates.js';
import { LAST_WEEK, STAGES, weeks } from '../lib/guide.js';
import { useStore } from '../lib/store.js';

const TRIMESTERS = [
  ['t1', 1, 13],
  ['t2', 14, 27],
  ['t3', 28, LAST_WEEK],
];

export default function Weeks() {
  const mine = pregnancyOf(useStore())?.week;
  return (
    <>
      <h1>Week by week</h1>
      <p className="dim">Counted from the first day of your last period.</p>
      {TRIMESTERS.map(([stage, first, last]) => (
        <section key={stage}>
          <h2>{STAGES[stage]}</h2>
          <WeekGrid weeks={weeks.filter((w) => w.from >= first && w.from <= last)} mine={mine} />
        </section>
      ))}
    </>
  );
}
