import type { CurrencyCode } from '@/types';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Units of currency per 1 INR (mock static rates). */
  perInr: number;
  locale: string;
}

export const CURRENCY_META: Record<CurrencyCode, CurrencyMeta> = {
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee', perInr: 1, locale: 'en-IN' },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar', perInr: 0.012, locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro', perInr: 0.011, locale: 'en-IE' },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound', perInr: 0.0095, locale: 'en-GB' },
  AED: { code: 'AED', symbol: 'AED ', label: 'UAE Dirham', perInr: 0.044, locale: 'en-AE' },
};

export function convertFromINR(amountInr: number, currency: CurrencyCode): number {
  return amountInr * CURRENCY_META[currency].perInr;
}

export function convertToINR(amount: number, currency: CurrencyCode): number {
  return amount / CURRENCY_META[currency].perInr;
}

export function formatCurrency(
  amountInr: number,
  currency: CurrencyCode = 'INR',
  options: { compact?: boolean; decimals?: boolean } = {},
): string {
  const meta = CURRENCY_META[currency];
  const value = convertFromINR(amountInr, currency);
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency,
    notation: options.compact ? 'compact' : 'standard',
    maximumFractionDigits: options.decimals ? 2 : 0,
    minimumFractionDigits: 0,
  }).format(value);
}

/** Compact Indian style: ₹1.2L, ₹24k. Good for charts and stats. */
export function formatCompactCurrency(
  amountInr: number,
  currency: CurrencyCode = 'INR',
): string {
  if (currency === 'INR') {
    if (Math.abs(amountInr) >= 10000000) return `₹${(amountInr / 10000000).toFixed(1)}Cr`;
    if (Math.abs(amountInr) >= 100000) return `₹${(amountInr / 100000).toFixed(1)}L`;
    if (Math.abs(amountInr) >= 1000) return `₹${Math.round(amountInr / 1000)}k`;
    return `₹${Math.round(amountInr)}`;
  }
  return formatCurrency(amountInr, currency, { compact: true });
}

export function currencySymbol(currency: CurrencyCode): string {
  return CURRENCY_META[currency].symbol;
}
