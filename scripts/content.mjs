// Alat bantu kerja konten (skill `tulis-ringkasan` dan `verifikasi-halaman`).
// Pemakaian: pnpm content <perintah> …
//   todo [--template <A-E>] [--adoption <id>]
//       teknologi yang belum punya Ringkasan, per domain; dengan --adoption,
//       prasyarat yang belum ditulis ikut masuk
//   sources <halaman…>
//       isi `sources` dari tautan di bagian "## Sumber resmi"
//   code <halaman> <folder>
//       tulis blok kode bertitel (```py title="hello.py") ke folder, untuk diuji
//   publish <halaman…>
//       tandai terbit (status, lastVerified, factChecked hari ini), hanya
//       sesudah pemeriksa fakta mengembalikan HASIL: LOLOS
//   layout <halaman…> [--shots <folder>]
//       buka halaman dari dist/ di lebar 390 dan 1280 px; laporkan halaman yang
//       melebar dan galat JavaScript. Jalankan `pnpm build` dulu
// <halaman> boleh berupa slug (`ollama`), `<domain>/<slug>`, atau path berkas.
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { markPublished, pendingTopics, setSources, sourcesSection, titledCodeBlocks } from '../src/lib/content-tools.ts';
import { isFixtureTech } from '../src/lib/fixtures.ts';
import { today } from '../src/lib/freshness.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const DOCS = join(root, 'src/content/docs');

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: { template: { type: 'string' }, adoption: { type: 'string' }, shots: { type: 'string' } },
  });
} catch (error) {
  fail(error.message);
}
const [command, ...args] = parsed.positionals;
const options = parsed.values;

async function loadTechs() {
  const dir = join(root, 'src/data/tech');
  const names = (await readdir(dir)).filter((name) => /\.ya?ml$/.test(name)).sort();
  const techs = await Promise.all(names.map(async (name) => parse(await readFile(join(dir, name), 'utf8'))));
  return techs.filter((tech) => !isFixtureTech(tech.slug));
}

/** `ollama`, `genai/ollama`, atau path berkas → path absolut halaman. */
async function pageFile(arg) {
  if (/\.mdx?$/.test(arg)) return resolve(arg);
  if (arg.includes('/')) return join(DOCS, arg, 'index.mdx');
  const data = join(root, 'src/data/tech', `${arg}.yaml`);
  if (!existsSync(data)) fail(`teknologi "${arg}" tidak terdaftar`);
  return join(DOCS, parse(await readFile(data, 'utf8')).domain, arg, 'index.mdx');
}

async function rewrite(arg, change) {
  const file = await pageFile(arg);
  const text = await readFile(file, 'utf8');
  try {
    await writeFile(file, change(text));
  } catch (error) {
    fail(`${relative(root, file)}: ${error.message}`);
  }
  return relative(root, file).replaceAll('\\', '/');
}

async function todo() {
  const techs = await loadTechs();
  const written = new Set(techs.filter((tech) => existsSync(join(DOCS, tech.domain, tech.slug, 'index.mdx'))).map((tech) => tech.slug));
  const topics = pendingTopics(techs, written, { template: options.template, adoption: options.adoption });
  let domain;
  for (const topic of topics) {
    if (topic.domain !== domain) {
      domain = topic.domain;
      console.log(`\n${domain} (${topics.filter((item) => item.domain === domain).length})`);
    }
    const waiting = topic.waiting.length > 0 ? `  menunggu: ${topic.waiting.join(', ')}` : '';
    console.log(`  ${topic.slug} [${topic.template}] dipakai ${topic.dependents}${waiting}`);
  }
  console.log(`\n${topics.length} topik.`);
}

async function sources() {
  if (args.length === 0) fail('sebutkan halamannya');
  for (const arg of args) {
    let count = 0;
    const file = await rewrite(arg, (text) => {
      const urls = sourcesSection(text);
      count = urls.length;
      return setSources(text, urls);
    });
    console.log(`${file}: ${count} sumber`);
  }
}

async function code() {
  const [page, folder] = args;
  if (page === undefined || folder === undefined) fail('pemakaian: pnpm content code <halaman> <folder>');
  const target = resolve(folder);
  for (const block of titledCodeBlocks(await readFile(await pageFile(page), 'utf8'))) {
    const out = resolve(target, block.title);
    const inside = relative(target, out);
    if (inside.startsWith('..') || isAbsolute(inside)) fail(`title "${block.title}" keluar dari folder tujuan`);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, block.code);
    console.log(out);
  }
}

async function publish() {
  if (args.length === 0) fail('sebutkan halamannya');
  const date = today().toISOString().slice(0, 10);
  for (const arg of args) console.log(`terbit: ${await rewrite(arg, (text) => markPublished(text, date))}`);
}

async function layout() {
  if (args.length === 0) fail('sebutkan halamannya');
  const dist = join(root, 'dist');
  if (!existsSync(dist)) fail('dist/ belum ada; jalankan pnpm build dulu');
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp' };
  const server = createServer(async (request, response) => {
    let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = join(dist, path);
    if (!file.startsWith(dist) || !existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const paths = await Promise.all(
    args.map(async (arg) => `/${relative(DOCS, dirname(await pageFile(arg))).replaceAll('\\', '/')}/`),
  );

  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  let problems = 0;
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: width === 390 ? 'dark' : 'light' });
      page.on('pageerror', (error) => {
        problems++;
        console.log(`galat JS (${width}px): ${error.message}`);
      });
      for (const path of paths) {
        await page.goto(origin + path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (overflow > 0) {
          problems++;
          console.log(`melebar ${overflow}px di ${width}px: ${path}`);
        }
        if (options.shots !== undefined) {
          await mkdir(options.shots, { recursive: true });
          await page.screenshot({ path: join(options.shots, `${path.replaceAll('/', '_').slice(1, -1)}-${width}.png`), fullPage: true });
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`${paths.length} halaman, ${problems} masalah.`);
  process.exit(problems > 0 ? 1 : 0);
}

const commands = { todo, sources, code, publish, layout };
if (!(command in commands)) fail(`perintah: ${Object.keys(commands).join(', ')}`);
await commands[command]();
