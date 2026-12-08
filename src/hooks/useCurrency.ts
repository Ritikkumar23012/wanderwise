import { useEffect } from 'react';
import { useTripStore } from '@/store/tripStore';
import { CURRENCY_META, formatCompactCurrency, formatCurrency } from '@/utils/currency';
import type { CurrencyCode } from '@/types';

export function useCurrency() {
  const code = useTripStore((state) => state.trip?.currency ?? state.draft.currency) as CurrencyCode;
  return {
    code,
    symbol: CURRENCY_META[code].symbol,
    format: (amountInr: number, options?: { compact?: boolean; decimals?: boolean }) =>
      formatCurrency(amountInr, code, options),
    compact: (amountInr: number) => formatCompactCurrency(amountInr, code),
  };
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · WanderWise` : 'WanderWise';
    return () => {
      document.title = previous;
    };
  }, [title]);
}
