import { useState } from 'react';
import { ask } from '../lib/query.js';
import { loadSearch } from '../search/loadSearch.js';

export default function SearchForm({ initial = '' }) {
  const [text, setText] = useState(initial);
  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    // Closes the keyboard on a phone, so the results can be seen.
    document.activeElement?.blur();
    ask(q);
  };
  return (
    <form className="s" role="search" onSubmit={submit}>
      <input
        type="search"
        aria-label="Ask a question"
        placeholder="Ask a question"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={loadSearch}
        autoComplete="off"
        enterKeyHint="search"
      />
      <button className={initial ? 'pri' : undefined}>Search</button>
    </form>
  );
}

export function AskAgain() {
  return (
    <>
      <h2>Not answered here?</h2>
      <p>Search the whole guide. If nothing fits, you can go on to the MedlinePlus health library.</p>
      <SearchForm />
    </>
  );
}
