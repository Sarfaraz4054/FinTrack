export default function StatCard({ title, value, icon: Icon, tone = "primary", hint }) {
  return (
    <div className="card stat-card">
      <div className="stat-top">
        <span className="stat-title">{title}</span>
        <span className="stat-icon" data-tone={tone}>
          <Icon size={18} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}
