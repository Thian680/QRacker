import Modal from "./Modal";

// "Are you sure?" popup for risky actions (delete, remove, make a new code).
export default function ConfirmModal({ open, title, confirmLabel, busy, error, onConfirm, onClose, children }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <div>{children}</div>
        {error && <p className="alert-error" role="alert">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="btn btn-danger" disabled={busy} onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </Modal>
  );
}
