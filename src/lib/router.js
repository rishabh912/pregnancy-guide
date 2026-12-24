import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';

// Pages are addressed after the "#", such as #week-20 or #a-nausea. That works on any static host and offline.
const WITH_ID = /^(week|a|s|safe)-(.+)$/;

function subscribe(listener) {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
}

let target = null;

/** Opens a page, at the heading with the id "part" if there is one. */
export const go = (page, part = null) => {
  target = part;
  location.hash = page;
};

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1) || 'home');
  const m = hash === 'a-z' ? null : hash.match(WITH_ID);
  return { hash, name: m ? m[1] : hash, id: m ? m[2] : undefined };
}

/** Moves to a heading on the same page, for the eye and for screen readers. */
export function scrollToId(id, block = 'start') {
  const el = document.getElementById(id);
  if (!el) return;
  const fold = el.closest('details');
  if (fold) fold.open = true;
  el.scrollIntoView({ block });
  el.focus({ preventScroll: true });
}

const positions = new Map();
let entry = 'first';
let entries = 0;

/** A new page starts at the top. Going back returns to where the reader was. */
export function usePageScroll(main) {
  const { hash } = useRoute();

  useEffect(() => {
    history.scrollRestoration = 'manual';
    const remember = () => positions.set(entry, scrollY);
    addEventListener('scroll', remember, { passive: true });
    return () => removeEventListener('scroll', remember);
  }, []);

  useLayoutEffect(() => {
    const known = history.state?.entry;
    if (known) entry = known;
    else {
      entry = `${Date.now()}-${++entries}`;
      history.replaceState({ entry }, '');
    }
    scrollTo(0, positions.get(entry) ?? 0);
    main.current?.focus({ preventScroll: true });
    if (target && !known) scrollToId(target);
    target = null;
  }, [hash, main]);
}

const kept = new Map();

/** Like useState, but the value is still there when the reader comes back to the page. Cleared when the site is closed. */
export function useKept(key, initial) {
  const [value, setValue] = useState(() => (kept.has(key) ? kept.get(key) : initial));
  const change = (v) => {
    kept.set(key, v);
    setValue(v);
  };
  return [value, change];
}
