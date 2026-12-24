import { expect, test } from 'vitest';
import { learnedTechs, roadmapProblems } from '../../src/lib/roadmap.ts';
import { roadmapSchema } from '../../src/lib/schemas.ts';

const requires = new Map<string, string[]>([
  ['html', []],
  ['js', []],
  ['ts', ['js']],
  ['dom', ['html', 'js']],
  ['react', ['js', 'dom']],
  ['angular', ['ts', 'dom']],
]);
type Items = Parameters<typeof learnedTechs>[0][number]['items'];
const stage = (...items: Items) => ({ title: 'Tahap', description: 'Isi.', items });
const wajib = (tech: string): Items[number] => ({ need: 'wajib', tech });
const pilih = (...tech: string[]): Items[number] => ({ need: 'pilih', tech });
const check = (stages: ReturnType<typeof stage>[], learned: string[] = []) =>
  roadmapProblems(stages, requires, new Set(learned));

test('urutan yang memenuhi prasyarat diterima, juga lintas tahap dan di dalam pilihan', () => {
  expect(check([stage(wajib('html'), wajib('js')), stage(wajib('dom'), wajib('ts'), pilih('react', 'angular'))])).toEqual([]);
});

test('prasyarat yang muncul belakangan atau tidak ada ditolak', () => {
  expect(check([stage(wajib('ts')), stage(wajib('js'))])).toEqual([expect.stringMatching(/"ts" .*"js".* belum muncul/)]);
  expect(check([stage(wajib('ts'))])).toEqual([expect.stringMatching(/"ts" .*"js".* tidak ada di roadmap/)]);
});

test('sesama pilihan tidak saling memenuhi prasyarat', () => {
  expect(check([stage(pilih('js', 'ts'))])).toHaveLength(1);
});

test('roadmap pendahulu memenuhi prasyarat, kecuali butir pilihannya', () => {
  expect(check([stage(wajib('ts'))], learnedTechs([stage(wajib('js'))]))).toEqual([]);
  expect(check([stage(wajib('ts'))], learnedTechs([stage(pilih('js', 'html'))]))).toHaveLength(1);
});

test('teknologi tak terdaftar dan kembar ditolak', () => {
  expect(check([stage(wajib('cobol'))])).toEqual([expect.stringContaining('"cobol" tidak terdaftar')]);
  expect(check([stage(wajib('js')), stage(pilih('js', 'html'))])).toEqual([expect.stringContaining('lebih dari sekali')]);
});

test('skema: pilihan butuh minimal dua teknologi, dan jenis butir harus dikenal', () => {
  const roadmap = (item: unknown) => ({
    id: 'web', name: 'Web', description: 'Isi.', order: 1, line: 'web',
    stages: [{ title: 'Tahap', description: 'Isi.', items: [item] }],
  });
  expect(roadmapSchema.safeParse(roadmap({ need: 'pilih', tech: ['js', 'ts'] })).success).toBe(true);
  expect(roadmapSchema.safeParse(roadmap({ need: 'pilih', tech: ['js'] })).success).toBe(false);
  expect(roadmapSchema.safeParse(roadmap({ need: 'wajib', tech: ['js', 'ts'] })).success).toBe(false);
  expect(roadmapSchema.safeParse(roadmap({ need: 'penting', tech: 'js' })).success).toBe(false);
});
