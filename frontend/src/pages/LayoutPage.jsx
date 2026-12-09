import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorNotice } from '../components/Feedback.jsx';
import { ParkingAreaDiagram, ParkingSlotPicker, StatusBadge } from '../components/ParkingDiagram.jsx';
import { PageHeading, SiteShell } from '../components/SiteShell.jsx';
import { Stats, formatDate } from '../components/Stats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useParkingData } from '../context/ParkingDataContext.jsx';

export default function LayoutPage() {
  const { summary, areas, slots, loading, error } = useParkingData();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedAreaCode = searchParams.get('area');
  const defaultArea = areas.find((area) => area.area_type !== 'event') || areas[0];
  const area = areas.find((item) => item.area_code === requestedAreaCode) || defaultArea;
  const areaSlots = useMemo(() => slots.filter((slot) => slot.area_code === area?.area_code), [slots, area?.area_code]);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (!areaSlots.some((slot) => slot.id === selectedId)) setSelectedId(areaSlots[0]?.id ?? null);
  }, [areaSlots, selectedId]);

  const selected = areaSlots.find((slot) => slot.id === selectedId);
  const selectedClosed = area?.area_type === 'event' && !area.event_enabled;
  const areaClosed = selectedClosed || Boolean(area?.temporarily_closed);

  function chooseArea(event) {
    const code = event.target.value;
    setSearchParams(code ? { area: code } : {}, { replace: true });
  }

  return <SiteShell staff={Boolean(user)}>
    <PageHeading title={user ? 'Parking Slots' : 'Parking Layout'} subtitle={area?.area_name || 'Explore active campus parking areas'} />
    <ErrorNotice>{error}</ErrorNotice>
    {areas.length > 1 && <div className="area-switcher"><label htmlFor="parking-area">Parking area</label><select id="parking-area" value={area?.area_code || ''} onChange={chooseArea}>{areas.map((item) => <option key={item.area_code} value={item.area_code}>{item.area_name}</option>)}</select></div>}
    <Stats summary={summary} />
    <div className="layout-grid">
      <div className="map-card">
        <div className="desktop-slot-view"><ParkingAreaDiagram areaName={area?.area_name || 'Parking Area'} slots={areaSlots} selectedId={selectedId} onSelect={(slot) => setSelectedId(slot.id)} closed={areaClosed} gridLayout={area?.area_type === 'event'} /></div>
        <div className="mobile-slot-view"><ParkingSlotPicker areaName={area?.area_name || 'Parking Area'} slots={areaSlots} selectedId={selectedId} onSelect={(slot) => setSelectedId(slot.id)} closed={areaClosed} showOccupiedWhenClosed /></div>
      </div>
      <aside className="slot-details">
        <h2>Slot Details</h2>
        {selected ? <>
          <span className="field-label">Selected Slot</span>
          <strong className="selected-slot-code">{selected.slot_code}</strong>
          <p className="detail-area">{selected.area_name}</p>
          <StatusBadge status={selected.status} closed={areaClosed && selected.status !== 'occupied'} />
          <p className="detail-time">Last updated: {formatDate(selected.last_updated_at)}</p>
        </> : <p className="empty-detail">{loading ? 'Loading parking slots…' : area ? 'No active slots are configured for this area.' : 'No active parking areas are configured yet.'}</p>}
        <Link className="button muted details-bottom" to={user ? '/personnel' : '/'}>{user ? 'Back to Personnel Dashboard' : 'Back to Home'}</Link>
      </aside>
    </div>
  </SiteShell>;
}
