import { useContext } from 'react';
import { CitationContext } from '../lib/citations.js';
import { sources } from '../lib/guide.js';

const link = ({ u, t }) => `<a href="${u}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</a>`;
const newTab = (html) => html.replace(/<a href="http/g, '<a target="_blank" rel="noopener" href="http');
const marks = (html, replace) => html.replace(/<sup data-c="([\d,]+)"><\/sup>/g, (_, ids) => replace(ids.split(',').map(Number)));

// How source marks are shown when the page has no numbered list: with the names of the sources in brackets.
const named = (shorten) => (ids) => {
  const names = ids.map((i) => link(shorten ? { ...sources[i], t: sources[i].t.split(':')[0] } : sources[i]));
  return ` <span class="via">(${[...new Set(names)].join(', ')})</span>`;
};

/**
 * Shows a piece of the guide's own text. Only for text from src/data/guide.json, which is checked when it is made.
 * Never pass it anything a reader typed.
 */
export default function Html({ html, as: Tag = 'div', shortSources = false, ...rest }) {
  const cited = useContext(CitationContext);
  const text = marks(html, cited ? cited.numbered : named(shortSources));
  const onClick = (e) => {
    const n = e.target.closest?.('a[data-n]')?.dataset.n;
    if (!n || !cited) return;
    e.preventDefault();
    cited.open(Number(n));
  };
  return <Tag {...rest} onClick={onClick} dangerouslySetInnerHTML={{ __html: newTab(text) }} />;
}
