import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore } from '@/store/toastStore';
import { TOAST_DURATION_MS } from '@/utils/constants';
import type { ToastMessage } from '@/types';
import { cn } from '@/utils/cn';

const TONE_STYLES = {
  success: {
    icon: CheckCircle2,
    ring: 'border-emerald-200 dark:border-emerald-400/25',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
  },
  error: {
    icon: AlertCircle,
    ring: 'border-rose-200 dark:border-rose-400/25',
    iconColor: 'text-rose-600 dark:text-rose-300',
  },
  info: {
    icon: Info,
    ring: 'border-brand-200 dark:border-brand-400/25',
    iconColor: 'text-brand-600 dark:text-brand-300',
  },
};

function ToastCard({ toast }: { toast: ToastMessage }) {
  const dismiss = useToastStore((state) => state.dismiss);
  const { icon: Icon, ring, iconColor } = TONE_STYLES[toast.tone];

  useEffect(() => {
    const timer = setTimeout(() => dismiss(toast.id), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast.id, dismiss]);

  return (
    <div
      className={cn(
        'animate-fade-up flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-lift dark:bg-ink-800',
        ring,
      )}
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconColor)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink-900 dark:text-white">{toast.title}</p>
        {toast.message ? (
          <p className="mt-0.5 text-xs text-ink-700/70 dark:text-sand-100/70">{toast.message}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label="Dismiss notification"
        className="text-ink-700/70 transition hover:text-ink-900 dark:text-sand-100/70 dark:hover:text-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-3 bottom-20 z-[110] flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastCard toast={toast} />
        </div>
      ))}
    </div>
  );
}
