import { AnswerLinks } from '../components/PageLink.jsx';
import { answers, STAGES } from '../lib/guide.js';
import Library from './Library.jsx';

export default function Stage({ id }) {
  if (!Object.hasOwn(STAGES, id)) return <Library />;
  return (
    <>
      <h1>{STAGES[id]}</h1>
      <AnswerLinks list={answers.filter((a) => a.stage === id)} />
    </>
  );
}
