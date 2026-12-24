import Alert from '../components/Alert.jsx';
import { Cited, SourceList } from '../components/Cited.jsx';
import Html from '../components/Html.jsx';
import { Row } from '../components/PageLink.jsx';
import Toon from '../components/toons/Toon.jsx';
import { bumpAt } from '../components/toons/casting.js';
import { pregnancyOf } from '../lib/dates.js';
import { answerById, LAST_WEEK, PART, weekFor, weekName, weeks } from '../lib/guide.js';
import { useKept } from '../lib/router.js';
import { useStore } from '../lib/store.js';

// Page of each symptom, and the weeks when it is most common: [first, last].
const SYMPTOMS = [
  ['symptom-tired', [1, 13], [28, LAST_WEEK]],
  ['symptom-breast', [3, 13], [28, LAST_WEEK]],
  ['symptom-pee', [4, 13], [28, LAST_WEEK]],
  ['nausea', [4, 16]],
  ['symptom-dizzy', [4, LAST_WEEK]],
  ['symptom-constipation', [6, LAST_WEEK]],
  ['symptom-nose', [8, LAST_WEEK]],
  ['symptom-aches', [13, LAST_WEEK]],
  ['symptom-cramps', [14, LAST_WEEK]],
  ['symptom-heartburn', [16, LAST_WEEK]],
  ['symptom-itching', [14, LAST_WEEK]],
  ['symptom-swelling', [20, LAST_WEEK]],
  ['ligament', [13, 30]],
  ['breathless', [24, LAST_WEEK]],
  ['sleep', [1, LAST_WEEK]],
  ['mood', [1, LAST_WEEK]],
];
const DEFAULT_WEEK = 12;

const Links = ({ list }) => list.map(([id]) => <Row key={id} href={`#a-${id}`} title={answerById(id).q} />);

export default function Symptoms() {
  const p = pregnancyOf(useStore());
  const [n, setWeek] = useKept('symptoms-week', p ? Math.min(LAST_WEEK, p.week) : DEFAULT_WEEK);
  const week = weekFor(n);
  const isCommon = ([, ...spans]) => spans.some(([first, last]) => n >= first && n <= last);
  const others = SYMPTOMS.filter((s) => !isCommon(s));
  const body = week.art.secs[PART.body].b;
  const call = week.art.secs[PART.call].b;
  return (
    <Cited texts={[body, call]}>
      <h1>Symptoms by week</h1>
      <label htmlFor="week">Week</label>
      <select id="week" value={week.from} onChange={(e) => setWeek(Number(e.target.value))}>
        {weeks.map((w) => (
          <option key={w.from} value={w.from}>
            {weekName(w)}
          </option>
        ))}
      </select>
      <Toon name={n < 14 ? 'queasy' : n < 28 ? 'mom' : 'ache'} bump={bumpAt(n)} />
      <h2>What many women notice now</h2>
      <Html html={body} />
      <Alert
        title="Call your doctor or midwife"
        actions={
          <a className="btn urg" href="#urgent-signs">
            All urgent signs
          </a>
        }
      >
        <Html html={call} />
      </Alert>
      <h2>Worth reading around now</h2>
      <Links list={SYMPTOMS.filter(isCommon)} />
      {others.length > 0 && (
        <>
          <h2>Other symptoms</h2>
          <Links list={others} />
        </>
      )}
      <p className="dim">Something not listed, or it feels wrong to you? Call. You don’t need a reason from a list.</p>
      <SourceList />
    </Cited>
  );
}
