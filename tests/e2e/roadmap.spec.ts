import { expect, test } from '@playwright/test';

test('daftar roadmap menautkan jalurnya dan menampilkan tahapnya', async ({ page }) => {
  await page.goto('/roadmaps/');
  const row = page.locator('[data-slug="uji-lanjutan"]');
  await expect(row).toContainText('1 tahap · 1 topik · Lanjutan dari Uji Rute');
  await expect(row.locator('.dm-lines-track li')).toHaveText(['Tahap lanjutan']);
  await row.getByRole('link', { name: 'Uji Lanjutan' }).click();
  await expect(page).toHaveURL(/\/roadmaps\/uji-lanjutan\/$/);
  await expect(page.locator('main').getByRole('link', { name: 'Uji Rute' })).toHaveAttribute('href', '/roadmaps/uji-rute/');
});

test('satu roadmap: tahap berurutan, tanda opsional, pilihan, dan lanjutan', async ({ page }) => {
  await page.goto('/roadmaps/uji-rute/');
  const stages = page.locator('.dm-route-stage');
  await expect(stages.locator('h2')).toHaveText([/Tahap pertama/, /Tahap kedua/]);
  await expect(stages.first().locator('.dm-route-optional')).toHaveCount(1);
  await expect(stages.nth(1).locator('.dm-route-choice')).toContainText('Pilih salah satu');
  await expect(stages.nth(1).locator('.dm-route-choice a')).toHaveText(['Python', 'Uji Komponen']);
  const next = page.getByRole('navigation', { name: 'Lanjut ke' });
  await expect(next.getByRole('link')).toHaveAttribute('href', '/roadmaps/uji-lanjutan/');
  const crumbs = page.getByRole('navigation', { name: 'Remah roti' });
  await expect(crumbs.getByRole('link', { name: 'Roadmap' })).toHaveAttribute('href', '/roadmaps/');
});

test('topik tanpa Ringkasan menautkan dokumentasi resminya', async ({ page }) => {
  await page.goto('/roadmaps/uji-rute/');
  const stops = page.locator('.dm-route-stop');
  await expect(stops.filter({ hasText: 'Uji Terdaftar' }).getByRole('link')).toHaveAttribute('href', 'https://example.com/docs');
  await expect(stops.filter({ hasText: 'Uji Terdaftar' })).toContainText('Opsional · Dokumentasi resmi');
  await expect(stops.first().getByRole('link')).toHaveAttribute('href', '/foundations/how-computers-work/');
  await expect(stops.first()).not.toContainText('Dokumentasi resmi');
});

for (const [width, huruf] of [[360, 'sangat-besar'], [1100, 'normal'], [1440, 'sangat-besar']] as const) {
  test(`roadmap tidak melebihi lebar layar: ${width}px, huruf ${huruf}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript((value) => localStorage.setItem('devmecum:tampilan', JSON.stringify({ huruf: value })), huruf);
    for (const url of ['/roadmaps/', '/roadmaps/uji-rute/']) {
      await page.goto(url);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), url).toBeLessThanOrEqual(0);
    }
  });
}
