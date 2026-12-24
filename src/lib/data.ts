// Pembaca data untuk kode Astro (komponen, halaman, route middleware).
// Berkas ini memakai `astro:content`, jadi TIDAK bisa diimpor skrip Node;
// skrip memakai src/lib/validate.ts.
//
// Fungsi yang mengembalikan teks atau tautan menerima `locale`. Halaman bahasa
// bawaan adalah acuan struktur; terjemahan hanya mengganti judul dan alamatnya.
import { getCollection, getEntry } from 'astro:content';
import { buildIdIndex, pageSlug, type IdIndex } from './ids.ts';
import { computeStage, type Stage } from './maturity.ts';
import { buildCatalog, type CatalogEntry } from './catalog.ts';
import { DEFAULT_LOCALE, localized, localizePath, splitLocale } from './locales.ts';
import { readMetricsFile, type TechMetrics } from './metrics.ts';
import type { Line } from './enums.ts';
import { nextTopics } from './next-topics.ts';
import { itemTechs } from './roadmap.ts';
import { isFixtureTech, type Domain, type GlossaryTerm, type Roadmap, type Tech, type Template } from './schemas.ts';

export type TechPage = {
  /** ID entri Starlight, mis. `languages/python/04-sintaks-dasar/variabel`. */
  id: string;
  href: string;
  title: string;
  description?: string;
  chapter: number;
  /** Path relatif terhadap folder teknologi, mis. `04-sintaks-dasar/variabel.mdx`. */
  relPath: string;
  /** Slug halaman untuk ID rujukan; teks kosong untuk Ringkasan. */
  slug: string;
  status: 'draf' | 'terbit';
};

const fixturesEnabled = () => process.env.DEVMECUM_FIXTURES === '1';

// Di build produksi data tidak berubah, jadi hasilnya disimpan: tanpa ini setiap
// halaman membaca ulang seluruh koleksi. Di mode dev selalu dibaca ulang.
const cache = new Map<string, Promise<unknown>>();
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!import.meta.env.PROD) return load();
  if (!cache.has(key)) cache.set(key, load());
  return cache.get(key) as Promise<T>;
}

const loadTechs = () =>
  cached('tech', async () => (await getCollection('tech')).map((entry) => entry.data as Tech));

/** Semua teknologi untuk daftar publik. Teknologi uji hanya ikut bila DEVMECUM_FIXTURES=1. */
export async function getAllTech(locale = DEFAULT_LOCALE): Promise<Tech[]> {
  const techs = (await loadTechs()).map((tech) => localized(tech, locale));
  return fixturesEnabled() ? techs : techs.filter((tech) => !isFixtureTech(tech.slug));
}

export async function getTech(slug: string, locale = DEFAULT_LOCALE): Promise<Tech | undefined> {
  const tech = (await loadTechs()).find((item) => item.slug === slug);
  return tech && localized(tech, locale);
}

export async function getDomain(id: string, locale = DEFAULT_LOCALE): Promise<Domain | undefined> {
  return (await getAllDomains(locale)).find((domain) => domain.id === id);
}

/** Semua domain, urut `order`. */
export function getAllDomains(locale = DEFAULT_LOCALE): Promise<Domain[]> {
  return cached(`domains:${locale}`, async () =>
    (await getCollection('domains'))
      .map((entry) => localized(entry.data as Domain, locale))
      .sort((a, b) => a.order - b.order),
  );
}

export async function getTemplate(id: string, locale = DEFAULT_LOCALE): Promise<Template | undefined> {
  const template = (await getEntry('templates', id))?.data as Template | undefined;
  return template && { ...template, chapters: template.chapters.map((chapter) => localized(chapter, locale)) };
}

const loadPages = (locale: string) =>
  cached(`pages:${locale}`, async () => {
    const techs = new Map((await loadTechs()).map((tech) => [tech.slug, tech]));
    // Di produksi halaman draf tidak ada di situs, jadi tidak boleh muncul di navigasi.
    const entries = await getCollection('docs', (entry) => !(import.meta.env.PROD && entry.data.draft));
    const pages = new Map<string, TechPage[]>();
    const translated = new Map<string, { title: string; description?: string | undefined }>();
    for (const entry of entries) {
      const { locale: own, rest } = splitLocale(entry.id);
      if (own === locale) translated.set(rest, entry.data);
    }

    for (const entry of entries) {
      if (splitLocale(entry.id).locale !== DEFAULT_LOCALE) continue;
      const tech = entry.data.tech === undefined ? undefined : techs.get(entry.data.tech);
      if (tech === undefined || entry.data.chapter === undefined) continue;

      const base = `${tech.domain}/${tech.slug}`;
      const rest = entry.id === base ? '' : entry.id.slice(base.length + 1);
      const relPath = rest === '' ? 'index.mdx' : `${rest}.mdx`;
      const { title, description } = translated.get(entry.id) ?? entry.data;
      const list = pages.get(tech.slug) ?? [];
      list.push({
        id: entry.id,
        href: localizePath(`/${entry.id}/`, locale),
        title,
        ...(description !== undefined && { description }),
        chapter: entry.data.chapter,
        relPath,
        slug: pageSlug(relPath),
        status: entry.data.status ?? 'draf',
      });
      pages.set(tech.slug, list);
    }

    for (const list of pages.values()) {
      list.sort((a, b) => a.chapter - b.chapter || a.relPath.localeCompare(b.relPath));
    }
    return pages;
  });

/** Halaman satu teknologi, urut bab lalu nama file. */
export async function getTechPages(slug: string, locale = DEFAULT_LOCALE): Promise<TechPage[]> {
  return (await loadPages(locale)).get(slug) ?? [];
}

/** Peta ID rujukan → URL (lihat src/lib/ids.ts). */
export function getIdIndex(): Promise<IdIndex> {
  return cached('ids', async () => {
    const techs = await loadTechs();
    const pages = [...(await loadPages(DEFAULT_LOCALE)).entries()].flatMap(([tech, list]) =>
      list.map((page) => ({ tech, relPath: page.relPath })),
    );
    return buildIdIndex(techs, pages).index;
  });
}

/** Tingkat kematangan teknologi, dihitung dari halaman yang terbit. */
export async function getStage(slug: string): Promise<Stage> {
  const tech = await getTech(slug);
  const template = tech === undefined ? undefined : await getTemplate(tech.template);
  if (template === undefined) return 0;
  const published = (await getTechPages(slug)).filter((page) => page.status === 'terbit');
  return computeStage({ template, published });
}

/**
 * Label dan tautan untuk rujukan ke teknologi lain (prasyarat, alternatif).
 * Tautan hanya diberikan bila teknologi itu sudah punya halaman Ringkasan yang
 * terbit; yang baru terdaftar tampil sebagai nama, yang tak dikenal sebagai ID.
 */
export async function getTechRef(id: string, locale = DEFAULT_LOCALE): Promise<{ label: string; href?: string }> {
  const tech = await getTech(id, locale);
  if (tech === undefined) return { label: id };
  const href = (await getStage(tech.slug)) >= 1 ? (await getIdIndex()).get(tech.slug) : undefined;
  return href === undefined ? { label: tech.name } : { label: tech.name, href: localizePath(href, locale) };
}

/**
 * Entri katalog untuk halaman domain dan katalog. Tautan hanya untuk teknologi
 * yang sudah punya Ringkasan terbit (tingkat 1 ke atas); tingkat 0 tidak punya halaman.
 */
export function getCatalog(locale = DEFAULT_LOCALE): Promise<CatalogEntry[]> {
  return cached(`catalog:${locale}`, async () => {
    const techs = await getAllTech(locale);
    const stages = new Map<string, Stage>();
    const hrefs = new Map<string, string>();
    const index = await getIdIndex();
    for (const tech of techs) {
      const stage = await getStage(tech.slug);
      stages.set(tech.slug, stage);
      const href = index.get(tech.slug);
      if (stage >= 1 && href !== undefined) hrefs.set(tech.slug, localizePath(href, locale));
    }
    return buildCatalog({ techs, domains: await getAllDomains(locale), stages, hrefs, locale });
  });
}

/** Topik yang mensyaratkan `slug`, untuk "Lanjut ke" di halaman Ringkasan. */
export async function getNextTopics(slug: string, locale = DEFAULT_LOCALE): Promise<CatalogEntry[]> {
  return nextTopics(slug, await getAllTech(locale), await getCatalog(locale));
}

export type RoadmapRef = { name: string; line: Line; href: string };
export type RoadmapView = RoadmapRef & {
  id: string;
  description: string;
  /** Roadmap pendahulu dan lanjutannya (kebalikan `after`). */
  after: RoadmapRef[];
  next: RoadmapRef[];
  stages: {
    title: string;
    description: string;
    items: { need: Roadmap['stages'][number]['items'][number]['need']; techs: CatalogEntry[] }[];
  }[];
};

/** Semua roadmap, urut `order`. Roadmap uji hanya ikut bila DEVMECUM_FIXTURES=1. */
export function getRoadmaps(locale = DEFAULT_LOCALE): Promise<RoadmapView[]> {
  return cached(`roadmaps:${locale}`, async () => {
    const techs = new Map((await getCatalog(locale)).map((entry) => [entry.slug, entry]));
    const roadmaps = (await getCollection('roadmaps'))
      .map((entry) => localized(entry.data as Roadmap, locale))
      .filter((roadmap) => fixturesEnabled() || !isFixtureTech(roadmap.id))
      .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    const ref = ({ id, name, line }: Roadmap): RoadmapRef => ({ name, line, href: localizePath(`/roadmaps/${id}/`, locale) });

    return roadmaps.map((roadmap) => ({
      ...ref(roadmap),
      id: roadmap.id,
      description: roadmap.description,
      after: roadmaps.filter(({ id }) => roadmap.after.includes(id)).map(ref),
      next: roadmaps.filter(({ after }) => after.includes(roadmap.id)).map(ref),
      stages: roadmap.stages.map((stage) => {
        const { title, description, items } = localized(stage, locale);
        return {
          title,
          description,
          items: items.map((item) => ({
            need: item.need,
            techs: itemTechs(item).map((slug) => {
              const tech = techs.get(slug);
              if (tech === undefined) throw new Error(`Roadmap "${roadmap.id}": teknologi "${slug}" tidak ada di katalog`);
              return tech;
            }),
          })),
        };
      }),
    }));
  });
}

export type GlossaryEntry = {
  id: string;
  term: string;
  description: string;
  /** Warna jalur teknologi terkait yang pertama. */
  line: Line;
  related: { label: string; href?: string }[];
};

/** Semua istilah glosarium. Istilah uji hanya ikut bila DEVMECUM_FIXTURES=1. */
export function getGlossary(locale = DEFAULT_LOCALE): Promise<GlossaryEntry[]> {
  return cached(`glossary:${locale}`, async () => {
    const lines = new Map((await getCatalog(locale)).map((entry) => [entry.slug, entry.line]));
    const terms = (await getCollection('glossary'))
      .map((entry) => localized(entry.data as GlossaryTerm, locale))
      .filter((term) => fixturesEnabled() || !isFixtureTech(term.id));
    return Promise.all(
      terms.map(async ({ id, term, description, tech }) => ({
        id,
        term,
        description,
        line: lines.get(tech[0]!) ?? 'core',
        related: await Promise.all(tech.map((slug) => getTechRef(slug, locale))),
      })),
    );
  });
}

/**
 * Metrik popularitas satu teknologi dari berkas yang ditulis saat deploy
 * (`DEVMECUM_METRICS_FILE`, bawaan `src/data/metrics/metrics.json`). Tanpa berkas
 * atau tanpa entri, hasilnya `undefined` dan angka tidak ditampilkan.
 */
export async function getMetrics(slug: string): Promise<TechMetrics | undefined> {
  const file = await cached('metrics', async () =>
    readMetricsFile(process.env.DEVMECUM_METRICS_FILE ?? 'src/data/metrics/metrics.json'),
  );
  return file !== undefined && Object.hasOwn(file.tech, slug) ? file.tech[slug] : undefined;
}
