import { useState } from "react";
import { PiggyBank, Plus } from "lucide-react";
import ConfirmationModal from "../components/ConfirmationModal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Modal from "../components/Modal.jsx";
import SavingsGoalCard from "../components/SavingsGoalCard.jsx";
import SkeletonLoader from "../components/SkeletonLoader.jsx";
import { useToast } from "../context/ToastContext.jsx";
import useFetch from "../hooks/useFetch.js";
import { getErrorMessage } from "../services/api";
import { goals } from "../services/financeService";
import { formatDate, formatMoney, todayISO } from "../utils/format.js";

const AMOUNT_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

function GoalFormModal({ goal, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: goal?.name ?? "",
    target_amount: goal ? String(goal.target_amount) : "",
    current_amount: goal ? String(goal.current_amount) : "0",
    target_date: goal?.target_date ?? "",
    description: goal?.description ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Give your goal a name");
    if (!AMOUNT_PATTERN.test(form.target_amount.trim()) || Number(form.target_amount) <= 0)
      return setError("Target amount must be above 0 (up to 2 decimals)");
    if (!AMOUNT_PATTERN.test(form.current_amount.trim()))
      return setError("Current savings must be 0 or more (up to 2 decimals)");
    const payload = {
      name: form.name.trim(),
      target_amount: form.target_amount.trim(),
      current_amount: form.current_amount.trim(),
      target_date: form.target_date || null,
      description: form.description.trim() || null,
    };
    setSaving(true);
    try {
      if (goal) await goals.update(goal.id, payload);
      else await goals.create(payload);
      toast.success(goal ? "Goal updated" : "Goal created");
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal open title={goal ? "Edit goal" : "New savings goal"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="g-name">Goal name</label>
            <input id="g-name" value={form.name} onChange={set("name")} placeholder="e.g. New laptop" maxLength={100} />
          </div>
          <div className="field">
            <label htmlFor="g-target">Target amount</label>
            <input id="g-target" inputMode="decimal" value={form.target_amount} onChange={set("target_amount")} />
          </div>
          <div className="field">
            <label htmlFor="g-current">Saved so far</label>
            <input id="g-current" inputMode="decimal" value={form.current_amount} onChange={set("current_amount")} />
          </div>
          <div className="field full">
            <label htmlFor="g-date">Target date (optional)</label>
            <input id="g-date" type="date" value={form.target_date} onChange={set("target_date")} />
          </div>
          <div className="field full">
            <label htmlFor="g-desc">Description (optional)</label>
            <textarea id="g-desc" value={form.description} onChange={set("description")} maxLength={500} />
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save goal"}</button>
        </div>
      </form>
    </Modal>
  );
}

function ContributeModal({ goal, onClose, onSaved }) {
  const toast = useToast();
  const detail = useFetch(() => goals.get(goal.id), [goal.id]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!AMOUNT_PATTERN.test(amount.trim()) || Number(amount) <= 0) {
      setError("Enter an amount above 0 (up to 2 decimals)");
      return;
    }
    setSaving(true);
    try {
      await goals.contribute(goal.id, {
        amount: amount.trim(),
        contribution_date: date,
        description: description.trim() || null,
      });
      toast.success("Contribution added");
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  const history = detail.data?.contributions.slice(0, 5) ?? [];
  return (
    <Modal open title={`Add money to "${goal.name}"`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="c-amount">Amount</label>
            <input id="c-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="c-date">Date</label>
            <input id="c-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field full">
            <label htmlFor="c-desc">Note (optional)</label>
            <input id="c-desc" value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? "Adding..." : "Add money"}</button>
        </div>
      </form>
      {history.length > 0 && (
        <>
          <h3 className="mt-4">Recent contributions</h3>
          <ul className="tx-list">
            {history.map((c) => (
              <li key={c.id}>
                <div>
                  <strong>{formatMoney(c.amount)}</strong>
                  <div className="meta">{c.description || "No note"}</div>
                </div>
                <span className="muted">{formatDate(c.contribution_date)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}

export default function Goals() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => goals.list(), []);
  const [editing, setEditing] = useState(null); // null, "new" or a goal
  const [contributing, setContributing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    setBusy(true);
    try {
      await goals.remove(deleting.id);
      toast.success("Goal deleted");
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Savings goals</h1>
          <p>Save for what matters and track your progress.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing("new")}>
          <Plus size={16} /> New goal
        </button>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <SkeletonLoader count={3} height={160} />}
      {data && data.length === 0 && (
        <div className="card">
          <EmptyState icon={PiggyBank} title="No savings goals yet"
            message="Start with something small, like an emergency fund."
            action={<button className="btn btn-primary" onClick={() => setEditing("new")}>Create a goal</button>} />
        </div>
      )}
      {data && data.length > 0 && (
        <div className="cards-grid">
          {data.map((goal) => (
            <SavingsGoalCard key={goal.id} goal={goal} onContribute={setContributing}
              onEdit={setEditing} onDelete={setDeleting} />
          ))}
        </div>
      )}

      {editing && (
        <GoalFormModal goal={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {contributing && (
        <ContributeModal goal={contributing} onClose={() => setContributing(null)}
          onSaved={() => { setContributing(null); reload(); }} />
      )}
      <ConfirmationModal
        open={Boolean(deleting)}
        title="Delete goal?"
        message={deleting ? `"${deleting.name}" and its contribution history will be deleted.` : ""}
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
