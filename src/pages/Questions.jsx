import { CopyButton } from '../components/buttons.jsx';
import { AddForm, Entry } from '../components/lists.jsx';
import { AnswerLinks } from '../components/PageLink.jsx';
import { answers } from '../lib/guide.js';
import { addQuestion, useStore } from '../lib/store.js';

export default function Questions() {
  const { qs, saved } = useStore();
  const text = `Questions for my doctor\n\n${qs.map((q) => `- ${q}`).join('\n')}`;
  return (
    <>
      <h1>For my next visit</h1>
      <AddForm label="New question" placeholder="Write a question for your doctor" onAdd={addQuestion} />
      {qs.length > 0 ? (
        <>
          {qs.map((q, i) => (
            <Entry key={q} list="qs" index={i}>
              {q}
            </Entry>
          ))}
          <div className="acts">
            <CopyButton key={text} text={text} label="Copy my questions" />
          </div>
        </>
      ) : (
        <p className="dim">No questions yet. Add what you want to ask, so you don’t forget it at the visit.</p>
      )}
      <h2>Saved answers</h2>
      {saved.length > 0 ? (
        <AnswerLinks list={answers.filter((a) => saved.includes(a.id))} />
      ) : (
        <p className="dim">Nothing saved yet.</p>
      )}
    </>
  );
}
