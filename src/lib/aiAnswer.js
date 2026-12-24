import { useEffect, useState } from 'react';
import { byPage, passagesForAi } from '../search/aiPassages.js';

/* global __AI_URL__ */
// The address of the AI server, from the build setting VITE_AI_URL. Without it, nothing about AI is shown on the site.
export const AI_URL = __AI_URL__;

const WAIT_MS = 25_000;

const answers = new Map();

/** Sends one question. Going back to it later shows the same answer, without sending it again. */
async function request(question, found) {
  if (answers.has(question)) return answers.get(question);
  const passages = passagesForAi(found);
  const response = await fetch(AI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, passages, version: found.version }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(WAIT_MS),
  });
  const { answer, error } = await response.json();
  if (!response.ok) throw Error(error);
  const result = { status: answer ? 'done' : 'none', text: answer, passages: byPage(passages, found.all) };
  answers.set(question, result);
  return result;
}

/** status: off | writing | done | none (the guide doesn't answer it) | limit | failed */
export function useAiAnswer(question, found, enabled) {
  const active = Boolean(AI_URL && enabled && found?.near);
  const [result, setResult] = useState({ status: 'writing' });
  useEffect(() => {
    if (!active) return undefined;
    let isCurrent = true;
    request(question, found).then(
      (r) => isCurrent && setResult({ question, ...r }),
      (e) => {
        console.warn(`No AI answer: ${e.message}`);
        if (isCurrent) setResult({ question, status: e.message === 'limit' ? 'limit' : 'failed' });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [active, question, found]);
  if (!active) return { status: 'off' };
  return result.question === question ? result : { status: 'writing' };
}
