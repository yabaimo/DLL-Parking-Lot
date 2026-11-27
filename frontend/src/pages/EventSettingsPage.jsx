import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorNotice } from '../components/Feedback.jsx';
import { PageHeading, SiteShell } from '../components/SiteShell.jsx';
import { formatDate } from '../components/Stats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';

export default function EventSettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [eventName, setEventName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/event-settings/').then(({ data }) => { if (active) { setSettings(data); setEventName(data.event_name || ''); } })
      .catch((err) => { if (active) setError(errorMessage(err, 'Event parking settings could not be loaded.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function update(enabled) {
    if (enabled && !eventName.trim()) {
      setError('Enter an event name before enabling event parking.');
      setMessage('');
      return;
    }
    setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await api.patch('/event-settings/update/', { event_enabled: enabled, event_name: eventName });
      setSettings(data); setMessage(`Event parking ${enabled ? 'enabled' : 'disabled'}.`);
    } catch (err) { setError(errorMessage(err, 'Event parking settings could not be updated.')); }
    finally { setBusy(false); }
  }

  return <SiteShell staff>
    <PageHeading title="Event Parking Management" subtitle="Manage temporary parking access during campus events." />
    <ErrorNotice>{error}</ErrorNotice>
    {message && <div className="success-notice" role="status">{message}</div>}
    <section className="event-settings-card">
      <div className="event-settings-header">
        <div><span className="event-settings-kicker">EVENT OPERATIONS</span><h2>Event parking status</h2></div>
        <span className={`event-status-pill ${settings?.event_enabled ? 'open' : 'closed'}`}><i />{loading ? 'Loading' : settings?.event_enabled ? 'Open' : 'Closed'}</span>
      </div>
      <p className="event-settings-intro">Opening event parking closes Front Faculty Parking to new arrivals. Disabling event parking reopens the front area.</p>
      <div className="event-settings-field">
        <label htmlFor="eventName">Event name <span className="field-hint">Required when opening parking</span></label>
        <input id="eventName" className="event-name-input" value={eventName} onChange={(event) => setEventName(event.target.value)} placeholder="Enter the event name" disabled={user?.role !== 'administrator'} />
      </div>
      <p className="event-guidance">Open event parking only when needed. Disable it when the event ends.</p>
      <div className="event-buttons">
        <button type="button" className="button primary" onClick={() => update(true)} disabled={loading || busy || user?.role !== 'administrator'}>{busy ? 'Saving…' : 'Enable Event Parking'}</button>
        <button type="button" className="button muted" onClick={() => update(false)} disabled={loading || busy || user?.role !== 'administrator'}>Disable Event Parking</button>
      </div>
      {user?.role !== 'administrator' && <p className="permission-note">Only an administrator can change event parking access.</p>}
      <div className="event-card-footer"><p className="event-impact">Changes appear on the public campus map.</p><p className="event-last-updated">Last updated: {formatDate(settings?.latest_update)}</p></div>
    </section>
    <Link className="text-link personnel-back-link" to="/personnel">Back to Personnel Dashboard</Link>
  </SiteShell>;
}
