const cards = [
  { key: 'total_active_slots', label: 'Total Active Slots', kind: 'total' },
  { key: 'available_slots', label: 'Available', kind: 'available' },
  { key: 'occupied_slots', label: 'Occupied', kind: 'occupied' },
  { key: 'occupancy_percentage', label: 'Occupancy', kind: 'occupancy', suffix: '%' },
];

export function Stats({ summary }) {
  return <section className="stats-grid" aria-label="Current parking statistics">
    {cards.map((card) => <article className="stat-card" key={card.key}>
      <span>{card.label}</span>
      <strong className={`stat-value ${card.kind}`}>{summary ? `${summary[card.key] ?? 0}${card.suffix || ''}` : '—'}</strong>
    </article>)}
  </section>;
}

export function StatusLegend({ includeClosed = false }) {
  return <div className="status-legend" aria-label="Parking status legend">
    <span><i className="legend-dot available" />Available</span>
    <span><i className="legend-dot occupied" />Occupied</span>
    <span><i className="legend-dot unverified" />Unverified</span>
    {includeClosed && <span><i className="legend-dot closed" />Closed</span>}
  </div>;
}

export function formatDate(value) {
  if (!value) return 'No updates yet';
  return new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
