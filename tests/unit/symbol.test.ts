import { expect, test } from 'vitest';
import { symbolOf } from '../../src/lib/symbol.ts';

test.each([
  ['Python', 'Py'],
  ['TypeScript', 'Ts'],
  ['PostgreSQL', 'Ps'],
  ['jQuery', 'Jq'],
  ['HTML', 'Ht'],
  ['Node.js', 'Nj'],
  ['C++', 'C++'],
  ['C#', 'C#'],
  ['Go', 'Go'],
  ['SQL', 'SQL'],
  ['Struktur data', 'Sd'],
  ['Logika dan algoritma', 'La'],
  ['Cara kerja komputer', 'Ck'],
  ['Kompleksitas (Big O)', 'Ko'],
  ['データ構造', 'デー'],
])('%s → %s', (name, symbol) => {
  expect(symbolOf(name)).toBe(symbol);
});
