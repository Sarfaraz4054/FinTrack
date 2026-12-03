import Modal from "./Modal.jsx";

export default function ConfirmationModal({
  open, title = "Are you sure?", message, confirmLabel = "Delete",
  loading = false, onConfirm, onCancel,
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} width={420}>
      <p className="muted">{message}</p>
      <div className="form-actions">
        <button className="btn btn-secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? "Working..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
