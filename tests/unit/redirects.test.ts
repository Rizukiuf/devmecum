import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { expect, test } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const domains = (parse(read('src/data/domains.yaml')) as { id: string }[]).map(({ id }) => id);
const rules = read('public/_redirects')
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => line.split(' ') as [string, string, string]);
const section = (path: string) => path.split('/')[1]!;

test('pengalihan menuju bagian yang ada dan tidak menutupi alamat yang dipakai', () => {
  const live = [...domains, 'catalog'];
  expect(rules.length).toBeGreaterThan(0);
  for (const [from, to, status] of rules) {
    expect(live, from).not.toContain(section(from));
    expect(live, to).toContain(section(to));
    expect(status, from).toBe('301');
  }
});
