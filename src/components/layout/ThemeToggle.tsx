import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

export function ThemeToggle() {
  const { isDark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-900/10 bg-white/70 text-ink-700 transition hover:border-brand-400 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-sand-100 dark:hover:border-brand-400 dark:hover:text-brand-200"
    >
      {isDark ? (
        <Sun className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Moon className="h-5 w-5" aria-hidden="true" />
      )}
    </button>
  );
}
