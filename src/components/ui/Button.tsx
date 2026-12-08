import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'outline' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-600 text-white shadow-lg shadow-brand-700/20 hover:bg-brand-700 active:bg-brand-800',
  accent:
    'bg-sunset-700 text-white shadow-lg shadow-sunset-700/25 hover:bg-sunset-800 active:bg-sunset-900',
  secondary:
    'bg-white text-ink-900 ring-1 ring-ink-900/10 hover:bg-sand-100 dark:bg-white/10 dark:text-white dark:ring-white/15 dark:hover:bg-white/15',
  ghost:
    'text-ink-700 hover:bg-ink-900/5 dark:text-sand-100 dark:hover:bg-white/10',
  outline:
    'border border-ink-900/15 bg-transparent text-ink-800 hover:border-brand-500 hover:text-brand-700 dark:border-white/20 dark:text-sand-100 dark:hover:border-brand-400 dark:hover:text-brand-300',
  danger:
    'bg-rose-600 text-white shadow-lg shadow-rose-700/20 hover:bg-rose-700 active:bg-rose-800',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 rounded-xl px-3 text-sm',
  md: 'h-11 gap-2 rounded-2xl px-5 text-sm',
  lg: 'h-12 gap-2.5 rounded-2xl px-6 text-base',
  icon: 'h-10 w-10 justify-center rounded-xl p-0',
};

export function buttonClassName({
  variant = 'primary',
  size = 'md',
  fullWidth,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return cn(
    'inline-flex select-none items-center justify-center font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-sand-50 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-ink-900',
    'active:translate-y-px',
    VARIANTS[variant],
    SIZES[size],
    fullWidth && 'w-full',
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth,
      children,
      disabled,
      type = 'button',
      ...rest
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children ? <span className="truncate">{children}</span> : null}
      {rightIcon}
    </button>
  ),
);

Button.displayName = 'Button';
