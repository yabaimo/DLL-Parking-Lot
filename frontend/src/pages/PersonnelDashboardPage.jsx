import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorNotice } from '../components/Feedback.jsx';
import { ParkingAreaDiagram, ParkingSlotPicker, StatusBadge } from '../components/ParkingDiagram.jsx';
import { PageHeading, SiteShell } from '../components/SiteShell.jsx';
import { Stats, formatDate } from '../components/Stats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useParkingData } from '../context/ParkingDataContext.jsx';
import { api, errorMessage } from '../services/api.js';

export default function PersonnelDashboardPage() {
  const { summary, areas, slots, refresh, error } = useParkingData();
  const { user } = useAuth();
  const defaultArea = areas.find((area) => area.area_type === 'event' && area.event_enabled)
    || areas.find((area) => area.area_type !== 'event' && !area.temporarily_closed)
    || areas[0];
  const [areaCode, setAreaCode] = useState('');
  const area = areas.find((item) => item.area_code === areaCode) || defaultArea;
  const areaSlots = useMemo(() => slots.filter((slot) => slot.area_code === area?.area_code), [slots, area?.area_code]);
  const [selectedId, setSelectedId] = useState(null);
  const slotEditor = useRef(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [activity, setActivity] = useState([]);
  const [activeVehicles, setActiveVehicles] = useState([]);
  const [plate, setPlate] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const selected = areaSlots.find((slot) => slot.id === selectedId);
  const selectedVehicle = activeVehicles.find((record) => record.parking_slot === selected?.id);
  const canRecordSelectedExit = selectedVehicle && (user?.role === 'administrator' || selectedVehicle.recorded_by === user?.id);
  const eventAreaClosed = area?.area_type === 'event' && !area.event_enabled;
  const frontAreaClosed = Boolean(area?.temporarily_closed);
  const areaTemporarilyClosed = frontAreaClosed || eventAreaClosed;

  function selectMobileSlot(slot) {
    setSelectedId(slot.id);
    slotEditor.current?.focus({ preventScroll: true });
    slotEditor.current?.scrollIntoView({ block: 'start' });
  }

  const fetchActiveVehicles = useCallback(async () => {
    const { data } = await api.get('/vehicle-records/?active=true');
    return data;
  }, []);

  useEffect(() => {
    if (!areaSlots.some((slot) => slot.id === selectedId)) setSelectedId(areaSlots[0]?.id ?? null);
  }, [areaSlots, selectedId]);

  useEffect(() => {
    let active = true;
    let timer;
    let inFlight = false;
    async function pollActivity() {
      if (inFlight) return;
      inFlight = true;
      try {
        const { data } = await api.get('/reports/status-history/');
        if (active) setActivity(data.slice(0, 3));
      } catch { /* Recent status history is optional. */ }
      finally { inFlight = false; if (active) timer = window.setTimeout(pollActivity, 5000); }
    }
    pollActivity();
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    let active = true;
    let timer;
    let inFlight = false;
    async function pollActiveVehicles() {
      if (inFlight) return;
      inFlight = true;
      try {
        const records = await fetchActiveVehicles();
        if (active) setActiveVehicles(records);
      } catch (err) {
        if (active) setUpdateError(errorMessage(err, 'Active vehicle records could not be loaded.'));
      } finally {
        inFlight = false;
        if (active) timer = window.setTimeout(pollActiveVehicles, 5000);
      }
    }
    pollActiveVehicles();
    return () => { active = false; window.clearTimeout(timer); };
  }, [fetchActiveVehicles]);

  async function refreshAfterVehicleChange() {
    const [dataResult] = await Promise.allSettled([refresh(), fetchActiveVehicles().then(setActiveVehicles)]);
    if (dataResult.status === 'rejected') setUpdateError('Vehicle action saved, but the parking summary could not refresh yet.');
  }

  async function recordEntry(event) {
    event.preventDefault();
    if (!selected || selected.status !== 'available' || areaTemporarilyClosed) return;
    setBusy(true); setNotice(''); setUpdateError('');
    const recordedPlate = plate.trim().toUpperCase();
    try {
      await api.post('/vehicle-records/entry/', { parking_slot: selected.id, plate_number: recordedPlate, vehicle_type: vehicleType });
      setPlate('');
      setNotice(`Entry recorded for ${recordedPlate} in ${selected.slot_code}.`);
      await refreshAfterVehicleChange();
    } catch (err) { setUpdateError(errorMessage(err, 'Vehicle entry could not be recorded.')); }
    finally { setBusy(false); }
  }

  async function recordExit() {
    if (!selectedVehicle) return;
    setBusy(true); setNotice(''); setUpdateError('');
    try {
      await api.post(`/vehicle-records/${selectedVehicle.id}/exit/`);
      setNotice(`Exit recorded for ${selectedVehicle.plate_number} from ${selected.slot_code}.`);
      await refreshAfterVehicleChange();
    } catch (err) { setUpdateError(errorMessage(err, 'Vehicle exit could not be recorded.')); }
    finally { setBusy(false); }
  }

  async function updateSlotStatus(nextStatus) {
    if (!selected || (areaTemporarilyClosed && nextStatus !== 'available')) return;
    setBusy(true); setNotice(''); setUpdateError('');
    try {
      await api.patch(`/parking-slots/${selected.id}/status/`, { status: nextStatus });
      setNotice(`${selected.slot_code} marked ${nextStatus}.`);
      await refresh().catch(() => {});
    } catch (err) { setUpdateError(errorMessage(err, 'The parking status could not be updated.')); }
    finally { setBusy(false); }
  }

  return <SiteShell staff>
    <PageHeading title="Personnel Dashboard" subtitle="Manage live parking occupancy" action={user?.role === 'administrator' && <Link className="button primary heading-button" to="/personnel/event-settings">Event Settings</Link>} />
    <ErrorNotice>{error}</ErrorNotice>
    <Stats summary={summary} />
    {areas.some((item) => item.area_type === 'event' && item.event_enabled) && <div className="event-mode-banner"><span className="event-banner-dot" /><span><strong>Event mode is active.</strong> Event Parking is open; Front Faculty Parking is closed to new arrivals.</span></div>}
    {areas.length > 1 && <div className="area-switcher"><label htmlFor="personnel-area">Parking area</label><select id="personnel-area" value={area?.area_code || ''} onChange={(event) => { setAreaCode(event.target.value); setSelectedId(null); }}>{areas.map((item) => <option key={item.area_code} value={item.area_code}>{item.area_name}{item.temporarily_closed ? ' (Closed during event)' : item.area_type === 'event' ? item.event_enabled ? ' (Open for event)' : ' (Closed)' : ''}</option>)}</select></div>}
    <div className="layout-grid personnel-layout-grid">
      <div className="map-card">
        <div className="desktop-slot-view"><ParkingAreaDiagram areaName={`${area?.area_name || 'Parking Area'}${areaTemporarilyClosed ? ' · CLOSED' : area?.area_type === 'event' && area.event_enabled ? ' · OPEN' : ''}`} slots={areaSlots} selectedId={selectedId} onSelect={(slot) => setSelectedId(slot.id)} closed={Boolean(areaTemporarilyClosed)} gridLayout={area?.area_type === 'event'} /></div>
        <div id="personnel-slots" className="mobile-slot-view" tabIndex={-1}><ParkingSlotPicker areaName={area?.area_name || 'Parking Area'} slots={areaSlots} selectedId={selectedId} onSelect={selectMobileSlot} closed={areaTemporarilyClosed} showOccupiedWhenClosed /></div>
      </div>
      <aside id="personnel-slot-details" className="slot-details status-editor" ref={slotEditor} tabIndex={-1} aria-labelledby="personnel-slot-title">
        <div className="slot-editor-heading">
          <h2 id="personnel-slot-title">Selected Slot</h2>
          <a className="mobile-slot-view slot-back-link" href="#personnel-slots">Back to slots</a>
        </div>
        <ErrorNotice>{updateError}</ErrorNotice>
        {notice && <div className="success-notice" role="status">{notice}</div>}
        {selected ? <>
          <strong className="selected-row">{selected.slot_code}</strong>
          <p className="current-status">Current status <StatusBadge status={selected.status} closed={areaTemporarilyClosed && selected.status !== 'occupied'} /></p>
          {(eventAreaClosed && !(selected.status === 'occupied' && selectedVehicle)) || (frontAreaClosed && selected.status !== 'occupied') ? <div className="slot-action-note">{frontAreaClosed ? 'Front Faculty Parking is closed while event parking is open. Use the event parking area for new arrivals.' : 'Event parking is closed. Reopen it before recording activity.'}</div> : selected.status === 'available' ? <>
            <form className="slot-entry-form" onSubmit={recordEntry}>
              <h3>Record vehicle entry</h3>
              <label htmlFor="slot-plate">Plate number</label>
              <input id="slot-plate" autoCapitalize="characters" spellCheck={false} value={plate} onChange={(event) => setPlate(event.target.value.toUpperCase())} placeholder="e.g. ABC 1234" maxLength={24} required disabled={busy} />
              <label htmlFor="slot-vehicle-type">Vehicle type</label>
              <select id="slot-vehicle-type" value={vehicleType} onChange={(event) => setVehicleType(event.target.value)} disabled={busy}>
                <option>Car</option><option>Motorcycle</option><option>Other</option>
              </select>
              <button className="button primary confirm-status" type="submit" disabled={busy}>{busy ? 'Recording…' : 'Record Entry'}</button>
              <p className="slot-action-note">Recording entry automatically marks this slot occupied.</p>
            </form>
            {user?.role === 'administrator' && <button className="button muted slot-secondary-action" type="button" onClick={() => updateSlotStatus('unverified')} disabled={busy}>Mark Unverified</button>}
          </> : selected.status === 'occupied' ? selectedVehicle ? <div className="selected-vehicle-card">
            <span className="vehicle-card-label">Vehicle in this slot</span>
            <strong>{selectedVehicle.plate_number}</strong>
            <span>{selectedVehicle.vehicle_type || 'Vehicle'} · Entered {formatDate(selectedVehicle.entry_time)}</span>
            {canRecordSelectedExit ? <>
              <button className="button primary confirm-status" type="button" onClick={recordExit} disabled={busy}>{busy ? 'Recording…' : 'Record Exit'}</button>
              <p className="slot-action-note">Recording exit automatically marks this slot available.</p>
            </> : <p className="slot-action-note">Only the account that recorded this entry or an administrator can record its exit.</p>}
          </div> : <div className="slot-reconcile-card">
            <strong>No active vehicle record</strong>
            <p>This slot was marked occupied without a recorded entry.</p>
            <button className="button muted" type="button" onClick={() => updateSlotStatus('available')} disabled={busy}>{busy ? 'Updating…' : 'Mark Available'}</button>
          </div> : <div className="slot-reconcile-card">
            <strong>Slot status needs verification</strong>
            <p>Confirm the space is clear before making it available for a vehicle entry.</p>
            <button className="button primary" type="button" onClick={() => updateSlotStatus('available')} disabled={busy}>{busy ? 'Updating…' : 'Verify as Available'}</button>
          </div>}
        </> : <p className="empty-detail">{area ? 'No active slots are configured for this area.' : 'No active parking areas are configured yet.'}</p>}
        <section className="recent-activity" aria-label="Recent parking activity">
          <h3>Recent Parking Activity</h3>
          {activity.length ? activity.map((item) => <div className="recent-activity-row" key={item.id}><span>{item.slot_code}: {item.previous_status ? `${item.previous_status} → ` : ''}{item.new_status}</span><time>{formatDate(item.created_at)}</time></div>) : <span className="recent-empty">No recent status changes.</span>}
        </section>
        <div className="recent-activity-link"><span>{selected ? `Slot updated ${formatDate(selected.last_updated_at)}` : 'Select a slot to view its details'}</span></div>
      </aside>
    </div>
  </SiteShell>;
}
