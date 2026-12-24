import { update, useStore } from '../lib/store.js';

const MOON = 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z';
const SUN =
  'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5';

export default function Header() {
  return (
    <header>
      <div className="in">
        <b>Pregnancy Guide</b>
        <ThemeButton />
        <a className="btn urg" href="#urgent-signs">
          Urgent signs
        </a>
      </div>
    </header>
  );
}

/** White is the standard. The choice is kept in this browser. */
function ThemeButton() {
  const isDark = useStore().theme === 'dark';
  const name = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button className="theme" aria-label={name} title={name} onClick={() => update({ theme: isDark ? '' : 'dark' })}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={isDark ? SUN : MOON} />
      </svg>
    </button>
  );
}
