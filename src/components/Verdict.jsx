const LABEL = {
  ok: ['Usually fine', '✓'],
  limit: ['Fine with limits', '!'],
  avoid: ['Best avoided', '✕'],
  ask: ['Ask first', '?'],
};

export default function Verdict({ value }) {
  const [text, sign] = LABEL[value];
  return (
    <b className={`vd ${value}`}>
      <i aria-hidden="true">{sign}</i>
      {text}
    </b>
  );
}
