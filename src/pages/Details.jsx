import { useState } from 'react';
import { day, dueFromPeriod, pregnancy, todayDay } from '../lib/dates.js';
import { go } from '../lib/router.js';
import { deleteEverything, update, useStore } from '../lib/store.js';

export default function Details() {
  const store = useStore();
  const [stage, setStage] = useState(store.stage);
  const [due, setDue] = useState(store.stage === 'pregnant' ? store.date : '');
  const [period, setPeriod] = useState('');
  const [birth, setBirth] = useState(store.stage === 'born' ? store.date : '');
  const [number, setNumber] = useState(store.num);
  const [size, setSize] = useState(store.size);
  const [toon, setToon] = useState(store.toon);
  const [error, setError] = useState('');

  const changePeriod = (value) => {
    setPeriod(value);
    if (value) setDue(dueFromPeriod(value));
  };

  const submit = (e) => {
    e.preventDefault();
    const num = number.replace(/[^\d+]/g, '');
    const problem = check({ stage, due, birth, num });
    setError(problem);
    if (problem) return;
    // A pause keeps the date, so updates can be turned back on.
    const date = { pregnant: due, born: birth, pause: store.date }[stage] ?? '';
    update({ stage, date, num, size, toon });
    go('home');
  };

  return (
    <form onSubmit={submit} noValidate>
      <h1>My details</h1>
      <p className="dim">Kept only on this device.</p>

      <label htmlFor="stage">Where are you now?</label>
      <select id="stage" value={stage} onChange={(e) => setStage(e.target.value)}>
        <option value="">Just looking</option>
        <option value="ttc">Trying to conceive</option>
        <option value="pregnant">Pregnant</option>
        <option value="born">Baby has been born</option>
        <option value="pause">Pause weekly updates (after a loss, or for a break)</option>
      </select>

      {stage === 'pregnant' && (
        <>
          <label htmlFor="due">Due date</label>
          <input type="date" id="due" value={due} onChange={(e) => setDue(e.target.value)} />
          <label htmlFor="period">Or first day of your last period</label>
          <input type="date" id="period" value={period} onChange={(e) => changePeriod(e.target.value)} />
          <p className="dim">This adds 280 days to estimate your due date. If a scan gave you a different date, use that one.</p>
        </>
      )}
      {stage === 'born' && (
        <>
          <label htmlFor="birth">Birth date</label>
          <input type="date" id="birth" value={birth} onChange={(e) => setBirth(e.target.value)} />
        </>
      )}

      <label htmlFor="number">Emergency number</label>
      <input id="number" inputMode="tel" value={number} onChange={(e) => setNumber(e.target.value)} />

      <label htmlFor="size">Text size</label>
      <select id="size" value={size} onChange={(e) => setSize(e.target.value)}>
        <option value="">Standard</option>
        <option value="l">Large</option>
        <option value="x">Extra large</option>
      </select>

      <label htmlFor="toons">Cartoons</label>
      <select id="toons" value={toon} onChange={(e) => setToon(e.target.value)}>
        <option value="">On</option>
        <option value="off">Off</option>
      </select>

      <p role="alert" className="red">
        {error}
      </p>
      <div className="acts">
        <button className="pri">Save</button>
        <DeleteButton />
      </div>
    </form>
  );
}

function check({ stage, due, birth, num }) {
  if (!num) return 'Enter an emergency number.';
  if (stage === 'pregnant' && (!due || !pregnancy(due, todayDay())))
    return 'Check the date. It should be a due date within the next 40 weeks, or a period within the last 42 weeks.';
  if (stage === 'born' && (!birth || day(birth) > todayDay())) return 'Check the birth date. It can’t be in the future.';
  return '';
}

function DeleteButton() {
  const [asked, setAsked] = useState(false);
  const click = () => {
    if (!asked) return setAsked(true);
    deleteEverything();
    go('home');
  };
  return (
    <button type="button" onClick={click}>
      {asked ? 'Tap again to delete everything' : 'Delete all my data'}
    </button>
  );
}
