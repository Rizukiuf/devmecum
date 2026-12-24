import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import type { TechPage } from '../../src/lib/data.ts';
import { templateSchema } from '../../src/lib/schemas.ts';
import { buildTechSidebar, paginate, siteSidebar } from '../../src/lib/sidebar.ts';

const templatesFile = fileURLToPath(new URL('../../src/data/templates.yaml', import.meta.url));
const tplA = (parse(readFileSync(templatesFile, 'utf8')) as unknown[])
  .map((t) => templateSchema.parse(t))
  .find((t) => t.id === 'A')!;

const BASE = '/languages/python/';
const p = (chapter: number, relPath: string, title: string): TechPage => {
  const path = relPath.replace(/\.mdx$/, '');
  const isIndex = relPath === 'index.mdx';
  return {
    id: isIndex ? 'languages/python' : `languages/python/${path}`,
    href: isIndex ? BASE : `${BASE}${path}/`,
    title,
    chapter,
    relPath,
    slug: isIndex ? '' : path.split('/').pop()!,
    status: 'terbit',
  };
};
const pages = [
  p(1, 'index.mdx', 'Python'),
  p(2, '02-pengenalan/apa-itu.mdx', 'Apa itu Python'),
  p(4, '04-sintaks-dasar/operator.mdx', 'Operator'),
  p(4, '04-sintaks-dasar/variabel.mdx', 'Variabel'),
];
const current = `${BASE}04-sintaks-dasar/variabel/`;
const domain = { id: 'languages', name: 'Bahasa pemrograman' };
const domains = [
  { id: 'foundations', name: 'Fondasi' },
  domain,
  { id: 'web-frontend', name: 'Web frontend' },
];
const text = {
  home: 'Beranda',
  roadmaps: 'Roadmap',
  catalog: 'Katalog',
  glossary: 'Glosarium',
  domains: 'Domain',
  overview: 'Ringkasan',
  path: (path: string) => path,
};
const sb = buildTechSidebar({ techName: 'Python', template: tplA, pages, currentHref: current, domain, text });

type Entry = (typeof sb)[number];
const group = (entries: Entry[], label: string) => {
  const found = entries.find((e) => e.type === 'group' && e.label === label);
  if (found?.type !== 'group') throw new Error(`grup ${label} tidak ada`);
  return found;
};
const tech = group(sb, 'Python');

test('Beranda, Roadmap, Katalog, Glosarium, domain, lalu grup teknologi', () => {
  expect(sb.map((e) => e.label)).toEqual(['Beranda', 'Roadmap', 'Katalog', 'Glosarium', 'Bahasa pemrograman', 'Python']);
  expect(sb[0]).toMatchObject({ type: 'link', href: '/', isCurrent: false });
  expect(sb[1]).toMatchObject({ type: 'link', href: '/roadmaps/', isCurrent: false });
  expect(sb[2]).toMatchObject({ type: 'link', href: '/catalog/', isCurrent: false });
  expect(sb[3]).toMatchObject({ type: 'link', href: '/glossary/', isCurrent: false });
  expect(sb[4]).toMatchObject({ type: 'link', href: '/languages/', isCurrent: false });
});

test('Ringkasan lalu subgrup per bab berurutan', () => {
  expect(tech.entries.map((e) => e.label)).toEqual(['Ringkasan', '2 · Pengenalan', '4 · Sintaks dasar']);
  expect(tech.entries[0]).toMatchObject({ type: 'link', href: BASE });
});

test('bab tanpa halaman tidak muncul', () => {
  expect(tech.entries.map((e) => e.label)).not.toContain('3 · Lingkungan kerja');
});

test('halaman dalam bab mengikuti urutan yang diberikan', () => {
  expect(group(tech.entries, '4 · Sintaks dasar').entries.map((e) => e.label)).toEqual(['Operator', 'Variabel']);
});

test('halaman aktif ditandai dan grupnya terbuka', () => {
  const bab4 = group(tech.entries, '4 · Sintaks dasar');
  expect(bab4.entries.find((e) => e.label === 'Variabel')).toMatchObject({ isCurrent: true, href: current });
  expect(bab4.entries.find((e) => e.label === 'Operator')).toMatchObject({ isCurrent: false });
  expect(bab4.collapsed).toBe(false);
  expect(group(tech.entries, '2 · Pengenalan').collapsed).toBe(true);
  expect(tech.collapsed).toBe(false);
});

test('setiap entri punya bentuk yang diminta Starlight', () => {
  expect(sb[0]).toEqual({ type: 'link', label: 'Beranda', href: '/', isCurrent: false, badge: undefined, attrs: {} });
  expect(tech.badge).toBeUndefined();
});

test('halaman tanpa teknologi mendapat Beranda, Roadmap, Katalog, Glosarium, dan grup Domain', () => {
  const site = siteSidebar('/', domains, text);
  expect(site.map((e) => e.label)).toEqual(['Beranda', 'Roadmap', 'Katalog', 'Glosarium', 'Domain']);
  expect(site[0]).toMatchObject({ type: 'link', href: '/', isCurrent: true });
  expect(site[2]).toMatchObject({ type: 'link', href: '/catalog/', isCurrent: false });
  const grup = group(site, 'Domain');
  expect(grup.collapsed).toBe(false);
  expect(grup.entries).toEqual(
    domains.map((d) => ({
      type: 'link',
      label: d.name,
      href: `/${d.id}/`,
      isCurrent: false,
      badge: undefined,
      attrs: {},
    })),
  );
});

test('Katalog menjadi aktif di /catalog/', () => {
  const site = siteSidebar('/catalog/', domains, text);
  expect(site[0]).toMatchObject({ isCurrent: false });
  expect(site[2]).toMatchObject({ href: '/catalog/', isCurrent: true });
});

test('tautan domain menjadi aktif di halaman domainnya', () => {
  const grup = group(siteSidebar('/languages/', domains, text), 'Domain');
  expect(grup.entries.map((e) => e.type === 'link' && e.isCurrent)).toEqual([false, true, false]);
});

test('pagination tetap di dalam teknologi', () => {
  const first = paginate(pages, pages[0]!.href);
  expect(first.prev).toBeUndefined();
  expect(first.next).toMatchObject({ type: 'link', href: pages[1]!.href, label: 'Apa itu Python' });

  const last = paginate(pages, pages.at(-1)!.href);
  expect(last.next).toBeUndefined();
  expect(last.prev).toMatchObject({ href: pages[2]!.href, label: 'Operator' });
});

test('pagination untuk halaman yang tidak dikenal kosong', () => {
  expect(paginate(pages, '/lain/')).toEqual({ prev: undefined, next: undefined });
});

test('sidebar bahasa lain memakai teks dan alamat bahasanya', () => {
  const en = { home: 'Home', roadmaps: 'Roadmaps', catalog: 'Catalog', glossary: 'Glossary', domains: 'Fields', overview: 'Overview', path: (path: string) => `/en${path}` };
  const site = siteSidebar('/en/catalog/', [{ id: 'foundations', name: 'Fundamentals' }], en);
  expect(site[0]).toMatchObject({ label: 'Home', href: '/en/' });
  expect(site[2]).toMatchObject({ label: 'Catalog', href: '/en/catalog/', isCurrent: true });
  expect(group(site, 'Fields').entries[0]).toMatchObject({ label: 'Fundamentals', href: '/en/foundations/' });
});
