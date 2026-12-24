import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parse } from 'yaml';

const domains = parse(readFileSync('src/data/domains.yaml', 'utf8')) as { id: string }[];

test('beranda tampil dalam bahasa Indonesia', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Devmecum');
});

test('halaman tak dikenal memberi 404', async ({ page }) => {
  const res = await page.goto('/tidak-ada/');
  expect(res?.status()).toBe(404);
});

test('tombol di pembuka beranda membuka halaman yang ada', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page
    .locator('.dm-hero-actions a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect((await request.get(href)).status(), href).toBe(200);
});

test('Ringkasan Python memuat kartu data, lencana, dan stempel verifikasi', async ({ page }) => {
  const res = await page.goto('/languages/python/');
  expect(res?.status()).toBe(200);
  const card = page.getByRole('region', { name: 'Kartu data' });
  await expect(card.getByText('Bahasa pemrograman')).toBeVisible();
  await expect(card.locator('.dm-badge-stage')).toHaveText('Ringkasan');
  await expect(page.locator('.dm-page-meta')).toContainText('Membahas versi 3.15 · Diverifikasi');
  await expect(page.getByText('Perlu ditinjau')).toHaveCount(0);
});

test('sidebar Python tidak memuat teknologi lain', async ({ page }) => {
  await page.goto('/languages/python/');
  const hrefs = await page
    .locator('nav[aria-label="Utama"]')
    .first()
    .locator('a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
  expect(hrefs).toEqual(['/', '/roadmaps/', '/catalog/', '/glossary/', '/languages/', '/languages/python/']);
  expect(await page.content()).not.toContain('/foundations/uji-komponen/');
});

test('peta beranda menautkan semua domain dan menghitung isinya', async ({ page }) => {
  await page.goto('/');
  const map = page.getByRole('navigation', { name: 'Peta domain' });
  const hrefs = await map.locator('a').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
  expect([...hrefs].sort()).toEqual(domains.map((domain) => `/${domain.id}/`).sort());

  const total = await map.locator('li', { hasText: 'Fondasi' }).locator('small').textContent();
  await map.getByRole('link', { name: 'Fondasi' }).click();
  await expect(page.locator('article.dm-catalog-card')).toHaveCount(Number.parseInt(total ?? '', 10));
});

for (const [width, huruf] of [[390, 'normal'], [390, 'sangat-besar'], [1100, 'normal'], [1440, 'sangat-besar']] as const) {
  test(`peta beranda muat dan labelnya tidak bertumpuk: ${width}px, huruf ${huruf}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript((value) => localStorage.setItem('devmecum:tampilan', JSON.stringify({ huruf: value })), huruf);
    for (const url of ['/', '/en/']) {
      await page.goto(url);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), url).toBeLessThanOrEqual(0);
      const overlaps = await page.locator('.dm-map-line a').evaluateAll((links) => {
        // Kotak teks yang sebenarnya, bukan kotak elemen, supaya limpahan ikut terukur.
        const boxes = links.map((link) => {
          const range = document.createRange();
          range.selectNodeContents(link);
          return { text: link.textContent, box: range.getBoundingClientRect() };
        });
        return boxes.flatMap((a, i) =>
          boxes
            .slice(i + 1)
            .filter(
              ({ box }) =>
                a.box.left < box.right && box.left < a.box.right && a.box.top < box.bottom && box.top < a.box.bottom,
            )
            .map((b) => `${a.text} × ${b.text}`),
        );
      });
      expect(overlaps, url).toEqual([]);
    }
  });
}
