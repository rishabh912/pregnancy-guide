import { useState } from 'react';
import Alert from '../components/Alert.jsx';
import CallButton from '../components/CallButton.jsx';
import ExternalLink from '../components/ExternalLink.jsx';
import { Entry } from '../components/lists.jsx';
import { duration, now, pregnancyOf, secondsSince, timeOf } from '../lib/dates.js';
import { sources } from '../lib/guide.js';
import { contractionAdvice, contractionRun, PRESSURE_ADVICE, pressureLevel } from '../lib/logs.js';
import { update, useStore } from '../lib/store.js';

const MOST_KEPT = 200;

export default function Logs() {
  return (
    <>
      <h1>My logs</h1>
      <p className="dim">
        Kept only on this device. A log can’t tell you that everything is fine. If something feels wrong, call.
      </p>
      <BloodPressure />
      <Movements />
      <Contractions />
    </>
  );
}

const sourceUrl = (title) => sources.find((s) => title.test(s.t)).u;
const CDC = sourceUrl(/High blood pressure during/);
const PREECLAMPSIA_FOUNDATION = sourceUrl(/Blood pressure log/);

function BloodPressure() {
  const { bp } = useStore();
  const [top, setTop] = useState('');
  const [bottom, setBottom] = useState('');
  const [error, setError] = useState('');

  const save = (e) => {
    e.preventDefault();
    const [s, d] = [Number(top), Number(bottom)];
    const isReading = s >= 60 && s <= 260 && d >= 30 && d <= 160 && s > d;
    if (!isReading) return setError('Check the numbers. The top number is the larger one, such as 120 over 80.');
    update((store) => ({ bp: [{ s, d, t: now() }, ...store.bp].slice(0, MOST_KEPT) }));
    setTop('');
    setBottom('');
    setError('');
  };

  return (
    <section aria-label="Blood pressure">
      <h2>Blood pressure</h2>
      <form className="bp" onSubmit={save}>
        <label>
          Top number
          <input inputMode="numeric" placeholder="120" value={top} onChange={(e) => setTop(e.target.value)} />
        </label>
        <label>
          Bottom number
          <input inputMode="numeric" placeholder="80" value={bottom} onChange={(e) => setBottom(e.target.value)} />
        </label>
        <button className="pri">Save</button>
      </form>
      <p className="red" role="alert">
        {error}
      </p>
      {bp.length > 0 && <LatestReading reading={bp[0]} />}
      <p className="dim">
        Whatever the number, call right away for a bad headache, vision changes, belly pain, trouble breathing, or a swollen face
        or hands. Sit still for 3 to 5 minutes first, feet flat, arm at heart height. <ExternalLink href={CDC}>CDC</ExternalLink>,{' '}
        <ExternalLink href={PREECLAMPSIA_FOUNDATION}>Preeclampsia Foundation</ExternalLink>
      </p>
      {bp.slice(0, 10).map((x, i) => (
        <Entry key={x.t} list="bp" index={i} note={timeOf(x.t)}>
          {x.s}/{x.d}
        </Entry>
      ))}
    </section>
  );
}

function LatestReading({ reading: { s, d } }) {
  const level = pressureLevel(s, d);
  if (!level)
    return (
      <p>
        <strong>
          {s}/{d}.
        </strong>{' '}
        {PRESSURE_ADVICE[0]}
      </p>
    );
  const actions = (
    <>
      {level > 1 && <CallButton />}
      <a className="btn" href="#a-preeclampsia">
        About high blood pressure
      </a>
    </>
  );
  return (
    <Alert live title={`${s}/${d}`} actions={actions}>
      <p>{PRESSURE_ADVICE[level]}</p>
    </Alert>
  );
}

function Movements() {
  const { mov, run } = useStore();
  const [less, setLess] = useState(false);
  const isRunning = run?.k === 'mov';
  const finish = () => update((store) => ({ mov: [{ n: run.n, t: run.t, d: secondsSince(run.t) }, ...store.mov], run: null }));

  return (
    <section aria-label="Baby’s movements">
      <h2>Baby’s movements</h2>
      <p>There is no normal number. Get to know your baby’s own pattern.</p>
      {isRunning ? (
        <>
          <p className="big">{run.n}</p>
          <div className="acts">
            <button className="pri tap" onClick={() => update({ run: { ...run, n: run.n + 1 } })}>
              I felt a movement
            </button>
            <button onClick={finish}>Finish</button>
          </div>
        </>
      ) : (
        <div className="acts">
          <button onClick={() => update({ run: { k: 'mov', n: 0, t: now() } })}>Start noticing</button>
          <button className="urg" onClick={() => setLess(true)}>
            Less than usual
          </button>
        </div>
      )}
      {less && (
        <Alert live title="Call right away, day or night" actions={<CallButton />}>
          <p>
            If movements slow, stop or feel different, call your doctor, midwife or hospital now. Don’t wait to count, and don’t
            try a cold drink first.
          </p>
        </Alert>
      )}
      {mov.slice(0, 7).map((x, i) => (
        <Entry key={x.t} list="mov" index={i} note={timeOf(x.t)}>
          {x.n} movement{x.n === 1 ? '' : 's'} in {duration(x.d)}
        </Entry>
      ))}
    </section>
  );
}

function Contractions() {
  const store = useStore();
  const { con, run } = store;
  const isRunning = run?.k === 'con';
  const latest = contractionRun(con);
  const advice = contractionAdvice(latest, pregnancyOf(store)?.w);
  const tap = () =>
    update(
      isRunning
        ? { con: [{ s: run.t, d: Math.max(1, secondsSince(run.t)) }, ...con].slice(0, MOST_KEPT), run: null }
        : { run: { k: 'con', t: now() } },
    );

  return (
    <section aria-label="Contractions">
      <h2>Contractions</h2>
      {advice.level > 0 && (
        <Alert live title={advice.level > 1 ? 'Call now' : 'Time to call?'} actions={<CallButton />}>
          <p>{advice.text}</p>
        </Alert>
      )}
      <div className="acts">
        <button className="pri tap" onClick={tap}>
          {isRunning ? 'It has stopped' : 'It has started'}
        </button>
      </div>
      {latest.count > 1 && (
        <p>
          <strong>{latest.count} in this run.</strong> About {duration(latest.gap)} apart, lasting about {duration(latest.length)}
          .
        </p>
      )}
      <p className="dim">
        Go in or call at once if your waters break, you bleed, the pain is constant, or the baby moves less, whatever the timing
        says. <a href="#a-labor-signs">Signs of labor</a>
      </p>
      {con.slice(0, 12).map((x, i) => (
        <Entry key={x.s} list="con" index={i} note={timeOf(x.s)}>
          {duration(x.d)} long
        </Entry>
      ))}
    </section>
  );
}
