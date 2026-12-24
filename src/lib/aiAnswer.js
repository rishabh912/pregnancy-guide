import { useEffect, useState } from 'react';
import { byPage, passagesToSend } from '../search/aiPassages.js';
import { alarmName } from '../search/warnings.js';

/* global __AI_URL__ */
// The address of the AI server, from the build setting VITE_AI_URL. Without it, nothing about AI is shown on the site.
export const AI_URL = __AI_URL__;

const WAIT_MS = 40_000;

const answers = new Map();

/** Sends one question. Going back to it later shows the same answer, without sending it again. */
async function request(question, found, warnings) {
  if (answers.has(question)) return answers.get(question);
  const passages = passagesToSend(found, warnings);
  const response = await fetch(AI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, passages, alarm: alarmName(warnings), version: found.version }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(WAIT_MS),
  });
  const { answer, from, caution, error } = await response.json();
  if (!response.ok) throw Error(error);
  const result = { status: 'done', text: answer, from, caution, passages: byPage(passages, found.all) };
  answers.set(question, result);
  return result;
}

/**
 * status: off | writing | done | limit | failed
 * from: guide (from its passages, with their numbers) | general (the AI's own knowledge) | comfort (for someone in danger)
 */
export function useAiAnswer(question, found, warnings, enabled) {
  const active = Boolean(AI_URL && enabled && found);
  const [result, setResult] = useState({ status: 'writing' });
  useEffect(() => {
    if (!active) return undefined;
    let isCurrent = true;
    request(question, found, warnings).then(
      (r) => isCurrent && setResult({ question, ...r }),
      (e) => {
        console.warn(`No AI answer: ${e.message}`);
        if (isCurrent) setResult({ question, status: e.message === 'limit' ? 'limit' : 'failed' });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [active, question, found, warnings]);
  if (!active) return { status: 'off' };
  return result.question === question ? result : { status: 'writing' };
}
