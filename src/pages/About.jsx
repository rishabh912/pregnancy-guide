import { version } from '../../package.json';
import { AI_URL } from '../lib/aiAnswer.js';
import { answers, LAST_WEEK, safe } from '../lib/guide.js';

export default function About() {
  return (
    <>
      <h1>About</h1>
      <p>
        A study and reference guide for mothers, from trying to conceive to six weeks after birth. It has a long article for each
        week from 1 to {LAST_WEEK}, and {answers.length} topic pages. The “Is this safe?” list has {safe.length} entries.
      </p>
      <p>The cartoons and the baby’s jokes are only for fun. The facts are in the text beside them.</p>
      <h2>How answers are chosen</h2>
      <p>
        Every page comes from a fixed library. Search compares the meaning of your question with every sentence in the guide,
        using a small language model (all-MiniLM-L6-v2, changed to a smaller format, under the{' '}
        <a href="./apache-2.0.txt">Apache 2.0 license</a>) that runs on your own device, so search itself sends nothing anywhere.
        It shows the closest passage, which may not be the right one, so read around it. The text was drafted with an AI assistant
        from the sources listed on each page. In the long articles, a number marks each statement that comes from a source. Lines
        without a number are practical suggestions.
      </p>
      {AI_URL && (
        <p>
          You can also turn on answers written by an AI, for every question you search for. It gets your question and the closest
          parts of this guide. If they don’t answer the question, it uses its general knowledge, and the answer says that it isn’t
          from the guide. Every answer is marked as written by AI. Nobody reads the answers before you do, and they can be wrong,
          so check with your doctor or midwife. When a question sounds urgent, the guide’s own warning comes first. Follow the
          warning, whatever the AI writes.
        </p>
      )}
      <h2>Limits</h2>
      <p>
        This is version {version.replace(/\.0$/, '')}. No doctor or midwife has reviewed the content. Every page shows an “as of”
        date. On the long articles it is the day the oldest reading of any of their sources was made. The guide can be read
        offline, so what you see may be an older copy. Once an answer has gone too long without a recheck (6 months for
        painkillers and vaccines, 12 months for the rest), it says so. The weekly articles draw on the UK’s NHS, MedlinePlus, Mayo
        Clinic, Cleveland Clinic and the US Office on Women’s Health. Vaccine timing follows US guidance.
      </p>
      <p>
        The urgent-signs check looks at your words and their meaning, and can miss things. Never use it to decide that you are
        fine.
      </p>
      <p>
        The guide is written in its own words. It contains public sector information licensed under the{' '}
        <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener">
          Open Government Licence v3.0
        </a>
        . None of the organizations named as sources has checked or endorsed it.
      </p>
      <h2>Privacy</h2>
      <p>
        No account, ads or tracking. What you enter stays on this device{AI_URL && ', unless you turn on AI answers'}. It is kept
        in this browser, so clearing the browser’s data removes it. Safari may also clear it after a week without a visit, unless
        you add the guide to your home screen. A link you tap opens in your browser.
      </p>
      {AI_URL && (
        <p>
          With AI answers on, each question you search for, urgent ones too, is sent to Cloudflare, which runs the AI. Your logs,
          dates and saved questions are never sent. To stop one visitor using up the free allowance, answers are counted per
          internet address. The address is stored only in scrambled form, and replaced the next day. You can turn AI answers off
          under any search.
        </p>
      )}
    </>
  );
}
