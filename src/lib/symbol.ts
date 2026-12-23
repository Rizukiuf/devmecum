// Simbol dua huruf untuk ubin teknologi, mirip lambang unsur: Python → Py,
// TypeScript → Ts, Struktur data → Sd. Hanya hiasan (disembunyikan dari pembaca
// layar), jadi dua teknologi boleh bersimbol sama dan tidak ada yang diisi tangan.

/** Nama pendek seperti C++ dan SQL dipakai utuh. */
const SHORT = 3;

export function symbolOf(name: string): string {
  const plain = name.replace(/\s*\(.*?\)/g, '').trim();
  if ([...plain].length <= SHORT) return plain;

  const words = plain.match(/[\p{L}\p{N}]+/gu) ?? [plain];
  // Kata sambung pendek ("dan", "of") dilewati bila masih ada dua kata lain.
  const content = words.filter((word) => [...word].length > SHORT || word !== word.toLowerCase());
  const parts = content.length >= 2 ? content : words;
  const first = [...parts[0]!];
  // Huruf besar di tengah kata menandai kata kedua: TypeScript, PostgreSQL.
  const inner = /^\p{Lu}+$/u.test(parts[0]!) ? undefined : first.slice(1).find((letter) => /\p{Lu}/u.test(letter));
  const second = parts.length >= 2 ? [...parts[1]!][0] : (inner ?? first[1]);
  return `${first[0]!.toUpperCase()}${(second ?? '').toLowerCase()}`;
}
