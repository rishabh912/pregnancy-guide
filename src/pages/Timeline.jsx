import TimelineItem from '../components/TimelineItem.jsx';
import { pregnancyOf } from '../lib/dates.js';
import { useStore } from '../lib/store.js';
import { timelineFor } from '../lib/timeline.js';

export default function Timeline() {
  const store = useStore();
  const items = timelineFor(store);
  return (
    <>
      <h1>My timeline</h1>
      {items.length > 0 ? (
        <>
          <p className="dim">
            Dates are worked out from your {pregnancyOf(store) ? 'due date' : 'baby’s birth date'}. Your own doctor may plan
            things differently. Tick what is done.
          </p>
          {items.map((e) => (
            <TimelineItem key={e.key} item={e} />
          ))}
        </>
      ) : (
        <>
          <p>Add your due date, or the day your baby was born, and this page shows what comes next and when.</p>
          <div className="acts">
            <a className="btn pri" href="#my-details">
              Add my due date
            </a>
          </div>
        </>
      )}
    </>
  );
}
