import { useEffect, useMemo } from 'react';
import AiAnswer from '../components/AiAnswer.jsx';
import Alert from '../components/Alert.jsx';
import { KeepQuestion } from '../components/buttons.jsx';
import CallButton from '../components/CallButton.jsx';
import ExternalLink from '../components/ExternalLink.jsx';
import { Crisis, DomesticViolenceLine, MentalHealthLine } from '../components/helplines.jsx';
import Html from '../components/Html.jsx';
import { Row } from '../components/PageLink.jsx';
import SearchForm from '../components/SearchForm.jsx';
import Verdict from '../components/Verdict.jsx';
import { longDate, pregnancyOf } from '../lib/dates.js';
import { answerById } from '../lib/guide.js';
import { openLabel, passageFor } from '../lib/passage.js';
import { useQuery } from '../lib/query.js';
import { verdict } from '../lib/safety.js';
import { helpLines, topicsWithHelp } from '../search/aiPassages.js';
import { useStore } from '../lib/store.js';
import { loadSearch, useMeaningSearch } from '../search/loadSearch.js';
import { warningsFor } from '../search/warnings.js';
import { findByWords, fixSpelling } from '../search/wordSearch.js';

export default function Search() {
  const query = useQuery();
  const week = pregnancyOf(useStore())?.week ?? 0;
  const { status, find } = useMeaningSearch();
  useEffect(() => {
    loadSearch();
  }, []);

  const { fixed, found, warnings } = useMemo(() => {
    const fixed = fixSpelling(query, find?.knows);
    const found = find ? find(fixed) : null;
    return { fixed, found, warnings: warningsFor(query, fixed, week, found) };
  }, [query, week, find]);

  const inCrisis = warnings.some((w) => w.id === 'self');
  const waiting = status === 'idle' || status === 'loading';
  return (
    <>
      <div className="top-gap">
        <SearchForm key={query} initial={query} />
      </div>
      <Warning warnings={warnings} />
      {/* Someone in danger sees help, and nothing that distracts from it. */}
      {!inCrisis && (
        <>
          {fixed !== query && <p className="dim">Showing results for “{fixed}”.</p>}
          {waiting && (
            <p className="dim" role="status">
              Looking for closer matches…
            </p>
          )}
          {found && !warnings.length && <AiAnswer key={fixed} question={fixed} found={found} />}
          {found?.sure && !warnings.length && <WhenToGetHelp found={found} />}
          {found ? (
            <ByMeaning found={found} query={query} warnings={warnings} />
          ) : (
            <ByWords query={fixed} waiting={waiting} isUrgent={warnings.length > 0} />
          )}
          <Elsewhere query={query} />
        </>
      )}
    </>
  );
}

const EMERGENCIES = ['newborn', 'poison', 'cord', 'born'];

function Warning({ warnings }) {
  const has = (id) => warnings.some((w) => w.id === id);
  if (!warnings.length) return null;
  if (has('self'))
    return (
      <Alert live title="You deserve help right now" actions={<CallButton />}>
        <p>You are not alone, and this can be treated. If you or your baby may be in danger, call your emergency number now.</p>
        <p>
          <strong>In the USA:</strong> call or text <Crisis /> (crisis line), or the National Maternal Mental Health Hotline at{' '}
          <MentalHealthLine />, any time.
        </p>
        <p>Elsewhere, call your local emergency number, or tell someone you trust and ask them to stay with you.</p>
      </Alert>
    );
  const emergency = warnings.find((w) => EMERGENCIES.includes(w.id));
  if (emergency)
    return (
      <Alert live title={emergency.t} actions={<CallButton />}>
        <p>Call your emergency number now and follow their instructions.</p>
        {emergency.id === 'poison' && (
          <p>
            Call even if you feel fine. If you wanted to hurt yourself, you can also call or text <Crisis /> in the USA, any time.
          </p>
        )}
      </Alert>
    );
  if (has('abuse'))
    return (
      <Alert live title="You deserve to be safe" actions={<CallButton />}>
        <p>
          If you are in danger, call your emergency number now. In the USA, the National Domestic Violence Hotline is{' '}
          <DomesticViolenceLine />, at any hour. Your doctor or midwife can also help.
        </p>
        <p>Think about who can see your phone history before you call.</p>
      </Alert>
    );
  const [first] = warnings;
  const actions = (
    <>
      <CallButton />
      <a className="btn" href="#urgent-signs">
        See all urgent signs
      </a>
    </>
  );
  return (
    <Alert live title={first.t} actions={actions}>
      <p>
        {first.d ||
          'What you typed can be an urgent warning sign. If this is happening to you now, call your doctor, midwife or hospital right away. If it is severe, or you can’t reach them, call your emergency number.'}
      </p>
      {has('loss') && (
        <p>
          If your care team already knows about a loss, we are so sorry. <a href="#a-after-loss">After a pregnancy loss</a> may
          help.
        </p>
      )}
    </Alert>
  );
}

function ByMeaning({ found, query, warnings }) {
  if (warnings.length) return <RelatedTopics found={found} warnings={warnings} />;
  return <Matches found={found} query={query} />;
}

// Someone afraid for the baby gets these, and never a page about a newborn or how the baby grows.
const AFRAID_FOR_BABY = ['movement', 'bleeding', 'miscarriage'];

/** Next to a warning, matches are only links, so they can't be read as "this is fine". */
function RelatedTopics({ found, warnings }) {
  const afraidForBaby = warnings.some((w) => ['loss', 'beat', 'unsure'].includes(w.id));
  const topics = afraidForBaby
    ? AFRAID_FOR_BABY.map((id) => ({ page: `a-${id}`, title: answerById(id).q }))
    : topicsWithHelp(found)
        .slice(0, 4)
        .map(({ p }) => ({ page: p.p, title: p.t }));
  if (!topics.length) return null;
  return (
    <>
      <h2>Read more in the guide</h2>
      {topics.map(({ page, title }) => (
        <Row key={page} href={`#${page}`} title={title} />
      ))}
    </>
  );
}

function Matches({ found, query }) {
  const { top, sure, near, unknown } = found;
  const [best, ...others] = top;
  const list = sure
    ? others.filter((x) => x.s > Math.max(0.42, best.s - 0.35)).slice(0, 6)
    : near
      ? top.filter((x) => x.s > 0.38).slice(0, 5)
      : [];
  return (
    <>
      {sure && <BestAnswer match={best} query={query} />}
      {!sure && <NoAnswer unknown={unknown} />}
      {list.length > 0 && (
        <>
          <h2>{sure ? 'More from the guide' : 'The closest passages'}</h2>
          {list.map(({ p, best }) => (
            <Hit key={p.p} page={p.p} title={p.t} text={best} isWarning={p.warn} />
          ))}
        </>
      )}
    </>
  );
}

/** The closest topic's own words on when to get help, so that no answer can leave them out. */
function WhenToGetHelp({ found }) {
  const help = helpLines(found);
  if (!help) return null;
  return (
    <section className="alert" aria-label="When to get help">
      <h2>When to get help</h2>
      <Html html={help.html} shortSources />
      <p className="small">
        From <a href={`#${help.page}`}>{help.title}</a>
      </p>
    </section>
  );
}

function BestAnswer({ match, query }) {
  const { p: passage } = match;
  const { html, safeItem, isWarningList, asOf, evidence } = passageFor(match);
  return (
    <section className="ans" aria-label="Answer">
      <h2>{safeItem ? safeItem.n : passage.t}</h2>
      {safeItem && <Verdict value={verdict(safeItem, query)} />}
      {isWarningList && (
        <p>
          <strong className="why">Call your doctor or midwife if you notice:</strong>
        </p>
      )}
      <Html html={html} shortSources />
      {evidence && <Html as="small" html={`Evidence: ${evidence}`} />}
      <a className="btn pri" href={`#${passage.p}`}>
        {openLabel(passage.p)}
      </a>
      <small>From the guide, as of {longDate(asOf)}. Every pregnancy is different.</small>
    </section>
  );
}

function NoAnswer({ unknown }) {
  return (
    <>
      <h2>No verified answer yet</h2>
      <p>
        {unknown.length
          ? `The guide doesn’t mention “${unknown.join('”, “')}”.`
          : 'The guide has nothing that clearly answers this.'}{' '}
        That doesn’t mean it is safe or unsafe.
      </p>
    </>
  );
}

function ByWords({ query, waiting, isUrgent }) {
  const hits = useMemo(() => (isUrgent ? [] : findByWords(query)), [query, isUrgent]);
  if (hits.length)
    return (
      <>
        <h2>Found in the text</h2>
        {hits.map(({ p, t }) => (
          <Hit key={p.id} page={p.id} title={p.t} text={t} />
        ))}
      </>
    );
  if (waiting || isUrgent) return null;
  return (
    <>
      <h2>No verified answer yet</h2>
      <p>The guide has nothing on this. That doesn’t mean it is safe or unsafe.</p>
    </>
  );
}

const PREVIEW_WORDS = 42;

function Hit({ page, title, text, isWarning }) {
  const words = text.split(' ');
  return (
    <a className="hit" href={`#${page}`}>
      <b>{title}</b>
      <span>
        {isWarning && <strong className="why">Reason to call: </strong>}
        {words.slice(0, PREVIEW_WORDS).join(' ')}
        {words.length > PREVIEW_WORDS && ' …'}
      </span>
    </a>
  );
}

const MEDLINEPLUS =
  'https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&v%3Asources=medlineplus-bundle&query=';

function Elsewhere({ query }) {
  return (
    <>
      <h2>Still not answered?</h2>
      <div className="acts">
        <KeepQuestion key={query} question={query} label="Save question for my doctor" done="Saved to my questions" />
        <ExternalLink className="btn" href={MEDLINEPLUS + encodeURIComponent(query)}>
          Search MedlinePlus
        </ExternalLink>
      </div>
      <p className="dim">
        MedlinePlus is the US National Library of Medicine’s health site. It opens in your browser and receives what you typed.
      </p>
    </>
  );
}
