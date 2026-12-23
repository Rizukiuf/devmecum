import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { ADOPTIONS, LEVELS, STAGES, TECH_TYPES, TRENDS } from '../../src/lib/enums.ts';
import {
  activeLocales,
  DEFAULT_LOCALE,
  localized,
  localizePath,
  LOCALES,
  splitLocale,
  starlightLocales,
} from '../../src/lib/locales.ts';
import { PREF_OPTIONS } from '../../src/lib/prefs.ts';
import type { Domain, Template } from '../../src/lib/schemas.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dictionary = (code: string) =>
  JSON.parse(readFileSync(`${root}src/content/i18n/${code}.json`, 'utf8')) as Record<string, string>;
const base = dictionary(DEFAULT_LOCALE);
const others = Object.keys(LOCALES).filter((code) => code !== DEFAULT_LOCALE);
const domains = parse(readFileSync(`${root}src/data/domains.yaml`, 'utf8')) as Domain[];
const templates = parse(readFileSync(`${root}src/data/templates.yaml`, 'utf8')) as Template[];

describe('kamus antarmuka', () => {
  test('setiap bahasa punya kamus, dan setiap kamus punya bahasa', () => {
    const files = readdirSync(`${root}src/content/i18n`).map((name) => name.replace(/\.json$/, ''));
    expect(files.sort()).toEqual(Object.keys(LOCALES).sort());
  });

  test('setiap nilai enum dan pilihan tampilan punya label', () => {
    const keys = [
      ...LEVELS.map((value) => `dm.level.${value}`),
      ...TECH_TYPES.map((value) => `dm.type.${value}`),
      ...ADOPTIONS.map((value) => `dm.adoption.${value}`),
      ...TRENDS.map((value) => `dm.trend.${value}`),
      ...STAGES.map((value) => `dm.stage.${value}`),
      ...Object.entries(PREF_OPTIONS).flatMap(([key, values]) => [
        `dm.display.${key}`,
        ...values.map((value) => `dm.display.${key}.${value}`),
      ]),
    ];
    expect(keys.filter((key) => !base[key])).toEqual([]);
  });

  const placeholders = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort();
  test.each(others)('%s: kunci dan tempat isiannya sama dengan bahasa bawaan', (code) => {
    const own = dictionary(code);
    expect(Object.keys(own).sort()).toEqual(Object.keys(base).sort());
    for (const [key, text] of Object.entries(own)) {
      expect(text.trim(), key).not.toBe('');
      expect(placeholders(text), key).toEqual(placeholders(base[key]!));
    }
  });

  test.each(others)('%s: semua domain dan bab punya terjemahan', (code) => {
    expect(domains.filter((d) => !d.translations?.[code]?.name || !d.translations[code].description)).toEqual([]);
    const chapters = templates.flatMap((template) => template.chapters);
    expect(chapters.filter((chapter) => !chapter.translations?.[code]?.title)).toEqual([]);
  });
});

describe('bahasa dan alamat', () => {
  afterEach(() => vi.unstubAllEnvs());

  test('kode bahasa tidak bentrok dengan alamat domain', () => {
    expect(domains.map((domain) => domain.id).filter((id) => Object.hasOwn(LOCALES, id))).toEqual([]);
  });

  test('bahasa yang belum tayang hanya ikut build uji', () => {
    vi.stubEnv('DEVMECUM_FIXTURES', '');
    expect(activeLocales()).toEqual(Object.keys(LOCALES).filter((code) => LOCALES[code]!.published));
    vi.stubEnv('DEVMECUM_FIXTURES', '1');
    expect(activeLocales()[0]).toBe(DEFAULT_LOCALE);
    expect(new Set(activeLocales())).toEqual(new Set(Object.keys(LOCALES)));
    expect(starlightLocales()).toMatchObject({ root: { lang: 'id' }, en: { lang: 'en', label: 'English' } });
  });

  test.each([
    ['/en/catalog/', 'en', '/catalog/'],
    ['/en/', 'en', '/'],
    ['/en', 'en', '/'],
    ['/', 'id', '/'],
    ['/catalog/', 'id', '/catalog/'],
    ['/entah/', 'id', '/entah/'],
    ['en/languages/python/index.mdx', 'en', 'languages/python/index.mdx'],
    ['languages/python/index.mdx', 'id', 'languages/python/index.mdx'],
  ])('splitLocale(%s)', (path, locale, rest) => {
    expect(splitLocale(path)).toEqual({ locale, rest });
  });

  test('localizePath memindah bahasa tanpa menyentuh alamat luar', () => {
    expect(localizePath('/catalog/?domain=data', 'en')).toBe('/en/catalog/?domain=data');
    expect(localizePath('/en/catalog/', 'id')).toBe('/catalog/');
    expect(localizePath('/en/catalog/', 'en')).toBe('/en/catalog/');
    expect(localizePath('/', 'en')).toBe('/en/');
    for (const path of ['https://example.com/', '//example.com/', '#bagian']) expect(localizePath(path, 'en')).toBe(path);
  });

  test('localized menimpa hanya kolom yang diterjemahkan', () => {
    const item = { name: 'Keamanan', order: 1, translations: { en: { name: 'Security' } } };
    expect(localized(item, 'en')).toMatchObject({ name: 'Security', order: 1 });
    expect(localized(item, 'id')).toBe(item);
    expect(localized(item, 'ja')).toBe(item);
  });
});
