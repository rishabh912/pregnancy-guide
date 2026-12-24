import { useSyncExternalStore } from 'react';

// Everything a reader enters. It stays in this browser. Versions before 0.8 used the same key and shape, so their data still opens.
const KEY = 'pg1';
const EMPTY = {
  ok: false, // has read the first-visit notice
  stage: '', // '' | ttc | pregnant | born | pause
  date: '', // due date, or the birth date when the stage is "born"
  qs: [], // questions for the doctor
  saved: [], // ids of saved answers
  size: '', // text size: '' | l | x
  theme: '', // '' | dark
  num: '911',
  toon: '', // 'off' hides the cartoons
  ai: '', // 'every' once the reader has agreed to send every question to the AI. An older 'on' didn't cover urgent ones, so it asks again
  view: 'cards', // cards | page
  meds: [],
  notes: [], // { x: text, t: time }
  bp: [], // { s: top number, d: bottom number, t: time }
  mov: [], // { n: count, t: start, d: seconds }
  con: [], // { s: start, d: seconds }
  done: {}, // finished timeline items
  run: null, // the movement session or contraction being timed: { k: 'mov' | 'con', t: start, n?: count }
};

function read() {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return EMPTY;
  }
}

let state = read();
const listeners = new Set();

function set(next) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Another tab changed something: take it over, so the two don't overwrite each other.
addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) set(read());
});

export const useStore = () => useSyncExternalStore(subscribe, () => state);

/** Merges a change, given as an object or as a function of the current data, and saves it. */
export function update(change) {
  set({ ...state, ...(typeof change === 'function' ? change(state) : change) });
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage is full or blocked. The page still works until it is closed.
  }
}

export function deleteEverything() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked, so nothing was saved.
  }
  set(EMPTY);
}

export const addQuestion = (q) => update((s) => (s.qs.includes(q) ? {} : { qs: [...s.qs, q] }));

export const removeAt = (list, index) => update((s) => ({ [list]: s[list].filter((_, i) => i !== index) }));

/** Cartoons and jokes are left out when they are switched off, and while weekly updates are paused. */
export const isCalm = (s) => s.stage === 'pause' || s.toon === 'off';
