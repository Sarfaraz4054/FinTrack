import { formatMoney } from "../utils/format.js";
import CategoryBadge from "./CategoryBadge.jsx";

const LABELS = { safe: "On track", warning: "Near limit", exceeded: "Over budget" };

export default function BudgetProgress({ budget, actions }) {
  const width = Math.min(budget.percent_spent, 100);
  return (
    <div className="budget-item">
      <div className="row between wrap">
        <div className="row wrap">
          {budget.category ? <CategoryBadge category={budget.category} /> : <strong>Overall monthly budget</strong>}
          <span className={`status status-${budget.status}`}>{LABELS[budget.status]}</span>
        </div>
        {actions}
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label="Budget used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(budget.percent_spent)}
      >
        <div className={`progress-bar bar-${budget.status}`} style={{ width: `${width}%` }} />
      </div>
      <div className="row between wrap budget-meta">
        <span>
          {formatMoney(budget.spent)} of {formatMoney(budget.amount)} ({budget.percent_spent}%)
        </span>
        <span className={budget.remaining < 0 ? "text-danger" : "muted"}>
          {budget.remaining < 0
            ? `${formatMoney(Math.abs(budget.remaining))} over`
            : `${formatMoney(budget.remaining)} left`}
        </span>
      </div>
    </div>
  );
}
