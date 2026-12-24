import { useState } from 'react';
import { addQuestion } from '../lib/store.js';

/** Adds a question to the list for the next visit. */
export function KeepQuestion({ question, label, done }) {
  const [added, setAdded] = useState(false);
  const add = () => {
    addQuestion(question);
    setAdded(true);
  };
  return <button onClick={add}>{added ? done : label}</button>;
}

export function CopyButton({ text, label, primary = false }) {
  const [state, setState] = useState(label);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('Copied');
    } catch {
      setState('Could not copy');
    }
  };
  return (
    <button className={primary ? 'pri' : undefined} onClick={copy}>
      {state}
    </button>
  );
}
