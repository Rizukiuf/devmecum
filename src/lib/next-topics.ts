// Topik lanjutan sebuah teknologi: kebalikan `requires`. Murni, tanpa `astro:content`.
import type { CatalogEntry } from './catalog.ts';
import { ADOPTIONS } from './enums.ts';
import type { Tech } from './schemas.ts';

/** Jumlah topik lanjutan yang langsung tampil; sisanya dilipat. */
export const NEXT_TOPICS_SHOWN = 6;

const adoptionRank = ({ adoption }: CatalogEntry) => (adoption === undefined ? ADOPTIONS.length : ADOPTIONS.indexOf(adoption));

/**
 * Teknologi yang menyebut `slug` sebagai prasyarat langsung. Yang sudah punya
 * Ringkasan didahulukan, lalu menurut adopsi; selebihnya mengikuti urutan katalog.
 */
export function nextTopics(slug: string, techs: Pick<Tech, 'slug' | 'requires'>[], catalog: CatalogEntry[]): CatalogEntry[] {
  const dependents = new Set(techs.filter(({ requires }) => requires.includes(slug)).map((tech) => tech.slug));
  return catalog
    .filter((entry) => dependents.has(entry.slug))
    .sort((a, b) => Number(b.href !== undefined) - Number(a.href !== undefined) || adoptionRank(a) - adoptionRank(b));
}
