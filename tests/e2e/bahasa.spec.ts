// Bahasa kedua ikut build uji walau belum tayang, supaya pondasi multibahasa selalu teruji.
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const read = (code: string) =>
  JSON.parse(readFileSync(`src/content/i18n/${code}.json`, 'utf8')) as Record<string, string>;
const id = read('id');
const en = read('en');
const TECH = '/en/foundations/uji-komponen/';

test('halaman terjemahan: bahasa, tanggal, angka, dan kartu data', async ({ page }) => {
  await page.goto(TECH);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Component Test');
  await expect(page.locator('.dm-page-meta')).toContainText('Covers version 1.0 · Verified November 1, 2026');
  const card = page.getByRole('region', { name: 'Fact sheet' });
  await expect(card).toContainText('12.3K');
  await expect(card).toContainText('testing how components look');
  await expect(page.getByRole('heading', { name: 'Strengths', exact: true })).toBeVisible();
  await expect(page.getByText('New in version 1.1')).toBeVisible();
});

test('navigasi tetap di dalam bahasa yang sama', async ({ page }) => {
  for (const url of ['/en/catalog/', '/en/glossary/', '/en/foundations/', '/en/roadmaps/', '/en/roadmaps/uji-lanjutan/', TECH]) {
    await page.goto(url);
    const hrefs = await page
      .locator('nav.sidebar a, .dm-breadcrumb a, .dm-domain-summary a, .dm-catalog-card h3 a, .dm-lines a, .dm-term, .dm-glossary-related a, .dm-route-next a, .dm-next a:not(.dm-route-external)')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.length, url).toBeGreaterThan(0);
    expect(hrefs.filter((href) => !href.startsWith('/en/')), url).toEqual([]);
  }
});

test('antarmuka bahasa kedua tidak memuat teks bahasa bawaan', async ({ page }) => {
  await page.goto('/en/catalog/');
  const pieces = page.locator('header, nav.sidebar, dm-catalog-filter form, .dm-catalog-badges, .dm-catalog-links');
  const lines = new Set((await pieces.allInnerTexts()).flatMap((text) => text.split('\n').map((line) => line.trim())));
  const english = new Set(Object.values(en));
  const leaked = Object.values(id).filter((text) => !english.has(text) && lines.has(text));
  expect(leaked).toEqual([]);
});

test('filter katalog menghitung dalam bahasa halaman', async ({ page }) => {
  await page.goto('/en/catalog/');
  const counter = page.locator('dm-catalog-filter [aria-live="polite"]');
  await expect(counter).toHaveText(/^Showing \d+ of \d+ technologies$/);
  await page.locator('dm-catalog-filter').getByLabel('Field').selectOption({ label: 'Fundamentals' });
  await expect(counter).toHaveText(/^Showing \d+ of \d+ technologies$/);
  await expect(page).toHaveURL(/\/en\/catalog\/\?domain=foundations$/);
});

test('halaman yang belum diterjemahkan memakai isi bahasa bawaan dan diberi keterangan', async ({ page }) => {
  const res = await page.goto('/en/foundations/uji-komponen/02-prasyarat/halaman-usang/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Halaman usang');
  await expect(page.locator('main')).toContainText(/not available in your language|isn.t available/i);
  await expect(page.locator('.dm-page-meta')).toContainText('Needs review');
});

test('pemilih bahasa membuka halaman yang sama dalam bahasa lain', async ({ page }) => {
  await page.goto('/foundations/uji-komponen/');
  await page.locator('header starlight-lang-select select').selectOption({ label: 'English' });
  await expect(page).toHaveURL(new RegExp(`${TECH}$`));
  await expect(page.locator('link[rel="alternate"][hreflang="id"]')).toHaveAttribute('href', /\/foundations\/uji-komponen\/$/);
});

test('gambar pratinjau tersedia per bahasa', async ({ page, request }) => {
  await page.goto(TECH);
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(og).toMatch(/\/en\/og\/uji-komponen\.png$/);
  expect((await request.get(new URL(og!).pathname)).status()).toBe(200);
});

test('halaman bahasa kedua lolos WCAG 2 A/AA', async ({ page }) => {
  test.setTimeout(60_000);
  for (const url of ['/en/', '/en/foundations/', '/en/glossary/', '/en/roadmaps/uji-rute/', TECH]) {
    await page.goto(url);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`), url).toEqual([]);
  }
});
