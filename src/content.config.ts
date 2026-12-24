import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import type dictionary from './content/i18n/id.json';
import { activeLocales, LOCALES } from './lib/locales.ts';
import {
  deriveDraft,
  domainSchema,
  glossarySchema,
  pageExtension,
  refinePage,
  roadmapSchema,
  techSchema,
  templateSchema,
} from './lib/schemas.ts';

// Folder terjemahan bahasa yang tidak ikut build ini (site.config.mjs). Tanpa
// pengecualian, isinya terbit sebagai halaman bahasa bawaan beralamat /<kode>/….
const inactive = Object.keys(LOCALES).filter((code) => !activeLocales().includes(code));

// Teks Devmecum di kamus bersifat opsional: yang belum diterjemahkan memakai bahasa
// bawaan. Kelengkapan dan ejaan kuncinya dijaga tests/unit/i18n.test.ts.
type DevmecumText = Extract<keyof typeof dictionary, `dm.${string}`>;
const devmecumText = z.object({} as Record<DevmecumText, z.ZodOptional<z.ZodString>>).catchall(z.string());

export const collections = {
  // Semua materi. Skema Starlight diperluas dengan kolom Devmecum; kolom `draft`
  // diturunkan dari `status`, sehingga halaman draf tidak ikut build produksi.
  docs: defineCollection({
    loader: glob({
      base: './src/content/docs',
      pattern: ['**/[^_]*.{md,mdx}', ...inactive.map((code) => `!${code}/**`)],
    }),
    schema: (context) =>
      docsSchema({ extend: pageExtension })(context)
        .superRefine(refinePage)
        .transform((data) => ({ ...data, draft: deriveDraft(data) })),
  }),
  // Teks antarmuka: milik Devmecum (`dm.*`) dan teks Starlight yang ditimpa.
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({ extend: devmecumText }) }),
  // Satu file YAML per teknologi.
  tech: defineCollection({
    loader: glob({ base: './src/data/tech', pattern: '*.yaml' }),
    schema: techSchema,
  }),
  // Satu file YAML per roadmap.
  roadmaps: defineCollection({
    loader: glob({ base: './src/data/roadmaps', pattern: '*.yaml' }),
    schema: roadmapSchema,
  }),
  domains: defineCollection({ loader: file('src/data/domains.yaml'), schema: domainSchema }),
  glossary: defineCollection({ loader: file('src/data/glossary.yaml'), schema: glossarySchema }),
  templates: defineCollection({ loader: file('src/data/templates.yaml'), schema: templateSchema }),
};
