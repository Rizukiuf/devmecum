// Metrik popularitas (bintang GitHub, unduhan paket). Diambil saat deploy oleh
// scripts/update-metrics.mjs ke src/data/metrics/metrics.json, yang tidak masuk
// Git. Build tanpa berkas itu tetap berjalan; angkanya saja yang tidak tampil.
import { readFileSync } from 'node:fs';
import { parseCalendarDate } from './freshness.ts';
import { DOWNLOAD_REGISTRIES, type DownloadRegistry } from './schemas.ts';

export type TechMetrics = {
  github?: { stars: number; date: string };
  downloads?: { registry: DownloadRegistry; period: 'minggu' | '90-hari'; value: number; date: string };
};
export type MetricsFile = { generated: string; tech: Record<string, TechMetrics> };

/** Bila ada berkas lama, nilainya dipertahankan per kolom (github, downloads); nilai baru menimpanya. */
export function mergeMetrics(
  previous: MetricsFile | undefined,
  fresh: Record<string, TechMetrics>,
  generated: string,
): MetricsFile {
  const tech: Record<string, TechMetrics> = structuredClone(previous?.tech ?? {});
  for (const [slug, metrics] of Object.entries(fresh)) {
    tech[slug] = { ...tech[slug], ...structuredClone(metrics) };
  }
  return { generated, tech };
}

/** `12345` → `12,3 rb` (id) atau `12.3K` (en). */
export function formatCompact(value: number, locale = 'id'): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isDate = (value: unknown): value is string => typeof value === 'string' && parseCalendarDate(value) !== undefined;
const isRegistry = (value: unknown): value is DownloadRegistry =>
  (DOWNLOAD_REGISTRIES as readonly unknown[]).includes(value);

/** Kolom yang bentuknya salah dibuang supaya tampilan tidak pernah memuat "NaN". */
function cleanMetrics(raw: unknown): TechMetrics {
  const result: TechMetrics = {};
  if (!isRecord(raw)) return result;
  const { github, downloads } = raw;
  if (isRecord(github) && isCount(github.stars) && isDate(github.date)) {
    result.github = { stars: github.stars, date: github.date };
  }
  if (
    isRecord(downloads) &&
    isRegistry(downloads.registry) &&
    (downloads.period === 'minggu' || downloads.period === '90-hari') &&
    isCount(downloads.value) &&
    isDate(downloads.date)
  ) {
    result.downloads = {
      registry: downloads.registry,
      period: downloads.period,
      value: downloads.value,
      date: downloads.date,
    };
  }
  return result;
}

/** Membaca berkas metrik; tidak pernah melempar (tidak ada, rusak, atau bentuk salah → undefined). */
export function readMetricsFile(path: string): MetricsFile | undefined {
  try {
    const data: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (!isRecord(data) || !isRecord(data.tech)) return undefined;
    // Tanpa prototipe, dan `__proto__` dilewati: berkas ini bukan sumber tepercaya.
    const tech: Record<string, TechMetrics> = Object.create(null);
    for (const [slug, raw] of Object.entries(data.tech)) {
      if (slug !== '__proto__') tech[slug] = cleanMetrics(raw);
    }
    return { generated: typeof data.generated === 'string' ? data.generated : '', tech };
  } catch {
    return undefined;
  }
}
