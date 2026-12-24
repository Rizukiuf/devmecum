// Aturan urutan roadmap. Murni, dipakai src/lib/validate.ts.
import type { Roadmap } from './schemas.ts';

type Stages = Pick<Roadmap, 'stages'>['stages'];

/** Slug di satu butir: satu teknologi, atau beberapa bila `need: pilih`. */
export const itemTechs = (item: Stages[number]['items'][number]): string[] => [item.tech].flat();

/**
 * Yang sudah pasti dipelajari di roadmap pendahulu. Butir `pilih` tidak dihitung:
 * pembaca hanya mengambil salah satunya, jadi roadmap lanjutan tidak boleh mengandalkannya.
 */
export const learnedTechs = (stages: Stages): string[] =>
  stages.flatMap((stage) => stage.items.filter((item) => item.need !== 'pilih').flatMap(itemTechs));

/**
 * Masalah isi roadmap: teknologi tak terdaftar, kembar, atau muncul sebelum prasyaratnya.
 * `requires` memetakan setiap teknologi terdaftar ke prasyaratnya; `learned` berisi
 * teknologi dari roadmap pendahulu.
 */
export function roadmapProblems(stages: Stages, requires: Map<string, string[]>, learned: Set<string>): string[] {
  const problems: string[] = [];
  const listed = new Set(stages.flatMap((stage) => stage.items.flatMap(itemTechs)));
  const seen = new Set<string>();
  for (const item of stages.flatMap((stage) => stage.items)) {
    const techs = itemTechs(item);
    for (const slug of techs) {
      const needs = requires.get(slug);
      if (needs === undefined) {
        problems.push(`ID "${slug}" tidak terdaftar`);
        continue;
      }
      if (seen.has(slug)) problems.push(`"${slug}" muncul lebih dari sekali`);
      seen.add(slug);
      for (const need of needs) {
        // Sesama pilihan tidak saling memenuhi: pembaca hanya mengambil salah satunya.
        if (learned.has(need) || (seen.has(need) && !techs.includes(need))) continue;
        problems.push(
          listed.has(need)
            ? `"${slug}" mensyaratkan "${need}", yang belum muncul sebelumnya`
            : `"${slug}" mensyaratkan "${need}", yang tidak ada di roadmap ini maupun pendahulunya`,
        );
      }
    }
  }
  return problems;
}
