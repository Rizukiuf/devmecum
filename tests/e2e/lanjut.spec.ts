import { expect, test } from '@playwright/test';

const TECH = '/foundations/uji-komponen/';

test('Ringkasan menampilkan topik yang mensyaratkannya', async ({ page }) => {
  await page.goto(TECH);
  const next = page.getByRole('navigation', { name: 'Lanjut ke' });
  await expect(next.getByRole('listitem')).toHaveCount(1);
  await expect(next.getByRole('link', { name: 'Uji Terdaftar' })).toHaveAttribute('href', 'https://example.com/docs');
  await expect(next).toContainText('Dokumentasi resmi');
  await expect(next.locator('details')).toHaveCount(0);
});

test('halaman bab dan halaman tanpa teknologi tidak menampilkannya', async ({ page }) => {
  for (const url of [`${TECH}02-prasyarat/halaman-usang/`, '/glossary/', '/']) {
    await page.goto(url);
    await expect(page.locator('.dm-next'), url).toHaveCount(0);
  }
});

test('topik lanjutan yang banyak dilipat, yang punya halaman lebih dulu', async ({ page }) => {
  await page.goto('/languages/python/');
  const next = page.getByRole('navigation', { name: 'Lanjut ke' });
  await expect(next.locator(':scope > ul > li')).toHaveCount(6);
  await expect(next.getByRole('link').first()).toHaveAttribute('href', /^\/.+\/$/);

  const rest = next.locator('details li');
  await expect(rest.first()).toBeHidden();
  await next.locator('summary').click();
  await expect(rest.first()).toBeVisible();
  await expect(next.locator('summary')).toHaveText(`${await rest.count()} topik lainnya`);
});

test('di bahasa kedua judul dan tautannya ikut diterjemahkan', async ({ page }) => {
  await page.goto('/en/languages/python/');
  const next = page.getByRole('navigation', { name: 'Where to go next' });
  await expect(next.getByRole('link').first()).toHaveAttribute('href', /^\/en\//);
});
