// Nilai-nilai enum di data dan frontmatter. Tanpa zod, supaya aman ikut bundel
// browser. Nilainya kode internal; teks yang dibaca orang ada di src/content/i18n/.
export const LEVELS = ['dasar', 'menengah', 'lanjut', 'profesional', 'umum'] as const;
export const STATUSES = ['draf', 'terbit'] as const;
export const TECH_TYPES = [
  'language',
  'framework',
  'library',
  'tool',
  'platform',
  'database',
  'concept',
  'standard',
] as const;
export const ADOPTIONS = ['arus-utama', 'mapan', 'berkembang', 'khusus', 'warisan'] as const;
export const TRENDS = ['naik', 'stabil', 'turun'] as const;
/** Jalur di peta: kelompok domain yang berbagi warna (`--dm-line-*`). `core` adalah pangkal semua jalur. */
export const LINES = ['core', 'web', 'app', 'data', 'infra', 'craft'] as const;
/** Tingkat kematangan (src/lib/maturity.ts). */
export const STAGES = [0, 1, 2, 3, 4, 5] as const;

export type Level = (typeof LEVELS)[number];
export type TechType = (typeof TECH_TYPES)[number];
export type Adoption = (typeof ADOPTIONS)[number];
export type Trend = (typeof TRENDS)[number];
export type Line = (typeof LINES)[number];
export type Stage = (typeof STAGES)[number];
