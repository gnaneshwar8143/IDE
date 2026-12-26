import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore } from '../../store/toastStore';

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const isSuccess = t.variant === 'success';
        const isError = t.variant === 'error';
        return (
          <div
            key={t.id}
            className={[
              'pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl shadow-lg border text-[12.5px] font-medium animate-slide-up backdrop-blur-sm',
              isSuccess
                ? 'bg-emerald-50/95 border-emerald-200 text-emerald-800'
                : isError
                ? 'bg-red-50/95 border-red-200 text-red-800'
                : 'bg-slate-900/95 border-slate-700 text-white',
            ].join(' ')}
          >
            {isSuccess ? (
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            ) : isError ? (
              <AlertCircle size={15} className="text-red-500 shrink-0" />
            ) : (
              <Info size={15} className="text-indigo-400 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="opacity-60 hover:opacity-100 p-0.5 rounded cursor-pointer shrink-0"
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
