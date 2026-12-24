import { expect, test } from '@playwright/test';

const TECH = '/foundations/uji-komponen/';
const ORIGIN = 'https://devmecum.stellify.workers.dev';

test('versi Markdown memuat isi halaman tanpa sintaks komponen', async ({ page, request }) => {
  await page.goto(TECH);
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute('href', `${ORIGIN}/foundations/uji-komponen.md`);

  const response = await request.get('/foundations/uji-komponen.md');
  expect(response.status()).toBe(200);
  const text = await response.text();
  expect(text).toMatch(/^# Uji Komponen\n\n> Halaman uji .+\n\nMembahas versi 1\.0 · Diverifikasi 1 November 2026 · https:/);
  expect(text).toContain('- **Jenis:** Konsep');
  expect(text).toContain(`- **Alternatif:** [Python](${ORIGIN}/languages/python/)`);
  for (const label of ['Catatan', 'Tips', 'Peringatan', 'Praktik terbaik', 'Baru di versi 1.0']) expect(text).toContain(`> **${label}**`);
  expect(text).toContain(`[tautan ke beranda](${ORIGIN}/)`);
  expect(text).not.toMatch(/^import .*astro|<\/?(Term|TechCard|Tabs|TabItem|Fragment)/m);
});

test('halaman bab punya versi Markdown, draf tidak', async ({ request }) => {
  const base = '/foundations/uji-komponen/03-konsep-inti-dan-teori';
  expect(await (await request.get(`${base}/halaman-diagram.md`)).text()).toContain('```mermaid\nflowchart LR');
  expect((await request.get(`${base}/halaman-draf.md`)).status()).toBe(404);
});

test('llms.txt mengikuti formatnya dan semua tautannya terbuka', async ({ request }) => {
  const text = await (await request.get('/llms.txt')).text();
  expect(text).toMatch(/^# Devmecum\n\n> Buku panduan .+\n\n[^#]+\n\n## Fondasi\n\n- \[/);
  expect(text).toContain(`- [Python](${ORIGIN}/languages/python.md): `);
  expect(text).toContain(`- [Uji Komponen: Halaman diagram](${ORIGIN}/foundations/uji-komponen/03-konsep-inti-dan-teori/halaman-diagram.md): `);
  expect(text).toContain('\n## Optional\n');
  expect(text).not.toContain('halaman-draf');

  const paths = [...text.matchAll(/\]\((https:[^)]+)\)/g)].map((match) => new URL(match[1]!).pathname);
  expect(paths.length).toBeGreaterThan(40);
  const failed = await Promise.all(paths.map(async (path) => ((await request.get(path)).status() === 200 ? undefined : path)));
  expect(failed.filter(Boolean)).toEqual([]);
});

test('bahasa kedua punya llms.txt dan versi Markdown sendiri', async ({ request }) => {
  const list = await (await request.get('/en/llms.txt')).text();
  expect(list).toContain(`[Component Test](${ORIGIN}/en/foundations/uji-komponen.md)`);
  const page = await (await request.get('/en/foundations/uji-komponen.md')).text();
  expect(page).toMatch(/^# Component Test\n[\s\S]+Covers version 1\.0 · Verified November 1, 2026/);
  expect(page).toContain('### Strengths');
  // Halaman tanpa terjemahan memakai isi bahasa bawaan.
  expect((await request.get('/en/languages/python.md')).status()).toBe(200);
});

test('tombol salin menaruh Markdown di papan klip', async ({ page, context, request }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(TECH);
  await page.getByRole('button', { name: 'Salin sebagai Markdown' }).click();
  await expect(page.locator('dm-copy-markdown').getByRole('status')).toHaveText('Tersalin');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replaceAll('\r\n', '\n')).toBe(await (await request.get('/foundations/uji-komponen.md')).text());
});

test('gagal mengambil Markdown diberitahukan', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('**/uji-komponen.md', (route) => route.fulfill({ status: 500 }));
  await page.goto(TECH);
  await page.getByRole('button', { name: 'Salin sebagai Markdown' }).click();
  await expect(page.locator('dm-copy-markdown').getByRole('status')).toHaveText('Gagal menyalin');
});

test('halaman tanpa teknologi tidak punya tombol salin', async ({ page }) => {
  for (const url of ['/', '/glossary/', '/catalog/']) {
    await page.goto(url);
    await expect(page.locator('dm-copy-markdown'), url).toHaveCount(0);
  }
});
