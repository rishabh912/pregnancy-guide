import { useSyncExternalStore } from 'react';
import { go } from './router.js';

// The last question asked. It is kept out of the address, so it doesn't end up in the browser's history.
let query = '';
const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useQuery = () => useSyncExternalStore(subscribe, () => query);

/** Shows the results for a question. */
export function ask(question) {
  query = question;
  listeners.forEach((l) => l());
  if (location.hash === '#search') scrollTo(0, 0);
  else go('search');
}
