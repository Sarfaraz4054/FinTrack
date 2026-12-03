// allLabel={null} removes the empty "All" option (used for the sort dropdown).
export default function FilterDropdown({ label, value, onChange, options, allLabel = "All" }) {
  return (
    <label className="filter">
      <span>{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {allLabel !== null && <option value="">{allLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
