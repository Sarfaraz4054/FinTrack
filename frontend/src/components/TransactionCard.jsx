import { Pencil, Trash2 } from "lucide-react";
import { formatDate, formatMoney } from "../utils/format.js";
import CategoryBadge from "./CategoryBadge.jsx";

export default function TransactionCard({ tx, onView, onEdit, onDelete }) {
  const income = tx.type === "income";
  return (
    <article className="tx-card">
      <div className="row between">
        <button className="link-btn" onClick={() => onView(tx)}>{tx.title}</button>
        <span className={`amount ${income ? "text-success" : "text-danger"}`}>
          {income ? "+" : "-"}{formatMoney(tx.amount)}
        </span>
      </div>
      <div className="row between wrap">
        <CategoryBadge category={tx.category} />
        <span className="muted">{formatDate(tx.transaction_date)}</span>
      </div>
      <div className="row">
        <button className="btn btn-secondary btn-sm" onClick={() => onEdit(tx)}><Pencil size={14} /> Edit</button>
        <button className="btn btn-ghost btn-sm" onClick={() => onDelete(tx)}><Trash2 size={14} /> Delete</button>
      </div>
    </article>
  );
}
