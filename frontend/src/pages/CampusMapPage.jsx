import { useMemo, useState } from 'react';
import { CampusMapDiagram, StatusBadge } from '../components/ParkingDiagram.jsx';
import { ErrorNotice } from '../components/Feedback.jsx';
import { PageHeading, SiteShell } from '../components/SiteShell.jsx';
import { formatDate } from '../components/Stats.jsx';
import { useParkingData } from '../context/ParkingDataContext.jsx';

export default function CampusMapPage() {
  const { areas, slots, error } = useParkingData();
  const [selectedId, setSelectedId] = useState(null);
  const selected = slots.find((slot) => slot.id === selectedId);
  const selectedArea = areas.find((area) => area.area_code === selected?.area_code);
  const selectedClosed = selectedArea?.area_type === 'event' ? !selectedArea.event_enabled : Boolean(selectedArea?.temporarily_closed);

  const areasWithSlots = useMemo(() => areas.map((area) => ({
    ...area,
    slots: slots.filter((slot) => slot.area_code === area.area_code),
  })), [areas, slots]);

  return <SiteShell>
    <PageHeading title="Campus Parking Layout" subtitle="Parking areas and live slot status · schematic, not to scale" />
    <ErrorNotice>{error}</ErrorNotice>
    <div className="campus-layout-grid">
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
