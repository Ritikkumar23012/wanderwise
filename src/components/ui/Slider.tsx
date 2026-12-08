import { useId } from 'react';
import { cn } from '@/utils/cn';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  hint?: string;
  className?: string;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
  hint,
  className,
}: SliderProps) {
  const id = useId();
  const safeValue = Math.min(max, Math.max(min, value));
  const percent = max > min ? ((safeValue - min) / (max - min)) * 100 : 0;
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-xs font-semibold text-ink-700/75 dark:text-sand-100/70">
          {label}
        </label>
        <span className="text-xs font-bold text-brand-700 dark:text-brand-300">
          {formatValue ? formatValue(safeValue) : safeValue}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={safeValue}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={formatValue ? formatValue(safeValue) : `${safeValue}`}
        className="range-input"
        style={{ '--range-progress': `${percent}%` } as React.CSSProperties}
      />
      {hint ? (
        <p className="text-[11px] text-ink-700/70 dark:text-sand-100/70">{hint}</p>
      ) : null}
    </div>
  );
}
