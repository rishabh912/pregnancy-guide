import { pageCards } from '../lib/cards.js';
import Deck from './Deck.jsx';
import Html from './Html.jsx';

/** A page as reading cards. What says when to get help is never hidden on a later card: it stands below them, always in view. */
export default function PageCards({ answer, shortSources }) {
  const cards = pageCards(answer);
  const reading = cards.filter((c) => !c.warn);
  const warnings = cards.filter((c) => c.warn);
  return (
    <>
      {reading.length > 0 && <Deck cards={reading} label={answer.q} shortSources={shortSources} />}
      {warnings.length > 0 && (
        <section className="alert" aria-label="When to get help">
          <h2>When to get help</h2>
          {warnings.map((c, i) => (
            <div key={i}>
              {c.title && <h3>{c.title}</h3>}
              <Html html={c.html} shortSources={shortSources} />
            </div>
          ))}
        </section>
      )}
    </>
  );
}
