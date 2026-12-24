import { useState } from 'react';
import { removeAt } from '../lib/store.js';

/** One entry of a list the reader keeps, with a button to remove it. */
export function Entry({ list, index, note, children }) {
  return (
    <div className="item lg">
      <p>
        {children}
        {note && (
          <>
            <br />
            <small>{note}</small>
          </>
        )}
      </p>
      <button onClick={() => removeAt(list, index)}>Remove</button>
    </div>
  );
}

export function AddForm({ label, placeholder, onAdd }) {
  const [text, setText] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    onAdd(value);
    setText('');
  };
  return (
    <form className="s" onSubmit={submit}>
      <input aria-label={label} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="pri">Add</button>
    </form>
  );
}
