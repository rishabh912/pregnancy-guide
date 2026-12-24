import { SafetyNote } from '../components/notes.jsx';
import { go } from '../lib/router.js';
import { update, useStore } from '../lib/store.js';

export default function Welcome() {
  const { stage } = useStore();
  const accept = () => {
    update({ ok: true });
    go(stage ? 'home' : 'my-details');
  };
  return (
    <>
      <h1>Before you start</h1>
      <p>This guide explains pregnancy in plain words and shows where each answer comes from.</p>
      <SafetyNote />
      <p>
        <strong>In an emergency,</strong> don’t search. Call 911 in the USA, or your local emergency number.
      </p>
      <div className="acts">
        <button className="pri" onClick={accept}>
          I understand
        </button>
      </div>
    </>
  );
}
