import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { lower } from './format';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Deterministik kimlik uretimi, mock veriyi her acilista ayni tutar. */
export function makeId(prefix: string, index: number) {
  return `${prefix}-${String(index).padStart(4, '0')}`;
}

export function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function range(n: number) {
  return Array.from({ length: n }, (_, i) => i);
}

export function sum(values: number[]) {
  return values.reduce((acc, value) => acc + value, 0);
}

export function groupBy<T, K extends string | number>(items: T[], key: (item: T) => K) {
  return items.reduce(
    (acc, item) => {
      const k = key(item);
      (acc[k] ||= []).push(item);
      return acc;
    },
    {} as Record<K, T[]>,
  );
}

export function unique<T>(items: T[]) {
  return Array.from(new Set(items));
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Sayfalama ve arama icin ortak yardimci, mock servislerde tekrar yazmamak icin. */
export function paginate<T>(items: T[], page = 1, pageSize = 20) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = clamp(page, 1, totalPages);
  return {
    items: items.slice((safePage - 1) * pageSize, safePage * pageSize),
    page: safePage,
    pageSize,
    total,
    totalPages,
  };
}

/** Aktif dile gore kucuk harf karsilastirmasi yapar (Turkce I/i ozel durumu dahil). */
export function matchesSearch(haystack: (string | undefined)[], needle?: string) {
  if (!needle?.trim()) return true;
  const q = lower(needle.trim());
  return haystack.some((value) => value && lower(value).includes(q));
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase('tr') ?? '')
    .join('');
}

/** Ad soyaddan sabit bir avatar rengi uretir. */
export function avatarTone(name: string) {
  const tones = [
    'bg-brand-soft text-brand-ink',
    'bg-info-soft text-info-ink',
    'bg-gold-soft text-gold-ink',
    'bg-success-soft text-success-ink',
    'bg-danger-soft text-danger-ink',
    'bg-warning-soft text-warning-ink',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return tones[hash % tones.length];
}

export function downloadBlob(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([`﻿${content}`], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers.join(';'), ...rows.map((row) => headers.map((h) => escape(row[h])).join(';'))].join('\n');
}
