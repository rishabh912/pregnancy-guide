import { useLayoutEffect, useRef } from 'react';
import { pregnancyOf } from '../lib/dates.js';
import { weekName, weekRange, weeks } from '../lib/guide.js';
import { useStore } from '../lib/store.js';

function Arrow({ week, label, children }) {
  if (!week) return <span className="ar no" aria-hidden="true" />;
  return (
    <a className="ar" href={`#week-${week.from}`} aria-label={`${label}, ${weekName(week).toLowerCase()}`}>
      {children}
    </a>
  );
}

/** Stays at the top of a week's page: arrows at both ends, all weeks in between. */
export default function WeekBar({ week }) {
  const mine = pregnancyOf(useStore())?.week;
  const strip = useRef(null);
  const current = useRef(null);
  const i = weeks.indexOf(week);

  useLayoutEffect(() => {
    const s = strip.current;
    const c = current.current;
    s.scrollLeft = c.offsetLeft - (s.clientWidth - c.offsetWidth) / 2;
  }, [week]);

  return (
    <nav className="wnav" aria-label="Weeks">
      <Arrow week={weeks[i - 1]} label="Previous">
        ‹
      </Arrow>
      <div className="wscr" ref={strip}>
        {weeks.map((w) => {
          const here = w === week;
          const isMine = mine >= w.from && mine <= w.to;
          return (
            <a
              key={w.from}
              ref={here ? current : undefined}
              href={`#week-${w.from}`}
              aria-label={`${weekName(w)}${isMine ? ', your week' : ''}`}
              aria-current={here ? 'page' : undefined}
            >
              {weekRange(w)}
              {isMine && <small>you</small>}
            </a>
          );
        })}
      </div>
      <Arrow week={weeks[i + 1]} label="Next">
        ›
      </Arrow>
    </nav>
  );
}
