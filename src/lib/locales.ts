// Bahasa situs. Kunci bahasa = tag BCP 47 huruf kecil (`id`, `en`), sekaligus awalan
// alamat dan nama folder terjemahan. Daftarnya ada di site.config.mjs.
import site from '../../site.config.mjs';
import { fixturesEnabled } from './fixtures.ts';

export type LocaleConfig = { label: string; dir: 'ltr' | 'rtl'; published: boolean };

export const DEFAULT_LOCALE: string = site.defaultLocale;
export const LOCALES = site.locales as Record<string, LocaleConfig>;

/** Bahasa yang dibangun, bawaan lebih dulu. Yang belum tayang hanya ikut build uji. */
export function activeLocales(): string[] {
  const others = Object.keys(LOCALES).filter(
    (code) => code !== DEFAULT_LOCALE && (LOCALES[code]!.published || fixturesEnabled()),
  );
  return [DEFAULT_LOCALE, ...others];
}

/** Memisahkan awalan bahasa dari alamat (`/en/catalog/`) atau path berkas (`en/index.mdx`). */
export function splitLocale(path: string): { locale: string; rest: string } {
  const match = /^(\/?)([^/]+)(?:\/(.*))?$/.exec(path);
  const code = match?.[2];
  if (match === null || code === undefined || code === DEFAULT_LOCALE || !Object.hasOwn(LOCALES, code)) {
    return { locale: DEFAULT_LOCALE, rest: path };
  }
  return { locale: code, rest: `${match[1]}${match[3] ?? ''}` };
}

/** Alamat internal dalam bahasa tertentu. Alamat luar dan jangkar dibiarkan. */
export function localizePath(path: string, locale: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const { rest } = splitLocale(path);
  return locale === DEFAULT_LOCALE ? rest : `/${locale}${rest}`;
}

/** Menimpa kolom yang punya terjemahan; kolom tanpa terjemahan memakai teks aslinya. */
export function localized<T extends { translations?: Partial<Record<string, object>> | undefined }>(item: T, locale: string): T {
  const translation = item.translations?.[locale];
  return translation === undefined ? item : { ...item, ...translation };
}

/** Parameter rute `[...locale]`: tanpa awalan untuk bahasa bawaan. */
export function localeParams(): { locale: string; param: string | undefined }[] {
  return activeLocales().map((locale) => ({ locale, param: locale === DEFAULT_LOCALE ? undefined : locale }));
}

/** Bentuk `locales` yang diminta Starlight. */
export function starlightLocales() {
  return Object.fromEntries(
    activeLocales().map((code) => {
      const { label, dir } = LOCALES[code]!;
      return [code === DEFAULT_LOCALE ? 'root' : code, { label, dir, lang: code }];
    }),
  );
}
