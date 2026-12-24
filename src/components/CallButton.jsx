import { useStore } from '../lib/store.js';

/** Calls the emergency number from My details. */
export default function CallButton() {
  const { num } = useStore();
  return (
    <a className="btn urg" href={`tel:${num}`}>
      Call {num}
    </a>
  );
}
