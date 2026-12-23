import { expect, test, type Page } from '@playwright/test';

const CARD = 'article.dm-catalog-card';
const URL = '/catalog/';

const filter = (page: Page) => page.locator('dm-catalog-filter');
const card = (page: Page, slug: string) => page.locator(`${CARD}[data-slug="${slug}"]`);
const counter = (page: Page) => filter(page).locator('[aria-live="polite"]');

/**
 * Atribut tiap kartu yang terlihat. Tes membandingkan atribut ini dengan filter,
 * bukan menghitung kartu, supaya tidak bergantung pada jumlah teknologi nyata.
 */
const visibleCards = (page: Page) =>
  page.locator(`${CARD}:visible`).evaluateAll((cards) =>
    cards.map((el) => ({
      slug: el.getAttribute('data-slug') ?? '',
      name: el.querySelector('h3')?.textContent?.trim() ?? '',
      tags: JSON.parse(el.getAttribute('data-tags') ?? '[]') as string[],
      domain: el.getAttribute('data-domain'),
      tingkat: el.getAttribute('data-tingkat'),
      adopsi: el.getAttribute('data-adopsi'),
    })),
  );

/** Setiap kartu yang terlihat memuat `term` di nama, slug, atau tagnya. */
async function expectVisibleMatchSearch(page: Page, term: string) {
  const cards = await visibleCards(page);
  expect(cards.length).toBeGreaterThan(0);
  for (const item of cards) {
    const haystack = [item.name, item.slug, ...item.tags].map((text) => text.toLowerCase());
    expect(haystack.some((text) => text.includes(term)), item.slug).toBe(true);
  }
}

/** String yang tidak cocok dengan teknologi apa pun, nyata maupun uji. */
const NO_MATCH = 'zzq-tidak-ada-teknologi-ini';

/** Mencatat galat halaman dan galat konsol supaya tes bisa memastikan tidak ada. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test.describe('tanpa JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('tanpa JavaScript semua kartu tampil', async ({ page }) => {
    const res = await page.goto(`${URL}?domain=foundations`);
    expect(res?.status()).toBe(200);
    const total = await page.locator(CARD).count();
    expect(total).toBeGreaterThan(0);
    await expect(page.locator(`${CARD}:visible`)).toHaveCount(total);
    await expect(filter(page).locator('form')).toBeHidden();
  });
});

test('filter kematangan', async ({ page }) => {
  await page.goto(URL);
  await filter(page).getByLabel('Kematangan').selectOption({ label: 'Terdaftar' });

  await expect(card(page, 'uji-terdaftar')).toBeVisible();
  await expect(card(page, 'python')).toBeHidden();
  await expect(card(page, 'uji-komponen')).toBeHidden();
  // Hanya kartu tingkat 0 yang tersisa, termasuk entri nyata yang baru terdaftar.
  const stages = (await visibleCards(page)).map((item) => item.tingkat);
  expect(stages.length).toBeGreaterThan(0);
  expect(new Set(stages)).toEqual(new Set(['0']));
  await expect(page).toHaveURL(/\/catalog\/\?tingkat=0$/);
});

test('filter domain menyaring kartu dan URL', async ({ page }) => {
  await page.goto(URL);
  const total = await page.locator(CARD).count();
  await expect(counter(page)).toHaveText(`Menampilkan ${total} dari ${total} teknologi`);

  await filter(page).getByLabel('Domain').selectOption({ label: 'Fondasi' });

  await expect(card(page, 'uji-komponen')).toBeVisible();
  await expect(card(page, 'python')).toBeHidden();
  await expect(page).toHaveURL(/\/catalog\/\?domain=foundations$/);
  expect(new Set((await visibleCards(page)).map((item) => item.domain))).toEqual(new Set(['foundations']));
  const shown = await page.locator(`${CARD}[data-domain="foundations"]`).count();
  await expect(counter(page)).toHaveText(`Menampilkan ${shown} dari ${total} teknologi`);
});

test('filter dari URL diterapkan saat dimuat', async ({ page }) => {
  await page.goto(`${URL}?adopsi=khusus`);
  await expect(filter(page).getByLabel('Adopsi')).toHaveValue('khusus');
  await expect(card(page, 'uji-komponen')).toBeVisible();
  await expect(card(page, 'python')).toBeHidden();
  // Teknologi dengan adopsi lain tidak lolos filter adopsi.
  await expect(card(page, 'uji-terdaftar')).toBeHidden();
  // Kartu tanpa data adopsi (atribut tidak ada) juga tidak lolos.
  expect(new Set((await visibleCards(page)).map((item) => item.adopsi))).toEqual(new Set(['khusus']));
});

test('nilai tak dikenal diabaikan', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`${URL}?domain=tidak-ada`);
  await expect(filter(page).locator('form')).toBeVisible();

  const total = await page.locator(CARD).count();
  await expect(page.locator(`${CARD}:visible`)).toHaveCount(total);
  await expect(filter(page).getByLabel('Domain')).toHaveValue('');
  expect(errors).toEqual([]);
});

test('cari nama', async ({ page }) => {
  await page.goto(URL);
  const total = await page.locator(CARD).count();
  await filter(page).getByLabel('Cari nama').fill('pyt');

  await expect(card(page, 'python')).toBeVisible();
  await expect(card(page, 'uji-komponen')).toBeHidden();
  await expect(card(page, 'uji-terdaftar')).toBeHidden();
  await expect(page).toHaveURL(/\/catalog\/\?q=pyt$/);
  await expectVisibleMatchSearch(page, 'pyt');

  await filter(page).getByRole('button', { name: 'Atur ulang' }).click();
  await expect(page.locator(`${CARD}:visible`)).toHaveCount(total);
  await expect(filter(page).getByLabel('Cari nama')).toHaveValue('');
  await expect(page).toHaveURL(/\/catalog\/$/);
});

test('tanpa hasil', async ({ page }) => {
  await page.goto(URL);
  const empty = page.getByText('Tidak ada teknologi yang cocok dengan filter ini.');
  await expect(empty).toBeHidden();

  await filter(page).getByLabel('Domain').selectOption({ label: 'Fondasi' });
  await filter(page).getByLabel('Cari nama').fill(NO_MATCH);

  await expect(page.locator(`${CARD}:visible`)).toHaveCount(0);
  await expect(empty).toBeVisible();
  await expect(counter(page)).toHaveText(/^Menampilkan 0 dari \d+ teknologi$/);
});

test('kontrol berlabel dan opsi pertama "Semua"', async ({ page }) => {
  await page.goto(URL);
  for (const label of ['Domain', 'Jenis', 'Kematangan', 'Adopsi', 'Tren']) {
    const select = filter(page).getByRole('combobox', { name: label, exact: true });
    await expect(select, label).toHaveValue('');
    await expect(select.locator('option').first(), label).toHaveText('Semua');
  }
  await expect(filter(page).getByRole('searchbox', { name: 'Cari nama' })).toBeVisible();
  await expect(filter(page).getByLabel('Kematangan').locator('option')).toHaveText([
    'Semua',
    'Terdaftar',
    'Ringkasan',
    'Dasar',
    'Menengah',
    'Lanjut',
    'Profesional',
  ]);
});

test('pilihan Jenis hanya jenis yang ada di katalog', async ({ page }) => {
  await page.goto(URL);
  const present = await page
    .locator(CARD)
    .evaluateAll((cards) => [...new Set(cards.map((el) => el.getAttribute('data-jenis')))]);
  expect(present.length).toBeGreaterThan(0);
  const options = await filter(page)
    .getByLabel('Jenis')
    .locator('option')
    .evaluateAll((items) => items.map((el) => (el as HTMLOptionElement).value).filter((value) => value !== ''));
  expect(new Set(options)).toEqual(new Set(present));
});

test('formulir bisa dipakai dengan papan ketik', async ({ page }) => {
  await page.goto(URL);
  const total = await page.locator(CARD).count();
  const domain = filter(page).getByLabel('Domain');
  await domain.focus();
  for (const label of ['Jenis', 'Kematangan', 'Adopsi', 'Tren', 'Cari nama']) {
    await page.keyboard.press('Tab');
    await expect(filter(page).getByLabel(label, { exact: true }), label).toBeFocused();
  }
  await page.keyboard.type('pyt');
  await expect(card(page, 'uji-komponen')).toBeHidden();
  await expect(card(page, 'python')).toBeVisible();
  await expectVisibleMatchSearch(page, 'pyt');
  // Enter di kotak pencarian tidak memuat ulang halaman.
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/catalog\/\?q=pyt$/);

  await page.keyboard.press('Tab');
  const reset = filter(page).getByRole('button', { name: 'Atur ulang' });
  await expect(reset).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator(`${CARD}:visible`)).toHaveCount(total);
  await expect(page).toHaveURL(/\/catalog\/$/);
});

test('kartu menampilkan bintang GitHub ringkas bila datanya ada', async ({ page }) => {
  await page.goto(URL);
  const popularity = card(page, 'uji-komponen').locator('.dm-popularity');
  await expect(popularity).toContainText('12,3 rb bintang GitHub');
  await expect(popularity).toContainText('2,5 jt unduhan npm per minggu');
  await expect(popularity).toContainText('per 15 November 2026');
  // Teknologi tanpa data metrik tidak memuat baris popularitas.
  await expect(card(page, 'uji-terdaftar').locator('.dm-popularity')).toHaveCount(0);
});

test('judul bagian "Daftar teknologi" mendahului kartu agar urutan judul tidak melompat', async ({ page }) => {
  await page.goto(URL);
  const heading = page.getByRole('heading', { level: 2, name: 'Daftar teknologi' });
  await expect(heading).toHaveCount(1);
  // Judul h2 ada sebelum kisi kartu, dan kartu (h3) tidak langsung menyusul h1.
  const order = await page.evaluate(() => {
    const h2 = document.querySelector('h2');
    const grid = document.querySelector('.dm-catalog-grid');
    if (!h2 || !grid) return null;
    return {
      before: !!(h2.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING),
      text: h2.textContent?.trim(),
    };
  });
  expect(order).toEqual({ before: true, text: 'Daftar teknologi' });
});

test('formulir tampil sebelum skrip filter jalan: kisi kartu tidak bergeser (CLS)', async ({ page }) => {
  // Meniru skrip modul yang baru jalan sesudah cat pertama (HTML besar, CPU lambat):
  // pendaftaran elemen kustom ditunda. Yang menahan formulir tersembunyi sampai
  // saat itu akan mendorong kisi kartu ke bawah.
  await page.addInitScript(() => {
    const w = window as unknown as { __tops: number[]; __shift: number };
    w.__tops = [];
    w.__shift = 0;
    const define = customElements.define.bind(customElements);
    customElements.define = (name: string, ctor: CustomElementConstructor, options?: ElementDefinitionOptions) => {
      if (name === 'dm-catalog-filter') setTimeout(() => define(name, ctor, options), 600);
      else define(name, ctor, options);
    };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) w.__shift += (entry as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
    const sample = () => {
      const grid = document.querySelector<HTMLElement>('.dm-catalog-grid');
      if (grid) {
        const top = grid.getBoundingClientRect().top + window.scrollY;
        if (w.__tops.at(-1) !== top) w.__tops.push(top);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });

  await page.goto(URL);
  await page.waitForFunction(() => customElements.get('dm-catalog-filter') !== undefined);
  await expect(filter(page).locator('form')).toBeVisible();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  const { tops, shift } = await page.evaluate(() => {
    const w = window as unknown as { __tops: number[]; __shift: number };
    return { tops: w.__tops, shift: w.__shift };
  });
  expect(new Set(tops).size, `posisi atas kisi: ${tops.join(', ')}`).toBe(1);
  expect(shift).toBe(0);
});

for (const url of [URL, '/languages/']) {
  test(`lebar isi ${url} sudah tetap sebelum kisi kartu selesai diunduh`, async ({ page }) => {
    // Di koneksi lambat browser menggambar halaman dari HTML yang baru datang sebagian.
    // Aturan lebar yang menunggu kisi kartu akan melebarkan isi di tengah pemuatan.
    const width = () => page.locator('main .sl-container').first().evaluate((el) => el.getBoundingClientRect().width);
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto(url);
    const full = await width();

    await page.route(`**${url}`, async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      const cut = html.indexOf('<div class="dm-catalog-grid');
      expect(cut).toBeGreaterThan(0);
      await route.fulfill({ response, body: html.slice(0, cut) });
    });
    await page.goto(url);
    await expect(page.locator('.dm-catalog-grid')).toHaveCount(0);
    expect(await width()).toBe(full);
  });
}

test('lencana, tautan, dan popularitas kartu tidak diindeks Pagefind (derau berulang)', async ({ page }) => {
  await page.goto(URL);
  const total = await page.locator(CARD).count();
  await expect(page.locator(`${CARD} .dm-catalog-links[data-pagefind-ignore]`)).toHaveCount(total);
  await expect(page.locator(`${CARD} .dm-catalog-badges[data-pagefind-ignore]`)).toHaveCount(total);
  await expect(page.locator(`${CARD} .dm-popularity:not([data-pagefind-ignore])`)).toHaveCount(0);
  // Halaman katalog sendiri tetap diindeks.
  await expect(page.locator('[data-pagefind-body]')).toHaveCount(1);
});

test('tautan "Situs resmi" dan "Dokumentasi" tiap kartu membawa nama teknologi untuk pembaca layar', async ({ page }) => {
  await page.goto(URL);
  const item = card(page, 'uji-komponen');
  const name = (await item.locator('h3').textContent())?.trim() ?? '';
  expect(name).not.toBe('');

  await expect(item.getByRole('link', { name: `Situs resmi ${name}`, exact: true })).toHaveCount(1);
  await expect(item.getByRole('link', { name: `Dokumentasi ${name}`, exact: true })).toHaveCount(1);
  // Teks tambahan hanya untuk pembaca layar; tampilan visual tetap "Situs resmi".
  await expect(item.locator('.dm-catalog-links a').first()).toHaveText(`Situs resmi ${name}`);
  const visible = await item.locator('.dm-catalog-links a').first().evaluate((a) => {
    const hidden = a.querySelector('.dm-visually-hidden');
    return hidden?.getBoundingClientRect().width;
  });
  expect(visible).toBeLessThanOrEqual(1);
});

test('tampilan ringkas: ubin, alamat, dan seluruh ubin bisa diklik', async ({ page }) => {
  await page.goto(URL);
  const python = card(page, 'python');
  await filter(page).getByLabel('Tampilan ringkas').check();
  await expect(page).toHaveURL(/\/catalog\/\?tampilan=tabel$/);
  await expect(python.locator('.dm-tile')).toHaveText('Py');
  await expect(python.locator('.dm-catalog-links')).toBeHidden();

  // Filter tetap bekerja dan "Atur ulang" tidak mengubah tampilan yang dipilih.
  await filter(page).getByLabel('Cari nama').fill('pyt');
  await expect(card(page, 'uji-komponen')).toBeHidden();
  await filter(page).getByRole('button', { name: 'Atur ulang' }).click();
  await expect(page).toHaveURL(/\?tampilan=tabel$/);

  await page.reload();
  await expect(filter(page).getByLabel('Tampilan ringkas')).toBeChecked();
  await expect(python.locator('.dm-catalog-links')).toBeHidden();
  await python.click({ position: { x: 10, y: 10 } });
  await expect(page).toHaveURL(/\/languages\/python\/$/);
});
