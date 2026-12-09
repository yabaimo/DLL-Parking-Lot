import { useMemo } from 'react';

const statusStyle = {
  available: { fill: '#E0F4E8', stroke: '#16854C', text: '#16854C', label: 'Available' },
  occupied: { fill: '#FCE5E5', stroke: '#D93636', text: '#D93636', label: 'Occupied' },
  unverified: { fill: '#E5E9EF', stroke: '#65758A', text: '#526171', label: 'Unverified' },
  closed: { fill: '#E5E9EF', stroke: '#65758A', text: '#65758A', label: 'Closed' },
};

function Slot({ slot, x, y, width, height, selected, onSelect, closed = false, rotation = 0 }) {
  const status = closed ? 'closed' : (slot.status || 'unverified');
  const color = statusStyle[status] || statusStyle.unverified;
  const textTop = height * 0.44;
  const handleKey = (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect?.(slot); }
  };
  return <g className="svg-slot" role="button" tabIndex="0" aria-label={`${slot.slot_code}, ${color.label}`} aria-pressed={selected} transform={rotation ? `rotate(${rotation} ${x + width / 2} ${y + height / 2})` : undefined} onClick={() => onSelect?.(slot)} onKeyDown={handleKey}>
    <rect x={x} y={y} width={width} height={height} fill={color.fill} stroke={selected ? '#3478E5' : color.stroke} strokeWidth={selected ? 2.5 : 1} />
    <text x={x + width / 2} y={y + textTop} className="svg-slot-code" fill={color.text}>{slot.slot_code}</text>
    <text x={x + width / 2} y={y + height * 0.76} className="svg-slot-status" fill={color.text}>{color.label}</text>
  </g>;
}

function sorted(slots = []) {
  return [...slots].sort((a, b) => a.display_order - b.display_order || a.slot_code.localeCompare(b.slot_code));
}

function layoutSlots(slots, bounds, useStoredLayout = true) {
  if (!slots.length) return [];
  const coordinates = slots.map((slot) => ({ x: Number(slot.position_x), y: Number(slot.position_y) }));
  const valid = coordinates.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  const xValues = coordinates.map((point) => point.x);
  const yValues = coordinates.map((point) => point.y);
  const xRange = Math.max(...xValues) - Math.min(...xValues);
  const yRange = Math.max(...yValues) - Math.min(...yValues);
  const hasMapCoordinates = useStoredLayout && valid && (xRange > 0 || yRange > 0);

  if (!hasMapCoordinates) {
    const columns = Math.max(1, Math.floor((bounds.width + bounds.gap) / (bounds.slotWidth + bounds.gap)));
    const gridWidth = columns * bounds.slotWidth + (columns - 1) * bounds.gap;
    const offsetX = Math.max(0, (bounds.width - gridWidth) / 2);
    return slots.map((slot, index) => ({
      slot,
      x: bounds.x + offsetX + (index % columns) * (bounds.slotWidth + bounds.gap),
      y: bounds.y + Math.floor(index / columns) * (bounds.slotHeight + bounds.gap),
    }));
  }

  const minX = Math.min(...xValues);
  const minY = Math.min(...yValues);
  const spreadX = bounds.width - bounds.slotWidth;
  const spreadY = bounds.height - bounds.slotHeight;
  const scaleX = xRange ? Math.max(1, spreadX / xRange) : 1;
  const scaleY = yRange ? Math.max(1, spreadY / yRange) : 1;
  return slots.map((slot, index) => ({
    slot,
    x: bounds.x + (xRange ? (coordinates[index].x - minX) * scaleX : 0),
    y: bounds.y + (yRange ? (coordinates[index].y - minY) * scaleY : 0),
  }));
}

export function ParkingAreaDiagram({ areaName = 'Parking Area', slots = [], selectedId, onSelect, closed = false, gridLayout = false }) {
  const ordered = useMemo(() => sorted(slots), [slots]);
  const coordinates = ordered.map((slot) => ({ x: Number(slot.position_x), y: Number(slot.position_y) }));
  const validCoordinates = coordinates.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  const xValues = coordinates.map((point) => point.x);
  const yValues = coordinates.map((point) => point.y);
  const xRange = xValues.length ? Math.max(...xValues) - Math.min(...xValues) : 0;
  const yRange = yValues.length ? Math.max(...yValues) - Math.min(...yValues) : 0;
  const hasStoredLayout = !gridLayout && validCoordinates && (xRange > 0 || yRange > 0);
  const positions = useMemo(() => layoutSlots(ordered, {
    x: 46, y: 135, width: 558, height: 230, slotWidth: 108, slotHeight: 52, gap: 12,
  }, !gridLayout), [ordered, gridLayout]);
  const viewWidth = hasStoredLayout ? Math.max(650, Math.ceil(46 + xRange * Math.max(1, 450 / (xRange || 1)) + 108 + 46)) : 650;
  const lastSlotBottom = positions.length ? Math.max(...positions.map(({ y }) => y + 52)) : 135;
  const roadY = Math.max(200, lastSlotBottom + 58);
  const legendY = roadY + 62;
  const viewHeight = Math.max(hasStoredLayout ? 510 : 430, legendY + 46);
  return <svg className="parking-svg" style={viewWidth > 650 ? { minWidth: `${viewWidth}px` } : undefined} viewBox={`0 0 ${viewWidth} ${viewHeight}`} preserveAspectRatio="xMidYMin meet" role="group" aria-label={`${areaName} layout`}>
    <text x="20" y="32" className="svg-card-title">{areaName}</text>
    <rect x="41" y="60" width="565" height="55" fill="#D9CBB9" />
    <text x="323.5" y="94" className="svg-building-label">DLL MAIN BUILDING</text>
    {positions.map(({ slot, x, y }) => <Slot key={slot.id} slot={slot} x={x} y={y} width={108} height={52} rotation={Number(slot.rotation) || 0} selected={selectedId === slot.id} onSelect={onSelect} closed={closed} />)}
    {!positions.length && <text x="325" y="240" className="svg-campus-label">No active slots in this area</text>}
    <text x="323.5" y={roadY - 23} className="svg-entrance">↑ ENTRANCE</text>
    <rect x="41" y={roadY} width="565" height="36" fill="#526171" />
    <text x="323.5" y={roadY + 23} className="svg-road-label">MAIN ROAD</text>
    <g className="svg-legend">
      <rect x="46" y={legendY} width="12" height="12" fill="#16854C" /><text x="64" y={legendY + 11}>Available</text>
      <rect x="156" y={legendY} width="12" height="12" fill="#D93636" /><text x="174" y={legendY + 11}>Occupied</text>
      <rect x="266" y={legendY} width="12" height="12" fill="#65758A" /><text x="284" y={legendY + 11}>Unverified</text>
    </g>
  </svg>;
}

function areaPanelHeight(area, slots) {
  const slotCount = slots.filter((slot) => slot.area_code === area.area_code).length;
  return Math.max(142, 64 + Math.ceil(slotCount / 3) * 54);
}

export function CampusMapDiagram({ areas = [], slots = [], selectedId, onSelect }) {
  const orderedAreas = useMemo(() => [...areas].sort((a, b) => a.area_name.localeCompare(b.area_name)), [areas]);
  const columns = orderedAreas.length > 1 ? 2 : 1;
  const canvasWidth = 714;
  const margin = 18;
  const gap = 14;
  const panelWidth = (canvasWidth - margin * 2 - gap * (columns - 1)) / columns;
  const rowCount = Math.ceil(orderedAreas.length / columns);
  const rowHeights = Array.from({ length: rowCount }, (_, row) => Math.max(
    142,
    ...orderedAreas.slice(row * columns, row * columns + columns).map((area) => areaPanelHeight(area, slots)),
  ));
  const rowTops = rowHeights.map((_, row) => margin + rowHeights.slice(0, row).reduce((sum, height) => sum + height + gap, 0));
  const canvasHeight = Math.max(250, margin * 2 + rowHeights.reduce((sum, height) => sum + height, 0) + gap * Math.max(0, rowCount - 1) + 42);

  return <svg className="campus-svg" viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} preserveAspectRatio="xMidYMin meet" role="group" aria-label="Campus parking areas and slot status">
    {orderedAreas.map((area, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = margin + column * (panelWidth + gap);
      const y = rowTops[row];
      const areaSlots = sorted(slots.filter((slot) => slot.area_code === area.area_code));
      const slotWidth = Math.min(90, (panelWidth - 36) / 3 - 5);
      const slotGap = (panelWidth - 36 - slotWidth * 3) / 2;
      const closed = area.area_type === 'event' ? !area.event_enabled : Boolean(area.temporarily_closed);
      return <g key={area.area_code}>
        <rect x={x} y={y} width={panelWidth} height={rowHeights[row]} fill="#F2F5F9" stroke="#DCE3EC" />
        <text x={x + 14} y={y + 25} className="svg-map-section-title">{area.area_name}</text>
        {(area.area_type === 'event' || area.temporarily_closed) && <text x={x + panelWidth - 14} y={y + 25} className="svg-area-state" textAnchor="end">{closed ? (area.temporarily_closed ? 'CLOSED · EVENT' : 'CLOSED') : 'OPEN'}</text>}
        {areaSlots.map((slot, slotIndex) => <Slot
          key={slot.id}
          slot={slot}
          x={x + 14 + (slotIndex % 3) * (slotWidth + slotGap)}
          y={y + 42 + Math.floor(slotIndex / 3) * 54}
          width={slotWidth}
          height={44}
          rotation={Number(slot.rotation) || 0}
          selected={selectedId === slot.id}
          onSelect={onSelect}
          closed={closed}
        />)}
        {!areaSlots.length && <text x={x + 14} y={y + 66} className="svg-campus-label">No active slots</text>}
      </g>;
    })}
    {!orderedAreas.length && <text x={canvasWidth / 2} y={60} textAnchor="middle" className="svg-campus-label">No active parking areas configured</text>}
  </svg>;
}

export function StatusBadge({ status, closed = false }) {
  const key = closed ? 'closed' : (status || 'unverified');
  return <span className={`status-badge ${key}`}>{statusStyle[key]?.label || 'Unverified'}</span>;
}

export function ParkingSlotPicker({ areaName, slots, selectedId, onSelect, closed = false, showOccupiedWhenClosed = false }) {
  const ordered = useMemo(() => sorted(slots), [slots]);

  return <section className="slot-picker" aria-label={areaName}>
    <h2>{areaName}{closed && <span className="slot-picker-state">Closed</span>}</h2>
    {ordered.length ? <div className="slot-picker-grid">
      {ordered.map((slot) => {
        const slotClosed = closed && !(showOccupiedWhenClosed && slot.status === 'occupied');
        const status = slotClosed ? 'closed' : (slot.status || 'unverified');
        return <button key={slot.id} className={`slot-pick-button ${status}`} type="button" aria-pressed={selectedId === slot.id} onClick={() => onSelect(slot)}>
          <strong>{slot.slot_code}</strong>
          <StatusBadge status={status} />
        </button>;
      })}
    </div> : <p className="inline-state">No active slots in this area.</p>}
  </section>;
}
