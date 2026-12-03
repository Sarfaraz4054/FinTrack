export default function ChartCard({
  title, subtitle, children, height = 280, isEmpty = false,
  emptyMessage = "No data for this period yet.",
}) {
  return (
    <section className="card chart-card">
      <header className="chart-head">
        <h3>{title}</h3>
        {subtitle && <p className="muted">{subtitle}</p>}
      </header>
      <div className="chart-body" style={{ height }}>
        {isEmpty ? <p className="chart-empty">{emptyMessage}</p> : children}
      </div>
    </section>
  );
}
