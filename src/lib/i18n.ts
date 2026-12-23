// Teks, tautan, tanggal, dan angka dalam bahasa halaman yang sedang dirender.
// Teksnya ada di src/content/i18n/<bahasa>.json; yang belum diterjemahkan
// memakai teks bahasa bawaan.
import type dictionary from '../content/i18n/id.json';
import { formatDate } from './freshness.ts';
import { localizePath, splitLocale } from './locales.ts';
import { formatCompact } from './metrics.ts';

export type TextKey = keyof typeof dictionary;
export type Translate = (key: TextKey, values?: Record<string, string | number>) => string;

export function useI18n({ locals, url }: { locals: App.Locals; url: URL }) {
  const { locale } = splitLocale(url.pathname);
  // Astro sudah meng-escape keluaran; escape kedua oleh i18next akan merusak teks.
  const t: Translate = (key, values) => locals.t(key, { ...values, interpolation: { escapeValue: false } });
  return {
    locale,
    t,
    path: (path: string) => localizePath(path, locale),
    date: (date: Date) => formatDate(date, locale),
    compact: (value: number) => formatCompact(value, locale),
  };
}
