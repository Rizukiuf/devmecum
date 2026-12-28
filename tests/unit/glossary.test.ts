import { expect, test } from 'vitest';
import { extractTermIds, groupByInitial, initialOf } from '../../src/lib/glossary.ts';

test.each([['Cache', 'C'], ['kernel', 'K'], ['Élan', 'E'], ['.NET', 'N'], ['2FA', '#'], ['日本', '日']])('initialOf(%s)', (term, initial) => {
  expect(initialOf(term)).toBe(initial);
});

test('groupByInitial mengurutkan huruf dan istilahnya', () => {
  const groups = groupByInitial([{ term: 'Port' }, { term: 'cache' }, { term: 'API' }, { term: 'Callback' }], 'id');
  expect(groups.map(({ initial, entries }) => [initial, entries.map(({ term }) => term)])).toEqual([
    ['A', ['API']],
    ['C', ['cache', 'Callback']],
    ['P', ['Port']],
  ]);
});

test('extractTermIds mengabaikan contoh di dalam blok kode berpagar', () => {
  const body = '<Term id="cache">c</Term>\n```mdx\n<Term id="contoh" />\n```\n<Term id="port" />';
  expect(extractTermIds(body)).toEqual(['cache', 'port']);
});

test('extractTermIds membaca kedua jenis kutip dan bentuk tanpa isi', () => {
  expect(extractTermIds(`<Term id="cache">c</Term> <Term id='port' /> <TermLain id="x" />`)).toEqual(['cache', 'port']);
});
