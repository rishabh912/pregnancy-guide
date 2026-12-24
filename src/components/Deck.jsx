import { useRef, useState } from 'react';
import { isCalm, useStore } from '../lib/store.js';
import Html from './Html.jsx';
import Toon from './toons/Toon.jsx';

const GAP = 12;
const step = (deck) => deck.firstElementChild.offsetWidth + GAP;

/** Reading cards to swipe or step through. */
export default function Deck({ cards, label, onOpen, shortSources }) {
  const calm = isCalm(useStore());
  const deck = useRef(null);
  const [at, setAt] = useState(1);

  const onScroll = () => {
    const d = deck.current;
    const end = d.scrollLeft + d.clientWidth >= d.scrollWidth - 4;
    setAt(end ? cards.length : Math.min(cards.length, Math.round(d.scrollLeft / step(d)) + 1));
  };
  const move = (by) => {
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    deck.current.scrollBy({ left: by * step(deck.current), behavior: still ? 'auto' : 'smooth' });
  };

  return (
    <div className="deckbox">
      <div className="deck" role="group" aria-label={label} tabIndex={0} ref={deck} onScroll={onScroll}>
        {cards.map((c, i) => (
          <section key={i} className={`card${c.warn ? ' stop' : ''}`} aria-label={`Card ${i + 1} of ${cards.length}`}>
            {c.toon && <Toon {...c.toon} />}
            {c.line && !calm && <p className="say">“{c.line}”</p>}
            {c.title && <h3>{c.title}</h3>}
            <Html html={c.html} shortSources={shortSources} />
            {c.part && <button onClick={() => onOpen(c.part)}>{c.more}</button>}
          </section>
        ))}
      </div>
      <div className="dnav">
        <button onClick={() => move(-1)} aria-label="Previous card">
          Back
        </button>
        <span aria-live="polite">
          {at} of {cards.length}
        </span>
        <button className="pri" onClick={() => move(1)} aria-label="Next card">
          Next
        </button>
      </div>
    </div>
  );
}
