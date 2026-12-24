import { Row } from '../components/PageLink.jsx';
import SearchForm from '../components/SearchForm.jsx';
import { answers, STAGES } from '../lib/guide.js';

export default function Library() {
  return (
    <>
      <h1>Library</h1>
      <SearchForm />
      <Row href="#a-z" title="A to Z of everything" note={`${answers.length} pages`} />
      {Object.entries(STAGES).map(([id, title]) => (
        <Row key={id} href={`#s-${id}`} title={title} note={`${answers.filter((a) => a.stage === id).length} topics`} />
      ))}
    </>
  );
}
