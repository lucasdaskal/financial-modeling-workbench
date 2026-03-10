import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatMultiple(value: number): string {
  return `${value.toFixed(1)}x`;
}

export function formatStatValue(value: number, lineItem: string): string {
  if (lineItem.includes('%')) return `${value.toFixed(1)}%`;
  if (lineItem.includes('Multiple') || lineItem.includes('EV/')) return `${value.toFixed(1)}x`;
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatValuationValue(value: number, label: string): string {
  if (label.includes('Share')) return `$${value.toFixed(2)}`;
  if (label.includes('CAGR') || label.includes('Margin')) return `${value.toFixed(1)}%`;
  if (label.includes('EV/')) return `${value.toFixed(1)}x`;
  if (label.includes('Debt')) return formatCurrency(value);
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  return `$${value.toFixed(0)}`;
}
