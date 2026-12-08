import { Star } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Rating({
  value,
  className,
  showValue = true,
}: {
  value: number;
  className?: string;
  showValue?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={`Rated ${value} out of 5`}>
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
      {showValue ? (
        <span className="text-xs font-bold text-ink-800 dark:text-sand-100">{value.toFixed(1)}</span>
      ) : null}
    </span>
  );
}
