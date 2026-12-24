import { STAGES } from '../lib/guide.js';

/** One line in a list of links. */
export function Row({ href, title, note }) {
  return (
    <a className="row" href={href}>
      <span>
        {title}
        {note && (
          <>
            <br />
            <small>{note}</small>
          </>
        )}
      </span>
    </a>
  );
}

export const AnswerLink = ({ answer }) => <Row href={`#a-${answer.id}`} title={answer.q} note={STAGES[answer.stage]} />;

export const AnswerLinks = ({ list }) => list.map((a) => <AnswerLink key={a.id} answer={a} />);
