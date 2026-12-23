// Gambar pratinjau media sosial (1200×630), satu per teknologi — bukan per
// halaman — supaya jumlah file tetap kecil (rancangan §7, anggaran file §8.2).
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import site from '../../../../site.config.mjs';
import { getAllTech, getDomain, getStage } from '../../../lib/data.ts';
import { useI18n } from '../../../lib/i18n.ts';
import { localeParams } from '../../../lib/locales.ts';
import type { Tech } from '../../../lib/schemas.ts';

/** Warna lima jalur, sama dengan --dm-line-* di tema terang dan gelap. */
const LINES = ['#c8401f', '#04708f', '#7a3fb0', '#1b7a43', '#8f5600'];

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Hanya teknologi berhalaman (tahap ≥ 1) yang punya gambar; tahap 0 tidak punya
 * halaman untuk dibagikan. Tahap dihitung sekali di sini, lalu `GET` memakai props.
 */
export const getStaticPaths = (async () => {
  const techs = await getAllTech();
  const stages = await Promise.all(techs.map((tech) => getStage(tech.slug)));
  const withPage = techs.filter((_, index) => stages[index]! >= 1);
  return localeParams().flatMap(({ param }) =>
    withPage.map((tech) => ({ params: { locale: param, tech: tech.slug }, props: { tech } })),
  );
}) satisfies GetStaticPaths;

export const GET: APIRoute = async (context) => {
  const { tech } = context.props as { tech: Tech };
  const { locale, t } = useI18n(context);
  const domain = await getDomain(tech.domain, locale);

  // Ukuran huruf mengecil untuk nama panjang supaya tidak terpotong.
  const nameSize = tech.name.length > 18 ? 84 : 120;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#17212b"/>
  ${LINES.map((color, i) => `<rect x="${i * 240}" y="610" width="240" height="20" fill="${color}"/>`).join('')}
  <text x="80" y="140" font-family="sans-serif" font-size="40" fill="#8ddcee">${escapeXml(domain?.name ?? '')}</text>
  <text x="80" y="340" font-family="sans-serif" font-size="${nameSize}" font-weight="700" fill="#ffffff">${escapeXml(tech.name)}</text>
  <text x="80" y="500" font-family="sans-serif" font-size="44" fill="#eff3f1">${escapeXml(site.title)}</text>
  <text x="80" y="552" font-family="sans-serif" font-size="30" fill="#c5ced2">${escapeXml(t('dm.site.tagline'))}</text>
</svg>`;

  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
