import { update, useStore } from '../lib/store.js';

export default function TimelineItem({ item }) {
  const { done } = useStore();
  const isDone = Boolean(done[item.key]);
  const toggle = () =>
    update((s) => {
      const next = { ...s.done };
      if (next[item.key]) delete next[item.key];
      else next[item.key] = 1;
      return { done: next };
    });
  return (
    <div className={`tl${item.now ? ' now' : ''}${isDone ? ' done' : ''}`}>
      <label>
        <input type="checkbox" checked={isDone} onChange={toggle} />
        <span className="hidtext">Done: {item.title}</span>
      </label>
      <a href={`#a-${item.page}`}>
        <strong>{item.title}</strong>
        <small>
          {item.when}
          {item.now && ' · now'}
        </small>
        <span>{item.note}</span>
      </a>
    </div>
  );
}
