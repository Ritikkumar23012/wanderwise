import { useCallback } from 'react';
import { useThemeStore } from '@/store/themeStore';
import { useToastStore } from '@/store/toastStore';

export function useTheme() {
  const theme = useThemeStore((state) => state.theme);
  const toggle = useThemeStore((state) => state.toggle);
  return { theme, toggle, isDark: theme === 'dark' };
}

export function useToast() {
  const push = useToastStore((state) => state.push);
  const dismiss = useToastStore((state) => state.dismiss);
  const toast = useCallback(
    (title: string, options: { message?: string; tone?: 'success' | 'error' | 'info' } = {}) =>
      push({ title, ...options }),
    [push],
  );
  return { toast, dismiss };
}
