import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftRight, Plus } from "lucide-react";
import ConfirmationModal from "../components/ConfirmationModal.jsx";
import CategoryBadge from "../components/CategoryBadge.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import FilterDropdown from "../components/FilterDropdown.jsx";
import Modal from "../components/Modal.jsx";
import Pagination from "../components/Pagination.jsx";
import SearchBar from "../components/SearchBar.jsx";
import SkeletonLoader from "../components/SkeletonLoader.jsx";
import TransactionCard from "../components/TransactionCard.jsx";
import TransactionTable from "../components/TransactionTable.jsx";
import { useToast } from "../context/ToastContext.jsx";
import useDebounce from "../hooks/useDebounce.js";
import useFetch from "../hooks/useFetch.js";
import { getErrorMessage } from "../services/api";
import { categories, transactions } from "../services/financeService";
import { formatDate, formatMoney, paymentLabel } from "../utils/format.js";

const EMPTY_FILTERS = {
  type: "", category_id: "", date_from: "", date_to: "", min_amount: "", max_amount: "", sort: "newest",
};
const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "highest", label: "Highest amount" },
  { value: "lowest", label: "Lowest amount" },
];

function DetailsModal({ id, onClose }) {
  const { data: tx, loading, error } = useFetch(() => transactions.get(id), [id]);
  return (
    <Modal open title="Transaction details" onClose={onClose}>
      {loading && <SkeletonLoader count={4} height={24} />}
      {error && <ErrorMessage message={error} />}
      {tx && (
        <dl className="detail-list">
          <dt>Title</dt><dd>{tx.title}</dd>
          <dt>Amount</dt>
          <dd className={tx.type === "income" ? "text-success" : "text-danger"}>
            {tx.type === "income" ? "+" : "-"}{formatMoney(tx.amount)}
          </dd>
          <dt>Type</dt><dd style={{ textTransform: "capitalize" }}>{tx.type}</dd>
          <dt>Category</dt><dd><CategoryBadge category={tx.category} /></dd>
          <dt>Date</dt><dd>{formatDate(tx.transaction_date)}</dd>
          <dt>Payment method</dt><dd>{paymentLabel(tx.payment_method)}</dd>
          <dt>Description</dt><dd>{tx.description || "-"}</dd>
          <dt>Created</dt><dd>{new Date(tx.created_at).toLocaleString()}</dd>
          <dt>Last updated</dt><dd>{new Date(tx.updated_at).toLocaleString()}</dd>
        </dl>
      )}
    </Modal>
  );
}

export default function Transactions() {
  const toast = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [viewingId, setViewingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const cats = useFetch(() => categories.list(), []);
  const { data, loading, error, reload } = useFetch(
    () => transactions.list({ page, page_size: 10, search: debouncedSearch, ...filters }),
    [page, debouncedSearch, filters]
  );

  const updateFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  };
  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setSearch("");
    setPage(1);
  };
  const hasFilters =
    search || Object.entries(filters).some(([key, value]) => key !== "sort" && value !== "");

  async function confirmDelete() {
    setDeleteBusy(true);
    try {
      await transactions.remove(deleting.id);
      toast.success("Transaction deleted");
      setDeleting(null);
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  }

  const edit = (tx) => navigate(`/transactions/${tx.id}/edit`);
  const categoryOptions = (cats.data ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.type})` }));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p>Search, filter and manage your income and expenses.</p>
        </div>
        <Link to="/transactions/new" className="btn btn-primary"><Plus size={16} /> Add transaction</Link>
      </div>

      <div className="card mb-4 stack">
        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Search by title or description" />
        <div className="filters">
          <FilterDropdown label="Type" value={filters.type} onChange={(v) => updateFilter("type", v)}
            options={[{ value: "income", label: "Income" }, { value: "expense", label: "Expense" }]} />
          <FilterDropdown label="Category" value={filters.category_id}
            onChange={(v) => updateFilter("category_id", v)} options={categoryOptions} />
          <label className="filter"><span>From</span>
            <input className="input" type="date" value={filters.date_from}
              onChange={(e) => updateFilter("date_from", e.target.value)} /></label>
          <label className="filter"><span>To</span>
            <input className="input" type="date" value={filters.date_to}
              onChange={(e) => updateFilter("date_to", e.target.value)} /></label>
          <label className="filter"><span>Min amount</span>
            <input className="input" type="number" min="0" value={filters.min_amount}
              onChange={(e) => updateFilter("min_amount", e.target.value)} /></label>
          <label className="filter"><span>Max amount</span>
            <input className="input" type="number" min="0" value={filters.max_amount}
              onChange={(e) => updateFilter("max_amount", e.target.value)} /></label>
          <FilterDropdown label="Sort by" value={filters.sort} allLabel={null}
            onChange={(v) => updateFilter("sort", v)} options={SORT_OPTIONS} />
          {hasFilters && (
            <button className="btn btn-secondary" onClick={clearAll}>Clear filters</button>
          )}
        </div>
      </div>

      <div className="card">
        {error && <ErrorMessage message={error} onRetry={reload} />}
        {loading && !data && <SkeletonLoader count={5} />}
        {data && data.items.length === 0 && (
          <EmptyState
            icon={ArrowLeftRight}
            title={hasFilters ? "No matching transactions" : "No transactions yet"}
            message={hasFilters ? "Try changing or clearing your filters." : "Add your first income or expense to get started."}
            action={!hasFilters && <Link to="/transactions/new" className="btn btn-primary">Add transaction</Link>}
          />
        )}
        {data && data.items.length > 0 && (
          <>
            <TransactionTable items={data.items} onView={(tx) => setViewingId(tx.id)}
              onEdit={edit} onDelete={setDeleting} />
            <div className="tx-cards">
              {data.items.map((tx) => (
                <TransactionCard key={tx.id} tx={tx} onView={(t) => setViewingId(t.id)}
                  onEdit={edit} onDelete={setDeleting} />
              ))}
            </div>
            <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
          </>
        )}
      </div>

      {viewingId && <DetailsModal id={viewingId} onClose={() => setViewingId(null)} />}
      <ConfirmationModal
        open={Boolean(deleting)}
        title="Delete transaction?"
        message={deleting ? `"${deleting.title}" will be permanently deleted.` : ""}
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
