// Pembantu kerja konten untuk `scripts/content.mjs`: topik yang belum punya
// Ringkasan, isi `sources`, blok kode untuk diuji, dan penandaan terbit. Murni.
import { splitFrontmatter } from './frontmatter.ts';
import { parseCalendarDate } from './freshness.ts';
import { extractLinks } from './links.ts';

export type TopicInput = { slug: string; domain: string; template: string; adoption?: string; requires: string[] };
export type PendingTopic = {
  slug: string;
  domain: string;
  template: string;
  /** Jumlah teknologi yang mensyaratkan topik ini. */
  dependents: number;
  /** Prasyarat yang juga belum punya Ringkasan. */
  waiting: string[];
};

/**
 * Teknologi tanpa Ringkasan, urut domain lalu jumlah pemakainya. Dengan
 * `adoption`, prasyarat topik terpilih yang belum ditulis ikut masuk.
 */
export function pendingTopics(
  techs: TopicInput[],
  written: Set<string>,
  filter: { template?: string; adoption?: string } = {},
): PendingTopic[] {
  const bySlug = new Map(techs.map((tech) => [tech.slug, tech]));
  const pending = new Set(techs.filter((tech) => !written.has(tech.slug)).map((tech) => tech.slug));
  const chosen = new Set<string>();
  const add = (slug: string, withPrereqs: boolean): void => {
    if (!pending.has(slug) || chosen.has(slug)) return;
    chosen.add(slug);
    if (withPrereqs) for (const id of bySlug.get(slug)!.requires) add(id.split('/')[0]!, true);
  };
  for (const tech of techs) {
    if (filter.template !== undefined && tech.template !== filter.template) continue;
    if (filter.adoption !== undefined && tech.adoption !== filter.adoption) continue;
    add(tech.slug, filter.adoption !== undefined);
  }

  const dependents = new Map<string, number>();
  for (const tech of techs) {
    for (const id of new Set(tech.requires.map((ref) => ref.split('/')[0]!))) {
      dependents.set(id, (dependents.get(id) ?? 0) + 1);
    }
  }
  return [...chosen]
    .map((slug) => {
      const tech = bySlug.get(slug)!;
      return {
        slug,
        domain: tech.domain,
        template: tech.template,
        dependents: dependents.get(slug) ?? 0,
        waiting: tech.requires.map((id) => id.split('/')[0]!).filter((id) => pending.has(id)),
      };
    })
    .sort((a, b) => a.domain.localeCompare(b.domain) || b.dependents - a.dependents || a.slug.localeCompare(b.slug));
}

function frontmatterOf(text: string): { yaml: string; body: string } {
  const split = splitFrontmatter(text);
  if (split === null) throw new Error('Halaman tidak punya frontmatter');
  return split;
}

const joinFrontmatter = (yaml: string, body: string): string => `---\n${yaml}\n---\n${body}`;

/** URL https di bagian "## Sumber resmi", urut kemunculan. */
export function sourcesSection(text: string): string[] {
  const { body } = frontmatterOf(text);
  const start = body.search(/^## Sumber resmi\s*$/m);
  if (start === -1) throw new Error('Bagian "## Sumber resmi" tidak ditemukan');
  const rest = body.slice(start).replace(/^.*\n/, '');
  const end = rest.search(/^## /m);
  return extractLinks(end === -1 ? rest : rest.slice(0, end));
}

/** Mengganti daftar `sources` di frontmatter. */
export function setSources(text: string, urls: string[]): string {
  const { yaml, body } = frontmatterOf(text);
  const block = /^sources:.*\n(?:[ \t]+.*\n?|-.*\n?)*/m;
  if (!block.test(`${yaml}\n`)) throw new Error('Frontmatter tidak punya `sources`');
  const next = `${yaml}\n`.replace(block, `sources:\n${urls.map((url) => `  - ${url}\n`).join('')}`).replace(/\n$/, '');
  return joinFrontmatter(next, body);
}

/** Menandai halaman terbit: `status: terbit`, `lastVerified` dan `factChecked` ke `date` (YYYY-MM-DD). */
export function markPublished(text: string, date: string): string {
  if (parseCalendarDate(date) === undefined) throw new Error(`Tanggal "${date}" harus berbentuk YYYY-MM-DD`);
  const { yaml, body } = frontmatterOf(text);
  if (!/^status: draf$/m.test(yaml)) throw new Error('Halaman tidak berstatus `draf`');
  if (!/^lastVerified: /m.test(yaml)) throw new Error('Frontmatter tidak punya `lastVerified`');
  const next = yaml
    .replace(/^status: draf$/m, 'status: terbit')
    .replace(/^factChecked: .*\n?/m, '')
    .replace(/^lastVerified: .*$/m, `lastVerified: ${date}\nfactChecked: ${date}`);
  return joinFrontmatter(next, body);
}

/** Blok kode berpagar yang punya `title="…"`, untuk ditulis ke berkas dan dijalankan. */
export function titledCodeBlocks(text: string): { title: string; code: string }[] {
  const blocks: { title: string; code: string }[] = [];
  const pattern = /^ {0,3}(`{3,}|~{3,})[^\n]*?\btitle=(["'])(.+?)\2[^\n]*\n([\s\S]*?)^ {0,3}\1[ \t]*$/gm;
  for (const match of text.replaceAll('\r\n', '\n').matchAll(pattern)) {
    blocks.push({ title: match[3]!, code: match[4]! });
  }
  return blocks;
}
