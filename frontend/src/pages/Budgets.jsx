import { useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import BudgetProgress from "../components/BudgetProgress.jsx";
import ConfirmationModal from "../components/ConfirmationModal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Modal from "../components/Modal.jsx";
import SkeletonLoader from "../components/SkeletonLoader.jsx";
import { useToast } from "../context/ToastContext.jsx";
import useFetch from "../hooks/useFetch.js";
import { getErrorMessage } from "../services/api";
import { budgets, categories } from "../services/financeService";
import { currentMonthValue, formatMoney, monthLabel, parseMonthValue } from "../utils/format.js";

const AMOUNT_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

function BudgetFormModal({ budget, cats, year, month, onClose, onSaved }) {
  const toast = useToast();
  const [categoryId, setCategoryId] = useState(budget?.category_id ? String(budget.category_id) : "");
  const [amount, setAmount] = useState(budget ? String(budget.amount) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!AMOUNT_PATTERN.test(amount.trim()) || Number(amount) <= 0) {
      setError("Enter an amount above 0 with up to 2 decimals");
      return;
    }
    const payload = {
      amount: amount.trim(),
      month: budget?.month ?? month,
      year: budget?.year ?? year,
      category_id: categoryId ? Number(categoryId) : null,
    };
    setSaving(true);
    try {
      if (budget) await budgets.update(budget.id, payload);
      else await budgets.create(payload);
      toast.success(budget ? "Budget updated" : "Budget created");
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal open title={budget ? "Edit budget" : "New budget"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="stack">
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="b-cat">Category</label>
          <select id="b-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Overall monthly budget (all expenses)</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="b-amount">Budget amount</label>
          <input id="b-amount" inputMode="decimal" value={amount} placeholder="0.00"
            onChange={(e) => setAmount(e.target.value)} />
          <span className="field-hint">For {monthLabel(`${budget?.year ?? year}-${String(budget?.month ?? month).padStart(2, "0")}`)}</span>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save budget"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Budgets() {
  const toast = useToast();
  const [month, setMonth] = useState(currentMonthValue());
  const { year, month: monthNumber } = parseMonthValue(month);
  const list = useFetch(() => budgets.list({ year, month: monthNumber }), [month]);
  const cats = useFetch(() => categories.list("expense"), []);
  const [editing, setEditing] = useState(null); // null, "new" or a budget object
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    setBusy(true);
    try {
      await budgets.remove(deleting.id);
      toast.success("Budget deleted");
      setDeleting(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const items = list.data ?? [];
  const alerts = items.filter((b) => b.status !== "safe");
  const name = (b) => (b.category ? b.category.name : "Overall");

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Budgets</h1>
          <p>Set spending limits and stay on track.</p>
        </div>
        <div className="row wrap">
          <input className="input" type="month" value={month} aria-label="Select month"
            onChange={(e) => e.target.value && setMonth(e.target.value)} style={{ width: "auto" }} />
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus size={16} /> New budget
          </button>
        </div>
      </div>

      {list.error && <ErrorMessage message={list.error} onRetry={list.reload} />}
      {list.loading && !list.data && <SkeletonLoader count={3} height={80} />}

      {alerts.map((b) => (
        <div key={b.id} className={`alert-banner ${b.status}`} role="alert">
          <AlertTriangle size={18} />
          <span>
            {b.status === "exceeded"
              ? `${name(b)} budget exceeded by ${formatMoney(Math.abs(b.remaining))}.`
              : `${name(b)} budget is ${b.percent_spent}% used. Only ${formatMoney(b.remaining)} left.`}
          </span>
        </div>
      ))}

      {list.data && (
        <div className="card">
          {items.length === 0 ? (
            <EmptyState icon={Wallet} title={`No budgets for ${monthLabel(month)}`}
              message="Create an overall budget or one per category."
              action={<button className="btn btn-primary" onClick={() => setEditing("new")}>Create a budget</button>} />
          ) : (
            items.map((b) => (
              <BudgetProgress key={b.id} budget={b} actions={
                <div className="row">
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setEditing(b)} aria-label="Edit budget">
                    <Pencil size={15} />
                  </button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleting(b)} aria-label="Delete budget">
                    <Trash2 size={15} />
                  </button>
                </div>
              } />
            ))
          )}
        </div>
      )}

      {editing && (
        <BudgetFormModal
          budget={editing === "new" ? null : editing}
          cats={cats.data ?? []}
          year={year}
          month={monthNumber}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); list.reload(); }}
        />
      )}
      <ConfirmationModal
        open={Boolean(deleting)}
        title="Delete budget?"
        message="This removes the budget only. Your transactions are not affected."
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
