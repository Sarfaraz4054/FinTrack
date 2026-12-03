import { formatMoney } from "../utils/format.js";

export default function BreakdownList({ items, limit }) {
  const list = limit ? items.slice(0, limit) : items;
  if (!list.length) return <p className="muted">No data for this period.</p>;
  return (
    <ul className="breakdown">
      {list.map((item) => (
        <li key={item.category_id}>
          <div className="row between">
            <span className="row">
              <span className="dot" style={{ background: item.color }} />
              {item.name}
            </span>
            <span>
              <strong>{formatMoney(item.total)}</strong> <span className="muted">({item.percent}%)</span>
            </span>
          </div>
          <div className="progress progress-sm">
            <div className="progress-bar" style={{ width: `${item.percent}%`, background: item.color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
