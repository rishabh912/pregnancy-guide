import { weekName, weekRange } from '../lib/guide.js';

export default function WeekGrid({ weeks, mine }) {
  return (
    <div className="wk">
      {weeks.map((w) => {
        const isMine = mine >= w.from && mine <= w.to;
        return (
          <a
            key={w.from}
            href={`#week-${w.from}`}
            className={isMine ? 'now' : undefined}
            aria-label={`${weekName(w)}${isMine ? ', your week' : ''}`}
          >
            {weekRange(w)}
          </a>
        );
      })}
    </div>
  );
}
