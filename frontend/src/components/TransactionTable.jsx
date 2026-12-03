import { Eye, Pencil, Trash2 } from "lucide-react";
import { formatDate, formatMoney, paymentLabel } from "../utils/format.js";
import CategoryBadge from "./CategoryBadge.jsx";

export default function TransactionTable({ items, onView, onEdit, onDelete }) {
  return (
    <div className="table-wrap desktop-only">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Title</th>
            <th>Category</th>
            <th>Method</th>
            <th className="num">Amount</th>
            <th><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((tx) => (
            <tr key={tx.id}>
              <td>{formatDate(tx.transaction_date)}</td>
              <td>
                <button className="link-btn" onClick={() => onView(tx)}>{tx.title}</button>
              </td>
              <td><CategoryBadge category={tx.category} /></td>
              <td>{paymentLabel(tx.payment_method)}</td>
              <td className={`num ${tx.type === "income" ? "text-success" : "text-danger"}`}>
                {tx.type === "income" ? "+" : "-"}{formatMoney(tx.amount)}
              </td>
              <td className="actions">
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => onView(tx)} aria-label={`View ${tx.title}`}>
                  <Eye size={15} />
                </button>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => onEdit(tx)} aria-label={`Edit ${tx.title}`}>
                  <Pencil size={15} />
                </button>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => onDelete(tx)} aria-label={`Delete ${tx.title}`}>
                  <Trash2 size={15} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
