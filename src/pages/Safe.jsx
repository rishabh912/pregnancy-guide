import { Fragment } from 'react';
import { KeepQuestion } from '../components/buttons.jsx';
import Html from '../components/Html.jsx';
import Verdict from '../components/Verdict.jsx';
import { longDate } from '../lib/dates.js';
import { groupBy } from '../lib/groupBy.js';
import { safe } from '../lib/guide.js';
import { ask } from '../lib/query.js';
import { useKept } from '../lib/router.js';
import { near, norm, STOP } from '../search/words.js';

function lookUp(text) {
  const asked = norm(text)
    .split(' ')
    .filter((w) => w && !STOP.has(w));
  const matches = (item) => {
    const words = norm(`${item.n} ${item.kw}`).split(' ');
    return asked.every((a) => words.some((w) => w.startsWith(a) || (a.length > 4 && near(a, w))));
  };
  return safe.filter(matches);
}

/** "id" opens one entry, as links from the search results do. */
export default function Safe({ id }) {
  const [typed, setTyped] = useKept(`safe-${id ?? ''}`, null);
  const text = (typed ?? '').trim();
  const single = Boolean(id) && typed === null;
  const items = single ? safe.filter((x) => x.id === id) : lookUp(text);
  const groups = groupBy(items, (x) => x.g);
  return (
    <>
      <h1>Is this safe?</h1>
      <p className="dim">General advice for a healthy pregnancy. Your doctor’s advice comes first.</p>
      <input
        type="search"
        aria-label="Food, medicine or activity"
        placeholder="Coffee, sushi, Tylenol, hair dye"
        autoComplete="off"
        value={typed ?? ''}
        onChange={(e) => setTyped(e.target.value)}
      />
      {groups.map(([group, list]) => (
        <Fragment key={group}>
          <h2>{group}</h2>
          {list.map((item) => (
            <Item key={item.id} item={item} open={items.length < 4} />
          ))}
        </Fragment>
      ))}
      {!items.length && <NotListed text={text} />}
      {single && (
        <div className="acts">
          <a className="btn" href="#safe">
            See the whole list
          </a>
        </div>
      )}
      <p className="dim">
        If you already had something on the “best avoided” list, don’t panic. Call your doctor and say what it was, how much, and
        when.
      </p>
    </>
  );
}

function Item({ item, open }) {
  return (
    <details className="sf" open={open}>
      <summary>
        <span>{item.n}</span>
        <Verdict value={item.v} />
      </summary>
      <Html html={item.a} />
      <small>As of {longDate(item.asof)}</small>
      <a href={`#a-${item.to}`}>Read more</a>
    </details>
  );
}

function NotListed({ text }) {
  return (
    <>
      <h2>Not on the list yet</h2>
      <p>That doesn’t mean it is safe or unsafe. Ask your doctor or pharmacist.</p>
      {text && (
        <div className="acts">
          <button className="pri" onClick={() => ask(`Is ${text} safe?`)}>
            Search the whole guide
          </button>
          <KeepQuestion
            key={text}
            question={`Is ${text} safe for me?`}
            label="Save question for my doctor"
            done="Saved to my questions"
          />
        </div>
      )}
    </>
  );
}
