import { useState } from 'react';
import Alert from '../components/Alert.jsx';
import { CopyButton } from '../components/buttons.jsx';
import CallButton from '../components/CallButton.jsx';
import { AddForm, Entry } from '../components/lists.jsx';
import { now, timeOf } from '../lib/dates.js';
import { addQuestion, update, useStore } from '../lib/store.js';
import { summaryText } from '../lib/summary.js';
import { urgent } from '../search/urgentSigns.js';

export default function Summary() {
  const store = useStore();
  const [warning, setWarning] = useState(null);
  const text = summaryText(store);

  const addNote = (x) => {
    update((s) => ({ notes: [{ x, t: now() }, ...s.notes] }));
    setWarning(urgent(x)[0] ?? null);
  };

  return (
    <>
      <h1>Visit summary</h1>
      <p className="dim">Add what you want your doctor to know. The page at the bottom is ready to show, share or print.</p>

      <h2>Questions</h2>
      <AddForm label="New question" placeholder="Is this back pain normal?" onAdd={addQuestion} />
      {store.qs.map((q, i) => (
        <Entry key={q} list="qs" index={i}>
          {q}
        </Entry>
      ))}

      <h2>What I have noticed</h2>
      <AddForm label="Something you noticed" placeholder="Headache since Monday" onAdd={addNote} />
      {store.notes.map((n, i) => (
        <Entry key={n.t} list="notes" index={i} note={timeOf(n.t)}>
          {n.x}
        </Entry>
      ))}
      {warning && <NoteWarning title={warning.t} />}

      <h2>Medicines and supplements</h2>
      <AddForm
        label="Medicine or supplement"
        placeholder="Prenatal vitamin, once a day"
        onAdd={(m) => update((s) => ({ meds: [...s.meds, m] }))}
      />
      {store.meds.map((m, i) => (
        <Entry key={`${i}-${m}`} list="meds" index={i}>
          {m}
        </Entry>
      ))}
      <p className="dim">
        Blood pressure, movements and contractions come from <a href="#logs">My logs</a>, and finished tests from{' '}
        <a href="#timeline">My timeline</a>.
      </p>

      <h2>The page to show</h2>
      <pre className="sheet">{text}</pre>
      <div className="acts">
        <CopyButton key={text} text={text} label="Copy" primary />
        <button onClick={() => window.print()}>Print or save as PDF</button>
      </div>
    </>
  );
}

function NoteWarning({ title }) {
  const actions = (
    <>
      <CallButton />
      <a className="btn" href="#urgent-signs">
        All urgent signs
      </a>
    </>
  );
  return (
    <Alert live title={title} actions={actions}>
      <p>What you wrote can be an urgent warning sign. If it is happening now, call instead of waiting for the visit.</p>
    </Alert>
  );
}
