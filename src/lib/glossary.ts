// Glosarium: pengelompokan per huruf dan pencarian `<Term id>` di isi halaman. Murni.
import { outsideFences } from './markdown.ts';

/** Huruf awal tanpa tanda diakritik; istilah yang diawali angka atau simbol masuk `#`. */
export function initialOf(term: string): string {
  const first = [...term.normalize('NFD').toLocaleUpperCase()].find((char) => /[\p{L}\p{N}]/u.test(char));
  return first !== undefined && /\p{L}/u.test(first) ? first : '#';
}

/** Istilah urut abjad dalam bahasa halaman, dikelompokkan per huruf awal. */
export function groupByInitial<T extends { term: string }>(entries: T[], locale: string): { initial: string; entries: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const entry of [...entries].sort((a, b) => a.term.localeCompare(b.term, locale))) {
    const initial = initialOf(entry.term);
    groups.set(initial, [...(groups.get(initial) ?? []), entry]);
  }
  return [...groups]
    .map(([initial, list]) => ({ initial, entries: list }))
    .sort((a, b) => a.initial.localeCompare(b.initial, locale));
}

/** ID yang dipakai komponen `<Term id="…">` di isi MDX, di luar blok kode berpagar. */
export const extractTermIds = (body: string): string[] =>
  [...outsideFences(body).matchAll(/<Term\s[^>]*?\bid=(["'])(.*?)\1/g)].map((match) => match[2]!);
