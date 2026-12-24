import SearchForm from '../components/SearchForm.jsx';
import { daysAfterBirth, pregnancyOf } from '../lib/dates.js';
import { LAST_WEEK, weekFor } from '../lib/guide.js';
import { useStore } from '../lib/store.js';

export default function HomeHero() {
  return (
    <div className="hero">
      <div className="in">
        <Greeting />
        <SearchForm />
      </div>
    </div>
  );
}

function Greeting() {
  const store = useStore();
  const p = pregnancyOf(store);
  const born = daysAfterBirth(store);

  if (store.stage === 'pause')
    return (
      <>
        <h1>Take the time you need</h1>
        <p>Weekly updates are paused. Nothing has been deleted.</p>
      </>
    );
  if (p && p.week <= LAST_WEEK) return <ThisWeek p={p} />;
  if (p)
    return (
      <>
        <h1>Past {LAST_WEEK} weeks</h1>
        <p>Contact your doctor or midwife today if you have no date for the birth.</p>
        <a href={`#week-${LAST_WEEK}`}>Read week {LAST_WEEK}</a>
      </>
    );
  if (born !== null && born >= 0)
    return (
      <>
        <h1>{born < 7 ? `Day ${born + 1}` : `Week ${Math.floor(born / 7) + 1}`} after birth</h1>
        <p>
          {born > 42
            ? 'This guide covers the first six weeks. Your care team can help with later questions.'
            : 'Recovery, feeding, mood and sleep.'}
        </p>
      </>
    );
  if (store.stage === 'ttc')
    return (
      <>
        <h1>Preparing for pregnancy</h1>
        <p>Start with folic acid, your cycle and your health.</p>
      </>
    );
  return (
    <>
      <h1>Clear answers, with their sources</h1>
      <p>From trying to conceive to six weeks after birth.</p>
      <a className="btn" href="#my-details">
        Set my stage or due date
      </a>
    </>
  );
}

function ThisWeek({ p }) {
  const week = weekFor(p.week);
  const days = p.d ? ` and ${p.d} day${p.d > 1 ? 's' : ''}` : '';
  return (
    <>
      <h1>{p.days < 28 ? `Week ${p.week}` : `${p.w} weeks${days}`}</h1>
      <p>{p.left > 0 ? `${p.left} days to your due date` : p.left === 0 ? 'Your due date is today' : 'Past your due date'}</p>
      <p>{week.baby}</p>
      <a className="btn" href={`#week-${week.from}`}>
        Read this week
      </a>
    </>
  );
}
