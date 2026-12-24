import CallButton from '../components/CallButton.jsx';
import ExternalLink from '../components/ExternalLink.jsx';
import { Crisis, MentalHealthLine } from '../components/helplines.jsx';
import { AsOf } from '../components/notes.jsx';
import { signs } from '../lib/guide.js';

export default function UrgentSigns() {
  return (
    <>
      <h1 className="red">Get care immediately</h1>
      <p>For any of these, during pregnancy or in the year after birth. Say that you are pregnant, or when you gave birth.</p>
      <AsOf />
      <div className="acts">
        <CallButton />
      </div>
      <ul>
        {signs.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="ev">
        <h3>Source</h3>
        <ExternalLink href="https://www.cdc.gov/hearher/maternal-warning-signs/">CDC, Urgent Maternal Warning Signs</ExternalLink>
      </div>
      <h2>If you are struggling</h2>
      <p>
        In the USA, call or text <Crisis /> in a crisis, or call or text <MentalHealthLine /> for the National Maternal Mental
        Health Hotline. Both are open day and night.
      </p>
      <p>
        Outside the USA, change the number on the button in <a href="#my-details">My details</a>.
      </p>
    </>
  );
}
