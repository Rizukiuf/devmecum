import { expect, test } from 'vitest';
import type { CatalogEntry } from '../../src/lib/catalog.ts';
import { nextTopics } from '../../src/lib/next-topics.ts';

const entry = (slug: string, over: Partial<CatalogEntry> = {}): CatalogEntry => ({
  slug,
  name: slug,
  domain: 'web',
  domainName: 'Web',
  domainOrder: 1,
  line: 'web',
  type: 'library',
  stage: 0,
  useCases: [],
  tags: [],
  website: 'https://example.com',
  docs: 'https://example.com/docs',
  ...over,
});
const slugs = (entries: CatalogEntry[]) => entries.map(({ slug }) => slug);

test('hanya topik yang mensyaratkannya secara langsung', () => {
  const techs = [
    { slug: 'js', requires: [] },
    { slug: 'ts', requires: ['js'] },
    { slug: 'angular', requires: ['ts'] },
  ];
  const catalog = techs.map(({ slug }) => entry(slug));
  expect(slugs(nextTopics('js', techs, catalog))).toEqual(['ts']);
  expect(nextTopics('angular', techs, catalog)).toEqual([]);
});

test('yang punya halaman didahulukan, lalu menurut adopsi, lalu urutan katalog', () => {
  const catalog = [
    entry('a', { adoption: 'khusus' }),
    entry('b'),
    entry('c', { adoption: 'arus-utama' }),
    entry('d', { adoption: 'mapan', href: '/web/d/' }),
    entry('e', { adoption: 'arus-utama' }),
  ];
  const techs = catalog.map(({ slug }) => ({ slug, requires: ['js'] }));
  expect(slugs(nextTopics('js', techs, catalog))).toEqual(['d', 'c', 'e', 'a', 'b']);
});
