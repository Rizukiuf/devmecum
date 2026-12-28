// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import site from './site.config.mjs';
import { fixturesEnabled } from './src/lib/fixtures.ts';
import { activeLocales, localizePath, starlightLocales } from './src/lib/locales.ts';

// Build dengan konten uji memakai cache sendiri. Astro menyimpan hasil olahan
// frontmatter di cache; tanpa pemisahan ini, build produksi sesudah build uji
// akan memakai ulang entri yang menganggap konten uji boleh terbit.
const withFixtures = fixturesEnabled();

export default defineConfig({
  site: site.url,
  cacheDir: withFixtures ? './node_modules/.astro-uji' : './node_modules/.astro',
  // Komponen Tabs Starlight memakai `satteri`, yang memuat berkas biner (.node).
  // Bila ikut dibundel, berkas biner itu tidak ditemukan saat halaman dirender.
  // Halaman statis dirender di environment Vite bernama `prerender`.
  vite: { environments: { prerender: { resolve: { external: ['satteri'] } } } },
  integrations: [
    starlight({
      title: site.title,
      logo: { src: './src/assets/logo.svg', alt: '' },
      description: site.tagline,
      locales: starlightLocales(),
      customCss: [
        './src/styles/font.css',
        './src/styles/base.css',
        './src/styles/peta.css',
        './src/styles/katalog.css',
        './src/styles/roadmap.css',
        './src/styles/glosarium.css',
        './src/styles/lanjut.css',
        './src/styles/settings.css',
        './src/styles/themes/light.css',
        './src/styles/themes/dark.css',
        './src/styles/themes/sepia.css',
        './src/styles/themes/contrast.css',
      ],
      components: {
        ThemeProvider: './src/overrides/ThemeProvider.astro',
        ThemeSelect: './src/overrides/ThemeSelect.astro',
        Hero: './src/overrides/Hero.astro',
        PageTitle: './src/overrides/PageTitle.astro',
        MarkdownContent: './src/overrides/MarkdownContent.astro',
        EditLink: './src/overrides/EditLink.astro',
      },
      routeMiddleware: './src/routeData.ts',
      // Gagalkan build bila ada tautan internal yang menunjuk halaman yang tidak ada.
      // Validator hanya mengenal halaman konten Starlight; halaman kustom di
      // `src/pages` (katalog, glosarium, roadmap) ia tolak sebagai "invalid link to custom page".
      // Daftarkan di `exclude` hanya rute kustom yang ditautkan dari konten.
      // Pola dicocokkan persis dengan tautan seperti ditulis di konten: tulis `/catalog/`
      // lengkap dengan garis miring penutup, tanpa `#anchor`.
      plugins: [
        starlightLinksValidator({
          exclude: activeLocales().flatMap((locale) =>
            ['/catalog/', '/glossary/', '/roadmaps/'].map((path) => localizePath(path, locale)),
          ),
          // Halaman yang belum diterjemahkan memang memakai isi bahasa bawaan.
          errorOnFallbackPages: false,
        }),
      ],
      // Tautan ke GitHub hanya aktif bila repositorinya publik.
      editLink: site.repo.public
        ? { baseUrl: `https://github.com/${site.repo.owner}/${site.repo.name}/edit/${site.repo.branch}/` }
        : undefined,
    }),
  ],
});
