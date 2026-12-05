import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg transition-all ${
              isError ? 'border-rose-200' : 'border-emerald-200'
            }`}
          >
            {isError ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#087C50] mt-0.5" />
            )}
            <div className="flex-1 text-sm">
              <p className="font-medium text-slate-900">{toast.title}</p>
              {toast.message && <p className="mt-0.5 text-xs text-slate-500">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
