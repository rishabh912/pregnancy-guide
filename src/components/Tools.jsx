import { useStore } from '../lib/store.js';

const TOOLS = [
  ['safe', 'Is this safe?', 'Foods, medicines, activities'],
  ['symptoms', 'Symptoms by week', 'What is common, and when to call'],
  ['timeline', 'My timeline', 'Visits, tests and vaccines'],
  ['summary', 'Visit summary', 'One page for your doctor'],
  ['logs', 'My logs', 'Blood pressure, movements, contractions'],
  ['partner', 'Partner page', 'What to do this week'],
];
const WHEN_PAUSED = ['safe', 'summary'];

export default function Tools() {
  const { stage } = useStore();
  return (
    <div className="tools">
      {TOOLS.filter(([page]) => stage !== 'pause' || WHEN_PAUSED.includes(page)).map(([page, title, note]) => (
        <a key={page} href={`#${page}`}>
          <strong>{title}</strong>
          <small>{note}</small>
        </a>
      ))}
    </div>
  );
}
