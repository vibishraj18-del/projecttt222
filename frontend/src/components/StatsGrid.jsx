export function StatsGrid({ stats }) {
  const cards = [
    { label: 'Total Students', value: stats.total ?? 0, tone: 'neutral' },
    { label: 'Active', value: stats.active ?? 0, tone: 'success' },
    { label: 'Graduated', value: stats.graduated ?? 0, tone: 'info' },
    { label: 'Average GPA', value: Number(stats.avg_gpa ?? 0).toFixed(2), tone: 'accent' },
  ];

  return (
    <section className="stats-grid" aria-label="Student summary metrics">
      {cards.map((card) => (
        <article key={card.label} className={`stat-card stat-${card.tone}`}>
          <span className="stat-label">{card.label}</span>
          <strong className="stat-value">{card.value}</strong>
        </article>
      ))}
    </section>
  );
}
