// Pembaca frontmatter untuk skrip di luar Astro. Tahan terhadap BOM dan akhir
// baris CRLF, yang biasa muncul pada file yang ditulis editor di Windows.
import { parse } from 'yaml';

export type Frontmatter = { data: Record<string, unknown>; body: string };

/** YAML mentah dan isi halaman, berakhir baris LF. `null` bila file tidak diawali blok frontmatter. */
export function splitFrontmatter(text: string): { yaml: string; body: string } | null {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (lines[0]?.trimEnd() !== '---') return null;

  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---');
  if (end === -1) return null;
  return { yaml: lines.slice(1, end).join('\n'), body: lines.slice(end + 1).join('\n') };
}

/** Mengembalikan `null` bila file tidak diawali blok frontmatter. Melempar bila YAML-nya rusak. */
export function parseFrontmatter(text: string): Frontmatter | null {
  const split = splitFrontmatter(text);
  if (split === null) return null;

  const data: unknown = parse(split.yaml) ?? {};
  if (typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Frontmatter harus berupa pemetaan `kunci: nilai`');
  }
  return { data: data as Record<string, unknown>, body: split.body };
}
