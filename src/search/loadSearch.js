import { useSyncExternalStore } from 'react';
import { embedder } from './embedder.js';
import { meaningSearch } from './meaning.js';
import kernelUrl from './model/kernel.wasm?url';
import modelUrl from './model/minilm.bin?url';
import passagesUrl from './model/passages.json?url';
import vectorsUrl from './model/vectors.bin?url';
import vocabUrl from './model/vocab.txt?url';

// Search by meaning needs about 25 MB, so it is fetched when someone first goes to search, not for people who only read.
// Until it is ready, and if it can't be loaded, search goes by words.
const FILES = [passagesUrl, vectorsUrl, modelUrl, vocabUrl, kernelUrl];
const CACHE = 'guide-files';

let state = { status: 'idle', find: null }; // status: idle | loading | ready | off
const listeners = new Set();

function set(next) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useMeaningSearch = () => useSyncExternalStore(subscribe, () => state);

// Each file name holds a hash of its content, so a stored copy is always the right one and an update fetches only what changed.
async function stored(url) {
  let cache = null;
  try {
    cache = await caches.open(CACHE);
    const hit = await cache.match(url, { ignoreVary: true });
    if (hit) return hit;
  } catch {
    // Storage is blocked. Use the network each time.
  }
  const response = await fetch(url);
  if (!response.ok) throw Error(`${url} ${response.status}`);
  try {
    await cache?.put(url, response.clone());
  } catch {
    // Not enough space.
  }
  return response;
}

async function dropOldFiles() {
  try {
    const cache = await caches.open(CACHE);
    const keep = new Set(FILES.map((f) => new URL(f, location.href).href));
    for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request);
  } catch {
    // Storage is blocked, so there is nothing to drop.
  }
}

export async function loadSearch() {
  if (state.status === 'loading' || state.status === 'ready') return;
  set({ status: 'loading', find: null });
  try {
    const [passages, vectors, model, vocab, kernel] = await Promise.all([
      stored(passagesUrl).then((r) => r.json()),
      stored(vectorsUrl).then((r) => r.arrayBuffer()),
      stored(modelUrl).then((r) => r.arrayBuffer()),
      stored(vocabUrl).then((r) => r.text()),
      stored(kernelUrl).then((r) => r.arrayBuffer()),
    ]);
    set({ status: 'ready', find: meaningSearch(passages, new Int8Array(vectors), embedder(model, vocab, kernel)) });
    dropOldFiles();
  } catch (e) {
    console.warn(`Search by meaning is off: ${e.message}`);
    set({ status: 'off', find: null });
    addEventListener('online', loadSearch, { once: true });
  }
}

/** Someone who has used search before gets it ready in the background. */
export function warmUpSearch() {
  if (!globalThis.caches) return;
  caches.match(modelUrl, { ignoreVary: true }).then(
    (hit) => hit && setTimeout(loadSearch, 900),
    () => {},
  );
}
