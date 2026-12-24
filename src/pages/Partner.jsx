import { Cited, SourceList } from '../components/Cited.jsx';
import Html from '../components/Html.jsx';
import Toon from '../components/toons/Toon.jsx';
import { WEEK_CARDS } from '../components/toons/casting.js';
import { pregnancyOf } from '../lib/dates.js';
import { PART, LAST_WEEK, weekFor, weekName, weeks } from '../lib/guide.js';
import { useStore } from '../lib/store.js';

const partnerText = (week) => week.art.secs[PART.partner].b;

export default function Partner() {
  const p = pregnancyOf(useStore());
  const week = p && weekFor(Math.min(LAST_WEEK, p.week));
  return (
    <Cited texts={[...(week ? [partnerText(week)] : []), ...weeks.map(partnerText)]}>
      <h1>For partners</h1>
      <Toon name={week ? WEEK_CARDS[week.from]?.partner : 'dad'} />
      <p>You don’t have to fix everything. Being steady, informed and present is most of it.</p>
      {week && (
        <>
          <h2>This week: {weekName(week).toLowerCase()}</h2>
          <Html html={partnerText(week)} />
        </>
      )}
      <div className="acts">
        <a className="btn pri" href="#a-partner">
          How a partner can help
        </a>
        <a className="btn" href="#urgent-signs">
          Learn the urgent signs
        </a>
      </div>
      <h2>Every week</h2>
      {weeks.map((w) => (
        <details key={w.from} className="sf">
          <summary>
            <span>{weekName(w)}</span>
          </summary>
          <Html html={partnerText(w)} />
        </details>
      ))}
      <SourceList />
    </Cited>
  );
}
