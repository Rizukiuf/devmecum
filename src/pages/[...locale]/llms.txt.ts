// Daftar halaman untuk alat AI, menurut format https://llmstxt.org.
import type { APIRoute, GetStaticPaths } from 'astro';
import site from '../../../site.config.mjs';
import { getAllDomains, getCatalog, getRoadmaps, getTechPages } from '../../lib/data.ts';
import { useI18n } from '../../lib/i18n.ts';
import { localeParams } from '../../lib/locales.ts';

export const getStaticPaths = (() =>
  localeParams().map(({ param }) => ({ params: { locale: param } }))) satisfies GetStaticPaths;

const link = (name: string, href: string, note?: string) => `- [${name}](${site.url}${href})${note ? `: ${note}` : ''}`;
const section = (title: string, links: string[]) => (links.length === 0 ? [] : [`## ${title}`, links.join('\n')]);

export const GET: APIRoute = async (context) => {
  const { locale, t, path } = useI18n(context);
  const catalog = await getCatalog(locale);

  const domains = await Promise.all(
    (await getAllDomains(locale)).map(async (domain) => {
      const links = await Promise.all(
        catalog
          .filter((tech) => tech.domain === domain.id)
          .map(async (tech) =>
            (await getTechPages(tech.slug, locale)).map((page) =>
              link(page.chapter === 1 ? tech.name : `${tech.name}: ${page.title}`, `${page.href.slice(0, -1)}.md`, page.description),
            ),
          ),
      );
      return section(domain.name, links.flat());
    }),
  );
  const roadmaps = (await getRoadmaps(locale)).map(({ name, href, description }) => link(name, href, description));

  const text = [
    `# ${site.title}`,
    `> ${t('dm.site.tagline')}`,
    t('dm.llms.about'),
    ...domains.flat(),
    ...section(t('dm.roadmap.title'), roadmaps),
    // "Optional" adalah judul khusus di format llms.txt, jadi tidak diterjemahkan.
    ...section('Optional', [
      link(t('dm.nav.catalog'), path('/catalog/'), t('dm.catalog.description')),
      link(t('dm.nav.glossary'), path('/glossary/'), t('dm.glossary.description')),
    ]),
  ].join('\n\n');
  return new Response(`${text}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
