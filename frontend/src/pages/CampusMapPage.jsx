import { useMemo, useState } from 'react';
import { CampusMapDiagram, ParkingSlotPicker, StatusBadge } from '../components/ParkingDiagram.jsx';
import { ErrorNotice } from '../components/Feedback.jsx';
import { PageHeading, SiteShell } from '../components/SiteShell.jsx';
import { formatDate } from '../components/Stats.jsx';
import { useParkingData } from '../context/ParkingDataContext.jsx';

function isAreaClosed(area) {
  return area?.area_type === 'event' ? !area.event_enabled : Boolean(area?.temporarily_closed);
}

export default function CampusMapPage() {
  const { areas, slots, error } = useParkingData();
  const [selectedId, setSelectedId] = useState(null);
  const selected = slots.find((slot) => slot.id === selectedId);
  const selectedArea = areas.find((area) => area.area_code === selected?.area_code);
  const selectedClosed = isAreaClosed(selectedArea);

  const areasWithSlots = useMemo(() => areas.map((area) => ({
    ...area,
    slots: slots.filter((slot) => slot.area_code === area.area_code),
  })), [areas, slots]);
  const mobileAreas = [...areasWithSlots].sort((a, b) => Number(isAreaClosed(a)) - Number(isAreaClosed(b)));

  return <SiteShell>
    <PageHeading title="Campus Parking Layout" subtitle={<>
      <span className="desktop-slot-view">Parking areas and live slot status · schematic, not to scale</span>
      <span className="mobile-slot-view">Check live parking availability by area.</span>
    </>} />
    <ErrorNotice>{error}</ErrorNotice>
    <div className="mobile-slot-view campus-slot-view">
      {mobileAreas.map((area) => <div className="map-card" key={area.area_code}>
        <ParkingSlotPicker areaName={area.area_name} slots={area.slots} selectedId={selectedId} onSelect={(slot) => setSelectedId(slot.id)} closed={isAreaClosed(area)} />
        {area.area_code === selectedArea?.area_code && <section className="slot-information mobile-slot-information" aria-label="Slot information" aria-live="polite">
          <strong>{selected.slot_code}</strong> <StatusBadge status={selected.status} closed={selectedClosed} />
          <p>Last updated: {formatDate(selected.last_updated_at)}</p>
        </section>}
      </div>)}
      {!areas.length && <p className="inline-state">No active parking areas are configured yet.</p>}
    </div>
    <div className="campus-layout-grid desktop-slot-view">
      <section className="campus-map-card"><CampusMapDiagram areas={areas} slots={slots} selectedId={selectedId} onSelect={(slot) => setSelectedId(slot.id)} /></section>
      <aside className="campus-information">
        <section className="information-block"><h2>Parking Areas</h2>
          {areasWithSlots.map((area) => <button className={`area-info-button ${area.area_code === selectedArea?.area_code ? 'selected' : ''}`} type="button" key={area.area_code} onClick={() => setSelectedId(area.slots[0]?.id ?? null)}>
            <strong>{area.area_name}</strong>
            <span>{area.total_slots} {area.is_provisional ? 'provisional ' : ''}slots{area.area_type === 'event' ? ` · ${area.event_enabled ? 'open' : 'closed'}` : area.temporarily_closed ? ' · closed during event' : ''}</span>
          </button>)}
          {!areas.length && <p className="inline-state">No active parking areas are configured yet.</p>}
        </section>
        <section className="information-block slot-information"><h2>Slot Information</h2>
          {selected ? <><p>Area: <strong>{selected.area_name}</strong></p><p>Slot ID: <strong>{selected.slot_code}</strong></p><p>Status: <StatusBadge status={selected.status} closed={selectedClosed} /></p><p>Last updated: {formatDate(selected.last_updated_at)}</p></> : <><p>Area: —</p><p>Slot ID: —</p><p>Status: —</p><p>Last updated: —</p></>}
        </section>
      </aside>
    </div>
  </SiteShell>;
}
