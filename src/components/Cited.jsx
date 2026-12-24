import { useContext, useMemo, useState } from 'react';
import { CitationContext } from '../lib/citations.js';
import { sourceIds, sources } from '../lib/guide.js';
import { scrollToId } from '../lib/router.js';
import ExternalLink from './ExternalLink.jsx';

/** Numbers the sources of a page in reading order. "texts" are all pieces of text on the page, in that order. */
export function Cited({ texts, children }) {
  const [active, setActive] = useState(0);
  const joined = texts.join('');
  const value = useMemo(() => {
    const order = [...new Set(sourceIds(joined))];
    const number = new Map(order.map((id, i) => [id, i + 1]));
    const mark = (n) => `<a href="#" data-n="${n}" aria-label="Source ${n}">[${n}]</a>`;
    return {
      order,
      numbered: (ids) => `<sup>${ids.map((id) => mark(number.get(id))).join('')}</sup>`,
      open: (n) => {
        setActive(n);
        scrollToId(`src-${n}`, 'center');
      },
    };
  }, [joined]);
  return <CitationContext value={{ ...value, active }}>{children}</CitationContext>;
}

export function SourceList() {
  const { order, active } = useContext(CitationContext);
  return (
    <>
      <h2 id="sources" tabIndex={-1}>
        Sources
      </h2>
      <p className="dim">
        A number in the text shows which source a statement comes from. Lines without a number are practical suggestions, not
        findings from a study.
      </p>
      <ol className="src">
        {order.map((id, i) => {
          const { u, t, d } = sources[id];
          return (
            <li key={id} id={`src-${i + 1}`} tabIndex={-1} className={active === i + 1 ? 'on' : undefined}>
              <ExternalLink href={u}>{t}</ExternalLink>
              {d && `, ${d}`}
            </li>
          );
        })}
      </ol>
    </>
  );
}
