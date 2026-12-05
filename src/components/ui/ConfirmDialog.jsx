import Modal from './Modal';

export default function ConfirmDialog({ isOpen, title, message, onCancel, onConfirm, confirmLabel = 'Hapus' }) {
  return <Modal isOpen={isOpen} onClose={onCancel} title={title} subtitle={message}>
    <div className="flex justify-end gap-2">
      <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Batal</button>
      <button type="button" onClick={onConfirm} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700">{confirmLabel}</button>
    </div>
  </Modal>;
}
