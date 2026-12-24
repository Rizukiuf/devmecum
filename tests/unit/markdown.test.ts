import { expect, test } from 'vitest';
import { mdxToMarkdown, type MarkdownContext } from '../../src/lib/markdown.ts';

const context: MarkdownContext = {
  origin: 'https://contoh.id',
  card: '- **Jenis:** Konsep',
  term: (id) => `istilah ${id}`,
  labels: {
    pros: 'Keunggulan',
    cons: 'Kelemahan',
    bestPractice: 'Praktik terbaik',
    versionNote: (version) => `Baru di versi ${version}`,
    aside: (type) => `Judul ${type}`,
  },
};
const convert = (...lines: string[]) => mdxToMarkdown(lines.join('\n'), context);

test('impor dibuang, kartu data dan daftar berjudul diganti', () => {
  expect(
    convert(
      "import TechCard from '@components/TechCard.astro';",
      '',
      '## Kartu data',
      '',
      '<TechCard />',
      '',
      '<ProsCons>',
      '<Fragment slot="keunggulan">',
      '',
      '- Cepat',
      '',
      '</Fragment>',
      '<Fragment slot="kelemahan">',
      '',
      '- Rumit',
      '',
      '</Fragment>',
      '</ProsCons>',
    ),
  ).toBe('## Kartu data\n\n- **Jenis:** Konsep\n\n### Keunggulan\n\n- Cepat\n\n### Kelemahan\n\n- Rumit\n');
});

test('istilah menjadi teks biasa dan tautan internal menjadi alamat lengkap', () => {
  expect(convert('Sebuah <Term id="port">port</Term> dan <Term id="api" />, lihat [HTTP](/foundations/http/) atau [luar](https://a.id/).')).toBe(
    'Sebuah port dan istilah api, lihat [HTTP](https://contoh.id/foundations/http/) atau [luar](https://a.id/).\n',
  );
});

test('kode tidak disentuh, judul berkas menjadi teks', () => {
  expect(
    convert('Pakai `<Term>` dan `{a}`.', '', '```jsx title="App.jsx" {2}', "import { useState } from 'react';", '', '', '<Penghitung />', '```'),
  ).toBe("Pakai `<Term>` dan `{a}`.\n\n`App.jsx`:\n\n```jsx\nimport { useState } from 'react';\n\n\n<Penghitung />\n```\n");
});

test('callout menjadi kutipan berjudul', () => {
  expect(convert(':::tip', 'Isi.', ':::')).toBe('> **Judul tip**\n>\n> Isi.\n');
  expect(convert(':::note[Khusus]', 'Isi.', ':::', 'Sesudah.')).toBe('> **Khusus**\n>\n> Isi.\n\nSesudah.\n');
  expect(convert('<VersionNote version="3.13">', '', 'Isi.', '', '</VersionNote>')).toBe('> **Baru di versi 3.13**\n>\n> Isi.\n');
  expect(convert('<BestPractice>Isi.</BestPractice>', '', 'Sesudah.')).toBe('> **Praktik terbaik**\n>\n> Isi.\n\nSesudah.\n');
});

test('tab menjadi bagian berlabel dan indentasinya dibuang', () => {
  expect(
    convert('<Tabs>', '  <TabItem label="Python">', '    ```python', '    if a:', '        b()', '    ```', '  </TabItem>', '</Tabs>'),
  ).toBe('**Python**\n\n```python\nif a:\n    b()\n```\n');
});

test('kode di dalam butir daftar mempertahankan indentasinya', () => {
  expect(convert('- Jalankan:', '  ```sh', '  ls', '  ```')).toBe('- Jalankan:\n  ```sh\n  ls\n  ```\n');
});

test('diagram menjadi blok mermaid', () => {
  expect(convert('<Diagram', '  title="Alur"', '  code={`flowchart LR', '  A --> B`}', '/>')).toBe(
    '**Alur**\n\n```mermaid\nflowchart LR\n  A --> B\n```\n',
  );
});

test('komponen atau ekspresi yang tidak dikenal ditolak', () => {
  expect(() => convert('<Rahasia />')).toThrow(/<Rahasia/);
  expect(() => convert('Nilai {1 + 1}.')).toThrow(/Tidak bisa diubah/);
});
