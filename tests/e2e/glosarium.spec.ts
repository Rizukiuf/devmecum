import { expect, test } from '@playwright/test';

test('istilah di dalam teks membuka penjelasannya di glosarium', async ({ page }) => {
  await page.goto('/foundations/uji-komponen/');
  await page.locator('a.dm-term').click();
  await expect(page).toHaveURL(/\/glossary\/#uji-istilah$/);
  const entry = page.locator('[data-slug="uji-istilah"]');
  await expect(entry.getByRole('heading', { name: 'Uji Istilah' })).toBeInViewport();
  await expect(entry).toContainText('Istilah untuk menguji tampilan glosarium.');
});

test('teknologi terkait ditautkan hanya bila sudah punya halaman', async ({ page }) => {
  await page.goto('/glossary/');
  const related = page.locator('[data-slug="uji-istilah"] .dm-glossary-related');
  await expect(related).toContainText('Uji Komponen, Uji Terdaftar');
  await expect(related.getByRole('link')).toHaveText(['Uji Komponen']);
});

test('daftar huruf menuju kelompoknya, dan semua ID unik', async ({ page }) => {
  await page.goto('/glossary/');
  await page.getByRole('navigation', { name: 'Daftar huruf' }).getByRole('link', { name: 'U', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'U', exact: true })).toBeInViewport();
  const ids = await page.locator('[id]').evaluateAll((elements) => elements.map((element) => element.id));
  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
});

for (const width of [360, 1440]) {
  test(`glosarium tidak melebihi lebar layar: ${width}px, huruf sangat besar`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem('devmecum:tampilan', JSON.stringify({ huruf: 'sangat-besar' })));
    await page.goto('/glossary/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
