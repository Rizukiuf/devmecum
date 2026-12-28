import { expect, test } from 'vitest';
import { markPublished, pendingTopics, setSources, sourcesSection, titledCodeBlocks } from '../../src/lib/content-tools.ts';

const tech = (slug: string, extra: Partial<{ domain: string; template: string; adoption: string; requires: string[] }> = {}) => ({
  slug,
  domain: 'web',
  template: 'A',
  requires: [],
  ...extra,
});

test('pendingTopics: hanya yang belum ditulis, urut domain lalu pemakai', () => {
  const techs = [
    tech('http', { template: 'E' }),
    tech('rest', { template: 'E', requires: ['http'] }),
    tech('graphql', { template: 'E', requires: ['http', 'rest/sejarah'] }),
    tech('react', { domain: 'frontend', requires: ['http'] }),
  ];
  const topics = pendingTopics(techs, new Set(['react']));
  expect(topics.map((topic) => topic.slug)).toEqual(['http', 'rest', 'graphql']);
  expect(topics[0]).toMatchObject({ dependents: 3, waiting: [] });
  expect(topics[2]).toMatchObject({ dependents: 0, waiting: ['http', 'rest'] });
  expect(pendingTopics(techs, new Set(), { template: 'A' }).map((topic) => topic.slug)).toEqual(['react']);
});

test('pendingTopics: dengan adoption, prasyarat yang belum ditulis ikut masuk', () => {
  const techs = [tech('http'), tech('dns'), tech('rest', { adoption: 'arus-utama', requires: ['http', 'dns'] })];
  const topics = pendingTopics(techs, new Set(['dns']), { adoption: 'arus-utama' });
  expect(topics.map((topic) => topic.slug).sort()).toEqual(['http', 'rest']);
});

const page = `---
title: Contoh
status: draf
lastVerified: 2026-12-20
sources:
  - https://lama.example.com
codeTested: true
---

Isi dengan [tautan](https://a.example.com).

## Sumber resmi

- [A](https://a.example.com)
- [B](https://b.example.com/docs)

## Lain

- [C](https://c.example.com)
`;

test('sourcesSection dan setSources mengisi sources dari bagian Sumber resmi', () => {
  const urls = sourcesSection(page);
  expect(urls).toEqual(['https://a.example.com', 'https://b.example.com/docs']);
  const next = setSources(page, urls);
  expect(next).toContain('sources:\n  - https://a.example.com\n  - https://b.example.com/docs\ncodeTested: true\n---\n');
  expect(next).not.toContain('lama.example.com');
  expect(next.endsWith(page.slice(page.indexOf('\nIsi')))).toBe(true);
});

test('sourcesSection: galat bila bagiannya tidak ada', () => {
  expect(() => sourcesSection('---\ntitle: x\n---\nisi')).toThrow('Sumber resmi');
});

test('markPublished menyetel status dan kedua tanggal', () => {
  const next = markPublished(page, '2026-12-28');
  expect(next).toContain('status: terbit\nlastVerified: 2026-12-28\nfactChecked: 2026-12-28\nsources:');
  expect(() => markPublished(next, '2026-12-28')).toThrow('draf');
  expect(() => markPublished(page, '28 Desember 2026')).toThrow('YYYY-MM-DD');
});

test('markPublished mengganti factChecked lama', () => {
  const old = page.replace('lastVerified: 2026-12-20\n', 'lastVerified: 2026-12-20\nfactChecked: 2026-12-20\n');
  const next = markPublished(old, '2026-12-28');
  expect(next.match(/factChecked/g)).toHaveLength(1);
  expect(next).toContain('factChecked: 2026-12-28');
});

test('titledCodeBlocks hanya mengambil blok yang punya title', () => {
  const text = [
    '```py title="hello.py"',
    'print("hai")',
    '```',
    '```sh',
    'python hello.py',
    '```',
    "````js title='a/b.js' {2}",
    'const x = "```";',
    '````',
  ].join('\r\n');
  expect(titledCodeBlocks(text)).toEqual([
    { title: 'hello.py', code: 'print("hai")\n' },
    { title: 'a/b.js', code: 'const x = "```";\n' },
  ]);
});
