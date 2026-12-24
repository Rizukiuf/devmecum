// Memastikan build produksi tidak memuat konten uji (teknologi, roadmap, dan istilah `uji-*`).
// Dijalankan di alur deploy sebelum mengunggah dist/.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { htmlHasFixtureSlug, sitemapFixtureUrls } from '../src/lib/fixture-guard.ts';
import { DEFAULT_LOCALE, LOCALES } from '../src/lib/locales.ts';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const failures = [];

if (!existsSync(dist)) {
  console.error('GAGAL: folder dist/ tidak ada. Jalankan pnpm build lebih dulu.');
  process.exit(1);
}

if (existsSync(`${dist}foundations/uji-komponen/`)) {
  failures.push('dist/ memuat konten uji (foundations/uji-komponen).');
}

// Versi Markdown dan daftarnya untuk alat AI.
if (existsSync(`${dist}foundations/uji-komponen.md`)) {
  failures.push('dist/ memuat konten uji (foundations/uji-komponen.md).');
}
if (!existsSync(`${dist}llms.txt`)) failures.push('dist/llms.txt tidak ada.');
else if (readFileSync(`${dist}llms.txt`, 'utf8').includes('/uji-')) failures.push('dist/llms.txt memuat konten uji.');

// Bahasa yang belum tayang tidak boleh ikut terbit.
for (const [code, { published }] of Object.entries(LOCALES)) {
  if (code !== DEFAULT_LOCALE && !published && existsSync(`${dist}${code}/`)) {
    failures.push(`dist/${code}/ memuat bahasa yang belum tayang (published: false di site.config.mjs).`);
  }
}

const ogDir = `${dist}og/`;
if (existsSync(ogDir)) {
  for (const name of readdirSync(ogDir)) {
    if (/^uji-.*\.png$/.test(name)) failures.push(`dist/og/${name} adalah gambar OG milik konten uji.`);
  }
}

// Halaman daftar dan peta situs tidak boleh menyebut teknologi uji.
const scanned = ['catalog/index.html', 'foundations/index.html', 'roadmaps/index.html', 'glossary/index.html'];
for (const name of readdirSync(dist)) {
  if (/^sitemap.*\.xml$/.test(name)) scanned.push(name);
}
if (!scanned.some((name) => name.startsWith('sitemap'))) {
  failures.push('dist/ tidak memuat sitemap*.xml.');
}
for (const rel of scanned) {
  const file = `${dist}${rel}`;
  if (!existsSync(file)) {
    failures.push(`dist/${rel} tidak ada; build produksi belum dijalankan?`);
    continue;
  }
  const text = readFileSync(file, 'utf8');
  // Pencocokan sempit (lihat src/lib/fixture-guard.ts): slug halaman nyata
  // berawalan "uji-" tidak boleh menggagalkan build.
  if (rel.endsWith('.xml')) {
    for (const url of sitemapFixtureUrls(text)) failures.push(`dist/${rel} memuat URL konten uji ${url}.`);
  } else if (htmlHasFixtureSlug(text)) {
    failures.push(`dist/${rel} memuat konten uji (data-slug="uji-").`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`GAGAL: ${failure}`);
  console.error('Build produksi harus dijalankan tanpa DEVMECUM_FIXTURES.');
  process.exit(1);
}

console.log('dist/ bersih dari konten uji.');
