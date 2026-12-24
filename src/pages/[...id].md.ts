// Versi Markdown setiap halaman materi, di alamat halaman itu ditambah `.md`.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import site from '../../site.config.mjs';
import { getAllTech, getGlossary, getStage, getTech, getTechPages, getTechRef } from '../lib/data.ts';
import { useI18n } from '../lib/i18n.ts';
import { activeLocales, localizePath } from '../lib/locales.ts';
import { mdxToMarkdown } from '../lib/markdown.ts';

export const getStaticPaths = (async () => {
  const pages = (await Promise.all((await getAllTech()).map((tech) => getTechPages(tech.slug)))).flat();
  return activeLocales().flatMap((locale) =>
    pages.map(({ id }) => ({ params: { id: localizePath(`/${id}`, locale).slice(1) }, props: { page: id } })),
  );
}) satisfies GetStaticPaths;

/** Isi `<TechCard />` sebagai daftar. Angka popularitas tidak ikut karena berubah tiap deploy. */
async function techCard(slug: string, { locale, t }: ReturnType<typeof useI18n>): Promise<string> {
  const tech = (await getTech(slug, locale))!;
  const refs = async (ids: string[]) => {
    const list = await Promise.all(ids.map((id) => getTechRef(id, locale)));
    return list.map(({ label, href }) => (href === undefined ? label : `[${label}](${site.url}${href})`)).join(', ');
  };
  const rows: [string, string | undefined][] = [
    [t('dm.tech.type'), t(`dm.type.${tech.type}`)],
    [t('dm.tech.creator'), tech.creator],
    [t('dm.tech.firstRelease'), tech.firstRelease === undefined ? undefined : String(tech.firstRelease)],
    [t('dm.tech.license'), tech.license],
    [t('dm.tech.website'), tech.website],
    [t('dm.tech.docs'), tech.docs],
    [t('dm.tech.latestVersion'), tech.latestVersion],
    [t('dm.tech.stage'), t(`dm.stage.${await getStage(slug)}`)],
    [t('dm.tech.adoption'), tech.adoption && t(`dm.adoption.${tech.adoption}`)],
    [t('dm.tech.trend'), tech.trend && t(`dm.trend.${tech.trend}`)],
    [t('dm.tech.requires'), await refs(tech.requires)],
    [t('dm.tech.alternatives'), await refs(tech.alternatives)],
    [t('dm.tech.surveys'), tech.surveys?.map(({ name, year, value, url }) => `[${name} ${year}](${url}): ${value}`).join('; ')],
    [t('dm.tech.useCases'), tech.useCases.join('; ')],
  ];
  return rows.flatMap(([label, value]) => (value ? [`- **${label}:** ${value}`] : [])).join('\n');
}

export const GET: APIRoute = async (context) => {
  const i18n = useI18n(context);
  const { locale, t, path, date } = i18n;
  const { page } = context.props as { page: string };
  // Halaman yang belum diterjemahkan memakai isi bahasa bawaan, sama seperti versi HTML-nya.
  const entry = (await getEntry('docs', localizePath(`/${page}`, locale).slice(1))) ?? (await getEntry('docs', page))!;
  const { title, description, tech, techVersion, lastVerified } = entry.data;

  const terms = new Map((await getGlossary(locale)).map(({ id, term }) => [id, term]));
  const body = mdxToMarkdown(entry.body ?? '', {
    origin: site.url,
    card: await techCard(tech!, i18n),
    term: (id) => terms.get(id) ?? id,
    labels: {
      pros: t('dm.content.pros'),
      cons: t('dm.content.cons'),
      bestPractice: t('dm.content.bestPractice'),
      versionNote: (version) => t('dm.content.versionNote', { version }),
      aside: (type) => context.locals.t(`aside.${type}`),
    },
  });
  const verified = lastVerified && date(lastVerified);
  const stamp =
    verified &&
    (techVersion === undefined ? t('dm.stamp.verifiedOnly', { date: verified }) : t('dm.stamp.verified', { version: techVersion, date: verified }));
  const head = [`# ${title}`, description && `> ${description}`, [stamp, `${site.url}${path(`/${page}/`)}`].filter(Boolean).join(' · ')];
  return new Response(`${head.filter(Boolean).join('\n\n')}\n\n${body}`, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
