import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage.jsx";
import SkeletonLoader from "../components/SkeletonLoader.jsx";
import TransactionForm from "../components/TransactionForm.jsx";
import { useToast } from "../context/ToastContext.jsx";
import useFetch from "../hooks/useFetch.js";
import { getErrorMessage } from "../services/api";
import { categories, transactions } from "../services/financeService";

export default function AddTransaction() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const cats = useFetch(() => categories.list(), []);
  const existing = useFetch(() => (isEdit ? transactions.get(id) : Promise.resolve(null)), [id]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    try {
      if (isEdit) await transactions.update(id, payload);
      else await transactions.create(payload);
      toast.success(isEdit ? "Transaction updated" : "Transaction added");
      navigate("/transactions");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  const error = cats.error || existing.error;
  const defaultType = searchParams.get("type") === "income" ? "income" : "expense";

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{isEdit ? "Edit transaction" : "Add transaction"}</h1>
          <p>{isEdit ? "Update the details below." : "Record money coming in or going out."}</p>
        </div>
      </div>
      <div className="card" style={{ maxWidth: 720 }}>
        {error && <ErrorMessage message={error} />}
        {(cats.loading || existing.loading) && !error && <SkeletonLoader count={4} height={48} />}
        {cats.data && !existing.loading && !error && (
          <TransactionForm
            key={id ?? "new"}
            initial={existing.data}
            categories={cats.data}
            defaultType={defaultType}
            onSubmit={handleSubmit}
            submitting={submitting}
            submitLabel={isEdit ? "Save changes" : "Add transaction"}
          />
        )}
      </div>
    </>
  );
}
