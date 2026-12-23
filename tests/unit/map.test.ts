import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { LINES } from '../../src/lib/enums.ts';
import { branchPath, MAP, trunkY } from '../../src/lib/map.ts';
import type { Domain } from '../../src/lib/schemas.ts';

const domains = parse(
  readFileSync(fileURLToPath(new URL('../../src/data/domains.yaml', import.meta.url)), 'utf8'),
) as Domain[];

test('setiap jalur berisi, dan pangkal hanya dua stasiun', () => {
  for (const line of LINES) expect(domains.filter((domain) => domain.line === line).length, line).toBeGreaterThan(0);
  expect(domains.filter((domain) => domain.line === 'core').map((domain) => domain.id)).toEqual(['foundations', 'languages']);
});

test.each([3, 4, 5, 6])('%i baris: jalur berangkat dari pangkal dan tiba di tengah barisnya', (rows) => {
  for (let index = 0; index < rows; index += 1) {
    const path = branchPath(index, rows);
    expect(path).not.toMatch(/NaN|Infinity/);
    expect(path.endsWith(`H${MAP.trunk}`)).toBe(true);
    const from = trunkY(rows) + (index - (rows - 1) / 2) * MAP.gap;
    expect(path.startsWith(`M0 ${from}H`)).toBe(true);
    const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(numbers.at(-2)).toBeCloseTo(MAP.dot + index * MAP.row, 5);
  }
});
