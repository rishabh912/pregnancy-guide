import { KeepQuestion } from '../components/buttons.jsx';
import { Cited, SourceList } from '../components/Cited.jsx';
import Html from '../components/Html.jsx';
import { AsOf, SafetyNote } from '../components/notes.jsx';
import PageCards from '../components/PageCards.jsx';
import { AnswerLinks } from '../components/PageLink.jsx';
import { AskAgain } from '../components/SearchForm.jsx';
import WeekGrid from '../components/WeekGrid.jsx';
import { pageCards } from '../lib/cards.js';
import { answerById, answers, weeks } from '../lib/guide.js';
import { update, useStore } from '../lib/store.js';
import Library from './Library.jsx';

const linksTo = (from, to) => from.body.includes(`"#a-${to.id}"`);
const capital = (s) => s[0].toUpperCase() + s.slice(1);

export default function Answer({ id }) {
  const answer = answerById(id);
  return answer ? <AnswerPage answer={answer} /> : <Library />;
}

function AnswerPage({ answer }) {
  const isTopic = answer.kind === 'topic';
  const related = answers.filter((a) => a !== answer && (linksTo(answer, a) || linksTo(a, answer)));
  const inWeeks = isTopic ? weeks.filter((w) => w.art.topics.includes(answer.id)) : [];
  const article = (
    <article className="read">
      <h1>{answer.q}</h1>
      <AsOf date={answer.asof} months={answer.months} />
      <Body answer={answer} />
      {isTopic ? (
        <SourceList />
      ) : (
        <div className="ev">
          <h3>Evidence</h3>
          <Html html={capital(answer.evidence)} />
        </div>
      )}
    </article>
  );
  return (
    <>
      {isTopic ? <Cited texts={[answer.body]}>{article}</Cited> : article}
      {related.length > 0 && (
        <>
          <h2>See also</h2>
          <AnswerLinks list={related} />
        </>
      )}
      {inWeeks.length > 0 && (
        <>
          <h2>Weeks where this matters most</h2>
          <WeekGrid weeks={inWeeks} />
        </>
      )}
      <AskAgain />
      <div className="acts">
        <SaveButton id={answer.id} />
        <KeepQuestion question={answer.q} label="Ask my doctor about this" done="Added to my questions" />
      </div>
      <SafetyNote />
    </>
  );
}

/** The text as cards or as one page, whichever the reader chose last. Short pages are never cut into cards. */
function Body({ answer }) {
  const { view } = useStore();
  if (pageCards(answer).length <= 2) return <Html html={answer.body} />;
  const asCards = view === 'cards';
  return (
    <>
      {asCards ? <PageCards answer={answer} /> : <Html html={answer.body} />}
      <div className="acts">
        <button onClick={() => update({ view: asCards ? 'page' : 'cards' })}>
          {asCards ? 'Show as one page' : 'Show as cards'}
        </button>
      </div>
    </>
  );
}

function SaveButton({ id }) {
  const isSaved = useStore().saved.includes(id);
  const toggle = () => update(({ saved }) => ({ saved: saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id] }));
  return (
    <button aria-pressed={isSaved} onClick={toggle}>
      {isSaved ? 'Saved' : 'Save this answer'}
    </button>
  );
}
