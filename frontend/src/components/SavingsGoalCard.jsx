import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { formatDate, formatMoney } from "../utils/format.js";

export default function SavingsGoalCard({ goal, onContribute, onEdit, onDelete }) {
  return (
    <article className="card goal-card">
      <div className="row between">
        <h3>{goal.name}</h3>
        {goal.is_completed && <span className="status status-safe">Completed</span>}
      </div>
      {goal.description && <p className="muted goal-desc">{goal.description}</p>}
      <div className="goal-amount">
        <strong>{formatMoney(goal.current_amount)}</strong>
        <span className="muted"> of {formatMoney(goal.target_amount)}</span>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label={`${goal.name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(goal.percent_complete)}
      >
        <div className="progress-bar bar-primary" style={{ width: `${goal.percent_complete}%` }} />
      </div>
      <div className="row between budget-meta">
        <span>{goal.percent_complete}% saved</span>
        <span className="muted">{formatMoney(goal.remaining_amount)} to go</span>
      </div>
      {goal.target_date && (
        <p className="muted row goal-date">
          <CalendarDays size={14} /> Target: {formatDate(goal.target_date)}
        </p>
      )}
      <div className="row wrap goal-actions">
        <button className="btn btn-primary btn-sm" onClick={() => onContribute(goal)}>
          <Plus size={14} /> Add money
        </button>
        <button className="btn btn-secondary btn-sm" onClick={() => onEdit(goal)}>
          <Pencil size={14} /> Edit
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onDelete(goal)} aria-label={`Delete ${goal.name}`}>
          <Trash2 size={14} />
        </button>
      </div>
    </article>
  );
}
