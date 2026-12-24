import Deck from '../components/Deck.jsx';
import { MentalHealthLine, Crisis } from '../components/helplines.jsx';
import PageCards from '../components/PageCards.jsx';
import { AnswerLinks, Row } from '../components/PageLink.jsx';
import TimelineItem from '../components/TimelineItem.jsx';
import Toon from '../components/toons/Toon.jsx';
import Tools from '../components/Tools.jsx';
import { weekCards } from '../lib/cards.js';
import { daysAfterBirth, pregnancyOf } from '../lib/dates.js';
import { answerById, answers, LAST_WEEK, weekFor, weekName } from '../lib/guide.js';
import { go } from '../lib/router.js';
import { useStore } from '../lib/store.js';
import { timelineFor } from '../lib/timeline.js';

const IN_A_PAUSE = ['after-loss', 'miscarriage', 'mood', 'high-risk'];

export default function Home() {
  const store = useStore();
  if (store.stage === 'pause') return <Paused />;

  const next = timelineFor(store)
    .filter((e) => !e.past && !store.done[e.key])
    .slice(0, 3);
  return (
    <>
      <ForNow store={store} />
      <h2>Tools</h2>
      <Tools />
      {next.length > 0 && (
        <>
          <h2>Coming up</h2>
          {next.map((e) => (
            <TimelineItem key={e.key} item={e} />
          ))}
          <div className="acts">
            <a className="btn" href="#timeline">
              See my whole timeline
            </a>
          </div>
        </>
      )}
      <h2>Questions for this stage</h2>
      <AnswerLinks list={answers.filter((a) => a.stage === stageOf(store))} />
      <h2>More</h2>
      <Row href="#s-symptom" title="Common symptoms: what is usually normal" />
      <Row href="#s-myth" title="Myths and beliefs" />
      <Row href="#s-care" title="Test results, high-risk care, loss, traditions and free help" />
      <Row href="#my-details" title="My details and text size" />
      <Row href="#about" title="About and sources" />
    </>
  );
}

/** Reading cards for the reader's own week, before or after the birth. */
function ForNow({ store }) {
  const p = pregnancyOf(store);
  const born = daysAfterBirth(store);
  if (p && p.week <= LAST_WEEK) {
    const week = weekFor(p.week);
    return (
      <>
        <h2>This week in five cards</h2>
        <Deck
          shortSources
          cards={weekCards(week)}
          label={`${weekName(week)} in five cards`}
          onOpen={(part) => go(`week-${week.from}`, part)}
        />
      </>
    );
  }
  if (born !== null && born >= 0 && born <= 42) {
    const page = answerById(`birth-week-${born < 7 ? 1 : born < 14 ? 2 : born < 28 ? 3 : 5}`);
    return (
      <>
        <h2>{page.q}</h2>
        <PageCards answer={page} shortSources />
      </>
    );
  }
  return store.stage === 'ttc' ? <Toon name="meet" /> : null;
}

function stageOf(store) {
  const p = pregnancyOf(store);
  if (p) return p.week < 14 ? 't1' : p.week < 28 ? 't2' : 't3';
  if (daysAfterBirth(store) !== null) return 'post';
  return store.stage === 'ttc' ? 'ttc' : 't1';
}

function Paused() {
  return (
    <>
      <h2>When you want to read</h2>
      <AnswerLinks list={IN_A_PAUSE.map(answerById)} />
      <p>
        To talk to someone in the USA, any time, call or text <MentalHealthLine />, or <Crisis /> in a crisis.
      </p>
      <Tools />
      <Row href="#my-details" title="My details, and turning updates back on" />
      <Row href="#about" title="About and sources" />
    </>
  );
}
