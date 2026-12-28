// Validasi konten dan data di luar Astro. Dipakai `scripts/validate-content.mjs`,
// hooks Claude Code, dan CI. Aturan V1–V12 dijelaskan di rencana M0–M1 Task 10.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { mapLimit } from './concurrency.ts';
import { formatDate } from './freshness.ts';
import { findCycle } from './graph.ts';
import { parseFrontmatter } from './frontmatter.ts';
import { extractTermIds } from './glossary.ts';
import { extractLinks } from './links.ts';
import { DEFAULT_LOCALE, splitLocale } from './locales.ts';
import { learnedTechs, roadmapProblems } from './roadmap.ts';
import { buildIdIndex, pageId, pageSlug, parseId, type IdIndex } from './ids.ts';
import {
  domainSchema,
  glossarySchema,
  materiSchema,
  roadmapSchema,
  techSchema,
  templateSchema,
  type Domain,
  type GlossaryTerm,
  type PageMeta,
  type Roadmap,
  type Template,
} from './schemas.ts';

export type Problem = { file: string; message: string };
type Report = (file: string, message: string) => void;

type RawFile = { file: string; data?: unknown; readError?: string };
type PageFile = {
  file: string;
  docsPath: string;
  frontmatter?: Record<string, unknown> | null;
  /** Tautan eksternal di isi halaman. */
  links?: string[];
  /** ID di `<Term id>`. */
  terms?: string[];
  readError?: string;
  /** Tidak dibaca (validasi terfokus); hanya dipakai untuk indeks ID. */
  skipped?: true;
};

export type Project = {
  domainsFile: RawFile;
  templatesFile: RawFile;
  glossaryFile: RawFile;
  techFiles: RawFile[];
  roadmapFiles: RawFile[];
  pages: PageFile[];
};

const DATA_DIR = 'src/data';
const DOCS_DIR = 'src/content/docs';

type Issue = { path: PropertyKey[]; message: string };
const describeIssue = (issue: Issue): string =>
  issue.path.length > 0 ? `${issue.path.map(String).join('.')}: ${issue.message}` : issue.message;

async function listFiles(dir: string, pattern: RegExp): Promise<string[]> {
  try {
    const entries = await readdir(dir, { recursive: true, withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && pattern.test(entry.name))
      .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1).replaceAll('\\', '/'))
      .sort();
  } catch {
    return [];
  }
}

async function readYaml(root: string, file: string): Promise<RawFile> {
  try {
    return { file, data: parse(await readFile(join(root, file), 'utf8')) as unknown };
  } catch (error) {
    return { file, readError: `YAML tidak bisa dibaca: ${(error as Error).message.split('\n')[0]}` };
  }
}

/** Batas berkas yang dibaca bersamaan, supaya ribuan halaman tidak membuka ribuan handle. */
const READ_LIMIT = 32;

export type LoadOptions = {
  /** Halaman (relatif terhadap src/content/docs) yang dibaca; sisanya hanya dicatat. Bawaan: semua. */
  pages?: (docsPath: string) => boolean;
};

/**
 * Membaca data dan frontmatter tanpa menilai isinya. Halaman yang tidak
 * terpilih tidak dibaca dan tercatat `{ file, docsPath, skipped: true }`.
 */
export async function loadProject(root: string, options: LoadOptions = {}): Promise<Project> {
  const selected = options.pages ?? (() => true);
  const techNames = await listFiles(join(root, DATA_DIR, 'tech'), /\.ya?ml$/);
  const roadmapNames = await listFiles(join(root, DATA_DIR, 'roadmaps'), /\.ya?ml$/);
  const pageNames = await listFiles(join(root, DOCS_DIR), /\.mdx?$/);

  const pages = await mapLimit(pageNames, READ_LIMIT, async (docsPath): Promise<PageFile> => {
    const file = `${DOCS_DIR}/${docsPath}`;
    if (!selected(docsPath)) return { file, docsPath, skipped: true };
    try {
      const parsed = parseFrontmatter(await readFile(join(root, file), 'utf8'));
      const body = parsed?.body ?? '';
      return { file, docsPath, frontmatter: parsed?.data ?? null, links: extractLinks(body), terms: extractTermIds(body) };
    } catch (error) {
      return { file, docsPath, readError: `Frontmatter tidak bisa dibaca: ${(error as Error).message.split('\n')[0]}` };
    }
  });

  return {
    domainsFile: await readYaml(root, `${DATA_DIR}/domains.yaml`),
    templatesFile: await readYaml(root, `${DATA_DIR}/templates.yaml`),
    glossaryFile: await readYaml(root, `${DATA_DIR}/glossary.yaml`),
    techFiles: await mapLimit(techNames, READ_LIMIT, (name) => readYaml(root, `${DATA_DIR}/tech/${name}`)),
    roadmapFiles: await mapLimit(roadmapNames, READ_LIMIT, (name) => readYaml(root, `${DATA_DIR}/roadmaps/${name}`)),
    pages,
  };
}

const withoutHash = (url: string): string => url.replace(/#.*$/, '');
const fileStem = (file: string): string => file.split('/').pop()!.replace(/\.ya?ml$/, '');

type KnownTech = { slug: string; domain: string; versioned: boolean; template?: Template };
type KnownPage = { file: string; tech: string; relPath: string; slug: string; meta: PageMeta };
type TechRef = { file: string; slug: string; requires: unknown; alternatives: unknown };

function parseList<T>(
  raw: RawFile,
  schema: { safeParse: (value: unknown) => { success: boolean; data?: T; error?: { issues: Issue[] } } },
  report: Report,
): T[] {
  if (raw.readError) {
    report(raw.file, raw.readError);
    return [];
  }
  if (!Array.isArray(raw.data)) {
    report(raw.file, 'Isi file harus berupa daftar');
    return [];
  }
  const items: T[] = [];
  for (const entry of raw.data) {
    const result = schema.safeParse(entry);
    if (result.success) items.push(result.data as T);
    else for (const issue of result.error!.issues) report(raw.file, describeIssue(issue));
  }
  return items;
}

/** Data teknologi (V1, V2, K11). */
function checkTechs(files: RawFile[], domainIds: Set<string>, templates: Template[], report: Report) {
  const techs = new Map<string, KnownTech>();
  const references: TechRef[] = [];
  const fileByName = new Map<string, string>();

  for (const raw of files) {
    if (raw.readError) {
      report(raw.file, raw.readError);
      continue;
    }
    const fields = (typeof raw.data === 'object' && raw.data !== null ? raw.data : {}) as Record<string, unknown>;
    const result = techSchema.safeParse(raw.data);
    if (!result.success) {
      for (const issue of result.error.issues) report(raw.file, describeIssue(issue));
    }

    // Nama teknologi unik, tanpa membedakan huruf besar-kecil.
    if (typeof fields.name === 'string') {
      const key = fields.name.trim().toLowerCase();
      const firstFile = fileByName.get(key);
      if (firstFile === undefined) fileByName.set(key, raw.file);
      else report(raw.file, `Nama teknologi "${fields.name}" sudah dipakai ${firstFile}`);
    }

    // Tetap didaftarkan walau skemanya gagal, supaya satu salah ketik tidak
    // memicu galat beruntun di semua halaman teknologi itu.
    const slug = typeof fields.slug === 'string' ? fields.slug : undefined;
    const domain = typeof fields.domain === 'string' ? fields.domain : undefined;
    if (slug === undefined || domain === undefined) continue;

    if (slug !== fileStem(raw.file)) report(raw.file, `slug "${slug}" harus sama dengan nama file ("${fileStem(raw.file)}")`);
    if (!domainIds.has(domain)) report(raw.file, `domain "${domain}" tidak ada di src/data/domains.yaml`);
    // Adopsi dan tren wajib dinilai (K11).
    for (const key of ['adoption', 'trend'] as const) {
      if (fields[key] === undefined) report(raw.file, `${key} belum dinilai menurut docs/rubrik-adopsi.md`);
    }

    const versioned = fields.latestVersion !== undefined;
    techs.set(slug, { slug, domain, versioned, template: templates.find((template) => template.id === fields.template) });
    references.push({ file: raw.file, slug, requires: fields.requires, alternatives: fields.alternatives });
  }
  return { techs, references };
}

/** Halaman (V5–V9, V11, V12). */
function checkPages(
  pages: PageFile[],
  techs: Map<string, KnownTech>,
  domainIds: Set<string>,
  now: Date,
  report: Report,
) {
  const known: KnownPage[] = [];
  /** Halaman terjemahan (`<bahasa>/…`): aturannya sama, tetapi tidak membentuk ID baru. */
  const translated: KnownPage[] = [];
  // Halaman yang tidak dibaca: tech diturunkan dari path (`<domain>/<tech>/…`)
  // hanya untuk indeks ID, tanpa pemeriksaan apa pun.
  const unread: { tech: string; relPath: string }[] = [];

  for (const page of pages) {
    const { locale, rest: docsPath } = splitLocale(page.docsPath);
    if (page.skipped) {
      if (locale !== DEFAULT_LOCALE) continue;
      const [domain, techSlug, ...rest] = docsPath.split('/');
      if (rest.length > 0 && techs.get(techSlug!)?.domain === domain) {
        unread.push({ tech: techSlug!, relPath: rest.join('/') });
      }
      continue;
    }
    const checked = checkPage(page, locale, docsPath, techs, domainIds, now, report);
    if (checked !== undefined) (locale === DEFAULT_LOCALE ? known : translated).push(checked);
  }

  // V9: slug halaman unik dalam satu teknologi.
  const firstById = new Map<string, KnownPage>();
  for (const page of known) {
    if (page.slug === '') continue;
    const id = pageId(page.tech, page.slug);
    const first = firstById.get(id);
    if (first === undefined) firstById.set(id, page);
    else report(page.file, `Slug halaman "${page.slug}" sudah dipakai ${first.file}; ID ${id} harus unik`);
  }

  // Terjemahan selalu punya halaman asli: struktur situs mengikuti bahasa bawaan.
  const withoutExt = (path: string) => path.replace(/\.mdx?$/, '');
  const originals = new Set(pages.map((page) => withoutExt(page.docsPath)));
  for (const { file } of translated) {
    const { rest } = splitLocale(file.slice(DOCS_DIR.length + 1));
    if (!originals.has(withoutExt(rest))) report(file, `Terjemahan tanpa halaman asli: ${DOCS_DIR}/${rest} belum ada`);
  }

  return { known, translated, unread };
}

/** Satu halaman yang sudah dibaca. Mengembalikan datanya bila halaman itu milik sebuah teknologi. */
function checkPage(
  page: PageFile,
  locale: string,
  docsPath: string,
  techs: Map<string, KnownTech>,
  domainIds: Set<string>,
  now: Date,
  report: Report,
): KnownPage | undefined {
  const domainIndex = /^([^/]+)[/]index[.]mdx?$/.exec(docsPath);
  if (domainIndex !== null && domainIds.has(domainIndex[1]!)) {
    report(page.file, 'Halaman domain dibangkitkan otomatis dari src/data/domains.yaml');
    return;
  }
  if (page.readError) {
    report(page.file, page.readError);
    return;
  }
  if (page.frontmatter === null || page.frontmatter === undefined) {
    report(page.file, 'File tidak punya frontmatter');
    return;
  }

  const result = materiSchema.safeParse(page.frontmatter);
  if (!result.success) {
    for (const issue of result.error.issues) report(page.file, describeIssue(issue));
    return;
  }
  const meta = result.data;
  const segments = docsPath.split('/');

  if (meta.tech === undefined) {
    if (domainIds.has(segments[0]!) && segments.length >= 3) report(page.file, 'Halaman di dalam folder domain wajib punya `tech`');
    return;
  }

  const tech = techs.get(meta.tech);
  if (tech === undefined) {
    report(page.file, `tech "${meta.tech}" tidak terdaftar di src/data/tech/`);
    return;
  }
  const folder = `${tech.domain}/${tech.slug}/`;
  if (!docsPath.startsWith(folder)) {
    const base = locale === DEFAULT_LOCALE ? DOCS_DIR : `${DOCS_DIR}/${locale}`;
    report(page.file, `Halaman teknologi "${tech.slug}" harus berada di ${base}/${folder}`);
    return;
  }

  for (const key of ['lastVerified', 'factChecked'] as const) {
    const value = meta[key];
    if (value !== undefined && value.getTime() > now.getTime()) {
      report(page.file, `${key} (${formatDate(value)}) ada di masa depan; hari ini ${formatDate(now)}`);
    }
  }

  // Topik tanpa versi (kebanyakan konsep) tidak punya seri untuk disebut.
  if (tech.versioned && meta.techVersion === undefined) {
    report(page.file, `techVersion wajib karena data "${tech.slug}" punya latestVersion`);
  }

  const relPath = docsPath.slice(folder.length);
  const known: KnownPage = { file: page.file, tech: tech.slug, relPath, slug: pageSlug(relPath), meta };

  if (/^index\.mdx?$/.test(relPath)) {
    if (meta.chapter !== 1 || meta.level !== 'umum') {
      report(
        page.file,
        `index adalah halaman Ringkasan: wajib chapter: 1 dan level: umum (ditemukan chapter: ${meta.chapter}, level: ${meta.level})`,
      );
    }
    // Pemeriksa fakta hanya membuka `sources`, jadi tautan di luar itu tidak pernah diperiksa.
    const sources = new Set(meta.sources.map(withoutHash));
    for (const url of page.links ?? []) {
      if (!sources.has(withoutHash(url))) report(page.file, `Tautan ${url} belum ada di \`sources\``);
    }
    return known;
  }
  if (meta.chapter === 1) {
    report(page.file, 'chapter: 1 hanya untuk halaman Ringkasan (index.mdx)');
    return known;
  }

  const parts = relPath.split('/');
  const folderNumber = /^(\d{2})-/.exec(parts[0]!)?.[1];
  if (parts.length !== 2 || folderNumber === undefined) {
    report(page.file, 'Halaman bab harus berada tepat di dalam folder bab bernomor, misalnya 04-sintaks-dasar/');
    return known;
  }
  const chapters = tech.template?.chapters ?? [];
  const chapter = chapters.find((item) => item.number === meta.chapter);
  if (chapter === undefined) {
    report(page.file, `chapter: ${meta.chapter} di luar templat ${tech.template?.id ?? '?'} (bab 2–${chapters.length})`);
  } else if (Number(folderNumber) !== meta.chapter) {
    report(page.file, `Folder bab bernomor ${folderNumber}, tetapi frontmatter menulis chapter: ${meta.chapter}`);
  } else if (chapter.level !== meta.level) {
    report(
      page.file,
      `Bab ${chapter.number} (${chapter.title}) berlevel ${chapter.level} di templat, tetapi frontmatter menulis level: ${meta.level}`,
    );
  }
  return known;
}

/** Mengembalikan pesan bila `id` bukan ID sah atau tidak terdaftar. */
function idProblem(id: unknown, index: IdIndex): string | undefined {
  if (typeof id !== 'string' || parseId(id) === null) {
    return `"${String(id)}" bukan ID yang sah (pakai slug-teknologi atau slug-teknologi/slug-halaman)`;
  }
  return index.has(id) ? undefined : `ID "${id}" tidak terdaftar`;
}

/** `requires` dan `alternatives` di data teknologi (V3, V4). Mengembalikan graf prasyarat antarteknologi. */
function checkTechReferences(references: TechRef[], techs: Map<string, KnownTech>, index: IdIndex, report: Report) {
  const requiresGraph = new Map<string, string[]>();
  for (const ref of references) {
    const edges: string[] = [];
    for (const id of Array.isArray(ref.requires) ? ref.requires : []) {
      if (id === ref.slug) {
        report(ref.file, 'requires: teknologi tidak boleh mensyaratkan dirinya sendiri');
        continue;
      }
      const problem = idProblem(id, index);
      if (problem) report(ref.file, `requires: ${problem}`);
      else if (typeof id === 'string' && techs.has(id)) edges.push(id);
    }
    requiresGraph.set(ref.slug, edges);
    for (const id of Array.isArray(ref.alternatives) ? ref.alternatives : []) {
      if (id === ref.slug) {
        report(ref.file, 'alternatives: teknologi tidak boleh menjadi alternatif dirinya sendiri');
        continue;
      }
      const problem = idProblem(id, index);
      if (problem) report(ref.file, `alternatives: ${problem}`);
    }
  }

  // Lingkaran prasyarat: dilaporkan sekali, pada berkas pertama menurut urutan nama.
  const cycle = findCycle(requiresGraph);
  if (cycle !== undefined) {
    const fileBySlug = new Map(references.map((ref) => [ref.slug, ref.file]));
    const first = cycle
      .slice(0, -1)
      .map((slug) => fileBySlug.get(slug)!)
      .sort()[0]!;
    report(first, `requires membentuk lingkaran: ${cycle.join(' → ')}`);
  }
  return requiresGraph;
}

function checkGlossary(glossaryFile: RawFile, pages: PageFile[], techs: Map<string, KnownTech>, report: Report) {
  const terms = parseList<GlossaryTerm>(glossaryFile, glossarySchema, report);
  const termIds = new Set<string>();
  const termNames = new Map<string, string>();
  for (const { id, term, tech } of terms) {
    if (termIds.has(id)) report(glossaryFile.file, `id "${id}" dipakai lebih dari sekali`);
    termIds.add(id);
    const name = term.trim().toLowerCase();
    if (termNames.has(name)) report(glossaryFile.file, `Istilah "${term}" (${id}) sudah ada di id "${termNames.get(name)}"`);
    else termNames.set(name, id);
    for (const slug of tech) {
      if (!techs.has(slug)) report(glossaryFile.file, `${id}: teknologi "${slug}" tidak terdaftar`);
    }
  }
  for (const page of pages) {
    for (const id of new Set(page.terms)) {
      if (!termIds.has(id)) report(page.file, `<Term id="${id}">: istilah tidak ada di ${glossaryFile.file}`);
    }
  }
}

function checkRoadmaps(files: RawFile[], requiresGraph: Map<string, string[]>, report: Report) {
  const roadmaps = new Map<string, { file: string; roadmap: Roadmap }>();
  for (const raw of files) {
    if (raw.readError) {
      report(raw.file, raw.readError);
      continue;
    }
    const result = roadmapSchema.safeParse(raw.data);
    if (!result.success) {
      for (const issue of result.error.issues) report(raw.file, describeIssue(issue));
      continue;
    }
    const stem = fileStem(raw.file);
    if (result.data.id !== stem) report(raw.file, `id "${result.data.id}" harus sama dengan nama file ("${stem}")`);
    roadmaps.set(result.data.id, { file: raw.file, roadmap: result.data });
  }
  const afterCycle = findCycle(new Map([...roadmaps].map(([id, { roadmap }]) => [id, roadmap.after])));
  if (afterCycle !== undefined) {
    report(roadmaps.get(afterCycle[0]!)!.file, `after membentuk lingkaran: ${afterCycle.join(' → ')}`);
  }
  for (const { file, roadmap } of roadmaps.values()) {
    const learned = new Set<string>();
    const visited = new Set<string>();
    const queue = [...roadmap.after];
    for (const id of queue) {
      if (visited.has(id)) continue;
      visited.add(id);
      const before = roadmaps.get(id)?.roadmap;
      if (before === undefined) {
        // Pendahulu dari pendahulu dilaporkan di berkasnya sendiri.
        if (roadmap.after.includes(id)) report(file, `after: roadmap "${id}" tidak ada atau tidak sah`);
        continue;
      }
      for (const slug of learnedTechs(before.stages)) learned.add(slug);
      queue.push(...before.after);
    }
    for (const problem of roadmapProblems(roadmap.stages, requiresGraph, learned)) report(file, problem);
  }
}

/** `prerequisites` di frontmatter (V10). */
function checkPrerequisites(
  pages: KnownPage[],
  known: KnownPage[],
  unread: { tech: string; relPath: string }[],
  index: IdIndex,
  report: Report,
) {
  const pageById = new Map<string, KnownPage>();
  for (const page of known) {
    const id = pageId(page.tech, page.slug);
    if (!pageById.has(id)) pageById.set(id, page);
  }
  // Halaman yang ada tetapi tidak dibaca: keberadaannya diketahui, statusnya tidak.
  const unreadIds = new Set(unread.map((page) => pageId(page.tech, pageSlug(page.relPath))));

  for (const page of pages) {
    for (const id of page.meta.prerequisites) {
      const problem = idProblem(id, index);
      if (problem) {
        report(page.file, `prerequisites: ${problem}`);
        continue;
      }
      const target = pageById.get(id);
      if (target === undefined) {
        if (!unreadIds.has(id)) report(page.file, `prerequisites: "${id}" belum punya halaman`);
      } else if (page.meta.status === 'terbit' && target.meta.status !== 'terbit') {
        report(page.file, `prerequisites: halaman terbit tidak boleh mensyaratkan "${id}" yang masih draf`);
      }
    }
  }
}

export function validateProject(project: Project, now: Date): Problem[] {
  const problems: Problem[] = [];
  const report: Report = (file, message) => problems.push({ file, message });

  const domains = parseList<Domain>(project.domainsFile, domainSchema, report);
  const templates = parseList<Template>(project.templatesFile, templateSchema, report);
  const domainIds = new Set(domains.map((domain) => domain.id));

  const { techs, references } = checkTechs(project.techFiles, domainIds, templates, report);
  const { known, translated, unread } = checkPages(project.pages, techs, domainIds, now, report);
  const { index } = buildIdIndex([...techs.values()], [...known, ...unread]);
  const requiresGraph = checkTechReferences(references, techs, index, report);
  checkGlossary(project.glossaryFile, project.pages, techs, report);
  checkRoadmaps(project.roadmapFiles, requiresGraph, report);
  checkPrerequisites([...known, ...translated], known, unread, index, report);

  return problems.sort((a, b) => a.file.localeCompare(b.file));
}
