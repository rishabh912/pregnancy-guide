import { isCalm, useStore } from '../../lib/store.js';
import { drawing } from './drawings.js';

/** A cartoon. Hidden from screen readers, because it only decorates the text beside it. */
export default function Toon({ name, bump }) {
  const store = useStore();
  if (!name || isCalm(store)) return null;
  return (
    <svg
      className="toon"
      viewBox="0 0 240 200"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: drawing(name, bump) }}
    />
  );
}
