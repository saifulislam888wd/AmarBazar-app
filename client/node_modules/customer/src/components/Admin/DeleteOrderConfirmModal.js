import { AlertTriangle, LoaderCircle, Trash2, X } from 'lucide-react';

export default function DeleteOrderConfirmModal({
  itemLabel,
  isDeleting = false,
  error = '',
  onCancel,
  onConfirm,
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4" role="presentation">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-order-title"
        aria-describedby="delete-order-description"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertTriangle size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="delete-order-title" className="text-lg font-bold text-slate-900">Delete {itemLabel}?</h2>
            <p id="delete-order-description" className="mt-2 text-sm leading-6 text-slate-600">
              This will permanently delete this {itemLabel.toLowerCase()} and all its items. The item quantities will be returned to stock. This action cannot be undone. Do you want to continue?
            </p>
          </div>
          <button type="button" onClick={onCancel} disabled={isDeleting} aria-label="Close confirmation" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50">
            <X size={20} />
          </button>
        </div>
        {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={isDeleting} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={isDeleting} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-wait disabled:opacity-60">
            {isDeleting ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
            {isDeleting ? 'Deleting…' : 'Delete permanently'}
          </button>
        </div>
      </section>
    </div>
  );
}
