import { useMemo, useState } from "react";
import { PAYMENT_METHODS, todayISO } from "../utils/format.js";

const AMOUNT_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

export default function TransactionForm({
  initial, categories, defaultType = "expense", onSubmit, submitting, submitLabel = "Save transaction",
}) {
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    amount: initial ? String(initial.amount) : "",
    type: initial?.type ?? defaultType,
    category_id: initial ? String(initial.category_id) : "",
    description: initial?.description ?? "",
    transaction_date: initial?.transaction_date ?? todayISO(),
    payment_method: initial?.payment_method ?? "upi",
  });
  const [errors, setErrors] = useState({});

  const options = useMemo(
    () => categories.filter((c) => c.type === form.type),
    [categories, form.type]
  );

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };
  // Changing type clears the category, because categories belong to one type.
  const setType = (type) => setForm((f) => ({ ...f, type, category_id: "" }));

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required";
    if (!AMOUNT_PATTERN.test(form.amount.trim()) || Number(form.amount) <= 0)
      e.amount = "Enter an amount above 0 with up to 2 decimals";
    if (!form.category_id) e.category_id = "Choose a category";
    if (!form.transaction_date) e.transaction_date = "Choose a date";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    onSubmit({
      title: form.title.trim(),
      amount: form.amount.trim(),
      type: form.type,
      category_id: Number(form.category_id),
      description: form.description.trim() || null,
      transaction_date: form.transaction_date,
      payment_method: form.payment_method,
    });
  }

  const err = (name) => errors[name] && <span className="field-error" role="alert">{errors[name]}</span>;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="type-toggle" role="group" aria-label="Transaction type">
        <button type="button" className="expense" aria-pressed={form.type === "expense"} onClick={() => setType("expense")}>
          Expense
        </button>
        <button type="button" className="income" aria-pressed={form.type === "income"} onClick={() => setType("income")}>
          Income
        </button>
      </div>

      <div className="form-grid mt-4">
        <div className="field full">
          <label htmlFor="title">Title</label>
          <input id="title" value={form.title} maxLength={150} aria-invalid={Boolean(errors.title)}
            onChange={(e) => set("title", e.target.value)} placeholder="e.g. Lunch with friends" />
          {err("title")}
        </div>
        <div className="field">
          <label htmlFor="amount">Amount</label>
          <input id="amount" inputMode="decimal" value={form.amount} aria-invalid={Boolean(errors.amount)}
            onChange={(e) => set("amount", e.target.value)} placeholder="0.00" />
          {err("amount")}
        </div>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" value={form.category_id} aria-invalid={Boolean(errors.category_id)}
            onChange={(e) => set("category_id", e.target.value)}>
            <option value="">Select a category</option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {err("category_id")}
        </div>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" value={form.transaction_date} aria-invalid={Boolean(errors.transaction_date)}
            onChange={(e) => set("transaction_date", e.target.value)} />
          {err("transaction_date")}
        </div>
        <div className="field">
          <label htmlFor="method">Payment method</label>
          <select id="method" value={form.payment_method} onChange={(e) => set("payment_method", e.target.value)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label htmlFor="description">Description (optional)</label>
          <textarea id="description" value={form.description} maxLength={500}
            onChange={(e) => set("description", e.target.value)} />
        </div>
      </div>

      <div className="form-actions">
        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
