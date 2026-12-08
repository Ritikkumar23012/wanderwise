import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  message = 'We could not load this section. Check your connection and try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center dark:border-rose-400/20 dark:bg-rose-500/10"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-3 font-display text-base font-bold text-rose-900 dark:text-rose-100">
        Something went sideways
      </h3>
      <p className="mt-1 max-w-md text-sm text-rose-800/70 dark:text-rose-100/70">{message}</p>
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={onRetry}
          leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
        >
          Try again
        </Button>
      ) : null}
    </div>
  );
}
