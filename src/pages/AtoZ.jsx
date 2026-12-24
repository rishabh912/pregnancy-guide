import { Fragment } from 'react';
import { AnswerLinks } from '../components/PageLink.jsx';
import SearchForm from '../components/SearchForm.jsx';
import { groupBy } from '../lib/groupBy.js';
import { answers } from '../lib/guide.js';
import { scrollToId } from '../lib/router.js';

const sortName = (a) => a.q.replace(/[“”]/g, '');
const sorted = [...answers].sort((a, b) => sortName(a).localeCompare(sortName(b)));
const byLetter = groupBy(sorted, (a) => sortName(a)[0].toUpperCase());

export default function AtoZ() {
  return (
    <>
      <h1>A to Z</h1>
      <SearchForm />
      <div className="az">
        {byLetter.map(([letter]) => (
          <button key={letter} onClick={() => scrollToId(`letter-${letter}`)}>
            {letter}
          </button>
        ))}
      </div>
      {byLetter.map(([letter, list]) => (
        <Fragment key={letter}>
          <h2 id={`letter-${letter}`} tabIndex={-1}>
            {letter}
          </h2>
          <AnswerLinks list={list} />
        </Fragment>
      ))}
    </>
  );
}
