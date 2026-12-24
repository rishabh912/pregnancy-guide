import { useState } from 'react';
import { Cited, SourceList } from '../components/Cited.jsx';
import Deck from '../components/Deck.jsx';
import Html from '../components/Html.jsx';
import { AsOf, SafetyNote } from '../components/notes.jsx';
import { AskAgain } from '../components/SearchForm.jsx';
import WeekBar from '../components/WeekBar.jsx';
import { weekCards } from '../lib/cards.js';
import { answerById, oldestReading, PART, sourceIds, weekFor, weekName, weeks } from '../lib/guide.js';
import { scrollToId } from '../lib/router.js';
import Weeks from './Weeks.jsx';

const WORDS_PER_MINUTE = 200;

export default function Week({ id }) {
  const week = weekFor(Number(id));
  return week ? <WeekArticle week={week} /> : <Weeks />;
}

function WeekArticle({ week }) {
  const { intro, secs } = week.art;
  const topics = week.art.topics.map(answerById);
  const cards = weekCards(week);
  const ownText = [intro, ...secs.map((s) => s.b)];
  const asOf = oldestReading(
    sourceIds(ownText.join('')),
    topics.map((t) => t.asof),
  );
  const i = weeks.indexOf(week);
  const [previous, next] = [weeks[i - 1], weeks[i + 1]];
  // What the week before already showed in full comes last and folded, so that the new topics stand out.
  const known = new Set(previous?.art.topics);
  const fresh = topics.filter((t) => !known.has(t.id));
  const repeated = topics.filter((t) => known.has(t.id));

  return (
    <>
      <WeekBar week={week} />
      <Cited texts={[intro, ...cards.map((c) => c.html), ...secs.map((s) => s.b), ...[...fresh, ...repeated].map((t) => t.body)]}>
        <article className="read">
          <h1>{weekName(week)}</h1>
          <AsOf date={asOf} />
          <Html className="lead" html={intro} />
          <h2>The short version</h2>
          <Deck cards={cards} label={`${weekName(week)} in five cards`} onOpen={scrollToId} />
          <Contents week={week} fresh={fresh} repeated={repeated} />
          {secs.map((s, k) => (
            <Part key={k} id={`w${k}`} title={s.h} html={s.b} isCall={k === PART.call} />
          ))}
          {fresh.length > 0 && (
            <>
              <h2 className="part" id="depth" tabIndex={-1}>
                In depth this week
              </h2>
              <p className="dim">
                Topics that matter at this point{previous && `, and were not on the page for ${nameOf(previous)}`}.
              </p>
              {fresh.map((t) => (
                <Part key={t.id} id={`t-${t.id}`} title={t.q} html={t.body} />
              ))}
            </>
          )}
          {repeated.length > 0 && <Repeated key={week.from} week={week} topics={repeated} previous={previous} />}
          <AskAgain />
          <div className="acts">
            {previous && (
              <a className="btn" href={`#week-${previous.from}`}>
                Week {previous.from}
              </a>
            )}
            {next && (
              <a className="btn pri" href={`#week-${next.from}`}>
                Week {next.from}
              </a>
            )}
          </div>
          <SourceList />
        </article>
      </Cited>
      <SafetyNote />
    </>
  );
}

function Part({ id, title, html, isCall = false }) {
  const body = (
    <>
      <h2 id={id} tabIndex={-1}>
        {title}
      </h2>
      <Html html={html} />
    </>
  );
  if (!isCall) return body;
  return (
    <div className="alert">
      {body}
      <div className="acts">
        <a className="btn urg" href="#urgent-signs">
          All urgent signs
        </a>
      </div>
    </div>
  );
}

const nameOf = (week) => weekName(week).toLowerCase();

// Which topics are open on each week's page, so that going back finds the page as it was.
const opened = new Map();

/** Topics that still matter but were on the page of the week before. Each opens on its own, or all at once. */
function Repeated({ week, topics, previous }) {
  const [open, setOpen] = useState(opened.get(week.from) ?? []);
  const change = (ids) => {
    opened.set(week.from, ids);
    setOpen(ids);
  };
  const toggle = (id, isOpen) => {
    if (isOpen !== open.includes(id)) change(isOpen ? [...open, id] : open.filter((x) => x !== id));
  };
  return (
    <>
      <h2 className="part" id="again" tabIndex={-1}>
        Still important this week
      </h2>
      <p className="dim">These are the same as on the page for {nameOf(previous)}. Tap one to read it in full.</p>
      <button onClick={() => change(topics.map((t) => t.id))}>Open all</button>
      {topics.map((t) => (
        <details key={t.id} className="fold" open={open.includes(t.id)} onToggle={(e) => toggle(t.id, e.currentTarget.open)}>
          <summary>
            <h3 id={`t-${t.id}`} tabIndex={-1}>
              {t.q}
            </h3>
          </summary>
          <Html html={t.body} />
        </details>
      ))}
    </>
  );
}

function Contents({ week, fresh, repeated }) {
  const minutes = Math.max(5, Math.round(week.words / WORDS_PER_MINUTE));
  return (
    <details className="toc">
      <summary>On this page: about {minutes} minutes to read</summary>
      {week.art.secs.map((s, k) => (
        <button key={k} onClick={() => scrollToId(`w${k}`)}>
          {s.h}
        </button>
      ))}
      {fresh.length > 0 && <button onClick={() => scrollToId('depth')}>In depth this week</button>}
      <TopicLinks topics={fresh} />
      {repeated.length > 0 && <button onClick={() => scrollToId('again')}>Still important this week</button>}
      <TopicLinks topics={repeated} />
      <button onClick={() => scrollToId('sources')}>Sources</button>
    </details>
  );
}

function TopicLinks({ topics }) {
  return topics.map((t) => (
    <button key={t.id} className="sub" onClick={() => scrollToId(`t-${t.id}`)}>
      {t.q}
    </button>
  ));
}
