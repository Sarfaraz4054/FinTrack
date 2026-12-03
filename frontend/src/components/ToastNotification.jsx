import { CheckCircle2, Info, X, XCircle } from "lucide-react";

const ICONS = { success: CheckCircle2, error: XCircle, info: Info };

export default function ToastNotification({ toast, onClose }) {
  const Icon = ICONS[toast.type] || Info;
  return (
    <div className={`toast toast-${toast.type}`} role={toast.type === "error" ? "alert" : "status"}>
      <Icon size={18} />
      <span>{toast.message}</span>
      <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Dismiss">
        <X size={14} />
      </button>
    </div>
  );
}
