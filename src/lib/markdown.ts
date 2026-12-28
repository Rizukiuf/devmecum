// Mengubah isi MDX halaman menjadi Markdown biasa, untuk /<halaman>.md dan tombol
// "Salin sebagai Markdown". Murni. Komponen yang tidak dikenal menggagalkan build,
// supaya sintaks JSX tidak ikut terbit; daftarkan komponen baru di sini.

/** Baris-baris di luar blok kode berpagar; pagar yang tak ditutup menelan sisa dokumen. */
export function outsideFences(body: string): string {
  const kept: string[] = [];
  let fence: { char: string; length: number } | undefined;
  for (const line of body.split(/\r?\n/)) {
    if (fence === undefined) {
      const open = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (open) fence = { char: open[1]![0]!, length: open[1]!.length };
      else kept.push(line);
    } else {
      const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line);
      if (close && close[1]![0] === fence.char && close[1]!.length >= fence.length) fence = undefined;
    }
  }
  return kept.join('\n');
}

/** Callout bawaan Starlight. */
export type AsideType = 'note' | 'tip' | 'caution' | 'danger';

export type MarkdownContext = {
  /** Awalan alamat untuk tautan internal, mis. `https://contoh.id`. */
  origin: string;
  /** Pengganti `<TechCard />`. */
  card: string;
  /** Nama istilah untuk `<Term id="…" />` tanpa isi. */
  term: (id: string) => string;
  labels: {
    pros: string;
    cons: string;
    bestPractice: string;
    versionNote: (version: string) => string;
    /** Judul callout `:::note`, `:::tip`, dan seterusnya. */
    aside: (type: AsideType) => string;
  };
};

const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];

/** Baris yang hanya membungkus isi; isinya sendiri tetap diolah. */
const WRAPPER = /^<\/?(?:ProsCons|Tabs)(?:\s[^>]*)?>$|^<\/(?:Fragment|TabItem)>$/;

function inline(line: string, context: MarkdownContext): string {
  // Potongan ganjil adalah kode sebaris, dibiarkan apa adanya.
  return line
    .split(/(`+[^`]+`+)/)
    .map((part, index) => {
      if (index % 2 === 1) return part;
      const text = part
        .replace(/\{\/\*.*?\*\/\}/g, '')
        .replace(/<Term\s+id="([^"]*)"\s*\/>/g, (_, id: string) => context.term(id))
        .replace(/<Term\s+id="[^"]*"\s*>|<\/Term>/g, '')
        .replaceAll('](/', `](${context.origin}/`);
      const unknown = /<\/?[A-Z][\w.]*|(?<!\\)\{/.exec(text);
      if (unknown) throw new Error(`Tidak bisa diubah ke Markdown: "${unknown[0]}" di baris "${line.trim()}" (src/lib/markdown.ts)`);
      return text;
    })
    .join('');
}

export function mdxToMarkdown(body: string, context: MarkdownContext): string {
  const { labels } = context;
  const lines = body.split(/\r?\n/);
  const out: string[] = [];
  let quoted = false;
  let inTab = false;
  /** Indentasi isi `<TabItem>`, diambil dari baris isi pertamanya. */
  let tabIndent: number | undefined;

  const push = (line: string) => {
    const text = quoted ? `> ${line}`.trimEnd() : line;
    const blank = text === '' || text === '>';
    if (blank && (out.length === 0 || out.at(-1) === text)) return;
    out.push(text);
  };
  const block = (...content: string[]) => ['', ...content, ''].forEach(push);
  const openQuote = (title: string) => {
    push('');
    quoted = true;
    push(`**${title}**`);
    push('');
  };
  const closeQuote = () => {
    if (out.at(-1) === '>') out.pop();
    quoted = false;
    push('');
  };

  for (let index = 0; index < lines.length; index++) {
    let line = lines[index]!;
    if (inTab && line.trim() !== '') {
      tabIndent ??= line.length - line.trimStart().length;
      line = line.slice(Math.min(tabIndent, line.length - line.trimStart().length));
    }
    const text = line.trim();

    const fence = /^(\s*)(`{3,}|~{3,})\s*(\S*)(.*)$/.exec(line);
    if (fence) {
      const [, indent, marker, lang, meta] = fence as unknown as [string, string, string, string, string];
      const title = attr(meta, 'title');
      if (title !== undefined) block(`${indent}\`${title}\`:`);
      push(`${indent}${marker}${lang}`);
      for (index++; index < lines.length; index++) {
        const code = lines[index]!.replace(new RegExp(`^ {0,${inTab ? (tabIndent ?? 0) : 0}}`), '');
        // Baris kosong di dalam kode dipertahankan, jadi tidak lewat push().
        out.push(quoted ? `> ${code}`.trimEnd() : code);
        if (code.trim().startsWith(marker) && code.trim().replaceAll(marker[0]!, '') === '') break;
      }
      continue;
    }

    if (/^import\s.+\sfrom\s+['"][^'"]+['"];?$/.test(text)) continue;
    if (WRAPPER.test(text)) {
      if (text === '</TabItem>') inTab = false;
      push('');
    } else if (text === '<TechCard />') {
      block(...context.card.split('\n'));
    } else if (text.startsWith('<Fragment slot=')) {
      block(`### ${attr(text, 'slot') === 'keunggulan' ? labels.pros : labels.cons}`);
    } else if (text.startsWith('<TabItem ')) {
      block(`**${attr(text, 'label')}**`);
      inTab = true;
      tabIndent = undefined;
    } else if (text.startsWith('<Diagram')) {
      let tag = line;
      while (!tag.trimEnd().endsWith('/>') && index + 1 < lines.length) tag += `\n${lines[++index]}`;
      const code = /code=\{`([\s\S]*?)`\}/.exec(tag)?.[1] ?? '';
      block(`**${attr(tag, 'title')}**`, '', '```mermaid', ...code.split('\n'), '```');
    } else if (/^<(VersionNote|BestPractice)\b/.test(text)) {
      const [, open, name, rest] = /^(<(\w+)[^>]*>)(.*)$/.exec(text) as unknown as [string, string, string, string];
      openQuote(name === 'VersionNote' ? labels.versionNote(attr(open, 'version') ?? '') : labels.bestPractice);
      const close = `</${name}>`;
      if (rest !== '') push(inline(rest.replace(close, ''), context));
      if (rest.endsWith(close)) closeQuote();
    } else if (/^<\/(VersionNote|BestPractice)>$/.test(text)) {
      closeQuote();
    } else if (/^:::(note|tip|caution|danger)\b/.test(text)) {
      const [, type, title] = /^:::(\w+)(?:\[(.*)\])?/.exec(text) as unknown as [string, AsideType, string | undefined];
      openQuote(title ?? labels.aside(type));
    } else if (text === ':::') {
      closeQuote();
    } else {
      push(inline(line, context).trimEnd());
    }
  }
  return `${out.join('\n').trim()}\n`;
}
