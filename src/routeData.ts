// Route middleware Starlight: dijalankan untuk setiap halaman sebelum dirender.
// Di sini sidebar diganti menjadi sidebar per teknologi (atau sidebar situs
// untuk halaman tanpa teknologi), navigasi sebelumnya/berikutnya dibatasi ke
// teknologi yang sama, dan nilai filter pencarian ditambahkan ke <head>.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { getAllDomains, getDomain, getTech, getTechPages, getTemplate } from './lib/data.ts';
import { useI18n } from './lib/i18n.ts';
import { buildTechSidebar, paginate, siteSidebar } from './lib/sidebar.ts';
import site from '../site.config.mjs';

export const onRequest = defineRouteMiddleware(async (context) => {
  const route = context.locals.starlightRoute;
  const { tech: techSlug, level } = route.entry.data;
  const currentHref = context.url.pathname.endsWith('/') ? context.url.pathname : `${context.url.pathname}/`;

  const { locale, t, path } = useI18n(context);
  const text = {
    home: t('dm.nav.home'),
    roadmaps: t('dm.nav.roadmaps'),
    catalog: t('dm.nav.catalog'),
    glossary: t('dm.nav.glossary'),
    domains: t('dm.nav.domains'),
    overview: t('dm.stage.1'),
    path,
  };

  const tech = techSlug === undefined ? undefined : await getTech(techSlug, locale);
  const template = tech === undefined ? undefined : await getTemplate(tech.template, locale);
  const domain = tech === undefined ? undefined : await getDomain(tech.domain, locale);

  if (tech === undefined || template === undefined || domain === undefined) {
    route.sidebar = siteSidebar(currentHref, await getAllDomains(locale), text);
    route.pagination = { prev: undefined, next: undefined };
    return;
  }

  const pages = await getTechPages(tech.slug, locale);
  route.sidebar = buildTechSidebar({ techName: tech.name, template, pages, currentHref, domain, text });
  route.pagination = paginate(pages, currentHref);

  // Filter Pagefind: bisa dipakai menyaring hasil pencarian per domain, level, dan jenis.
  const filters: Record<string, string | undefined> = {
    domain: domain.name,
    level: level === undefined ? undefined : t(`dm.level.${level}`),
    jenis: t(`dm.type.${tech.type}`),
  };
  // Satu gambar pratinjau per teknologi (src/pages/[...locale]/og/[tech].png.ts).
  const image = `${site.url}${path(`/og/${tech.slug}.png`)}`;
  route.head.push(
    { tag: 'meta', attrs: { property: 'og:image', content: image } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
  );

  // Versi Markdown halaman ini (src/pages/[...id].md.ts), supaya mudah ditemukan alat AI.
  route.head.push({
    tag: 'link',
    attrs: { rel: 'alternate', type: 'text/markdown', href: `${site.url}${currentHref.slice(0, -1)}.md` },
  });

  for (const [name, content] of Object.entries(filters)) {
    if (content === undefined) continue;
    route.head.push({ tag: 'meta', attrs: { 'data-pagefind-filter': `${name}[content]`, content } });
  }
});
