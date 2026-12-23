import { Quote, QuoteCurrency } from '../types';

export function formatMoney(amount: number, currency: QuoteCurrency = 'TND'): string {
  const value = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: currency === 'TND' ? 3 : 2,
    maximumFractionDigits: currency === 'TND' ? 3 : 2,
  }).format(value);
  if (currency === 'EUR') return `${formatted} €`;
  return `${formatted} TND`;
}

export function formatNumberFr(amount: number): string {
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDateFr(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function addDaysIso(days: number, from?: string): string {
  const base = from ? new Date(from) : new Date();
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeQuoteTotals(quote: Pick<Quote, 'lines' | 'tvaRate' | 'discountRate'>) {
  const brut = quote.lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);
  const discountAmount = brut * ((Number(quote.discountRate) || 0) / 100);
  const ht = Math.max(0, brut - discountAmount);
  const tva = ht * ((Number(quote.tvaRate) || 0) / 100);
  const ttc = ht + tva;
  return { brut, discountAmount, ht, tva, ttc };
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-4)}`;
}
