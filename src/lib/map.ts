// Bentuk peta beranda. Murni: hanya menghitung jalur SVG dari jumlah baris.
export const MAP = {
  /** Lebar kolom pangkal, jarak antarbaris, dan tinggi titik di baris (satuan SVG; 16 = 1rem). */
  trunk: 448,
  row: 112,
  dot: 20,
  /** Jarak antarjalur saat masih sejajar, dan jari-jari tikungan. */
  gap: 9,
  radius: 22,
} as const;

/** Tinggi tengah berkas jalur: sejajar baris tengah. */
export const trunkY = (rows: number): number => MAP.dot + (MAP.row * (rows - 1)) / 2;

/**
 * Satu jalur per baris: mendatar dari pangkal, berbelok 45°, lalu mendatar di
 * barisnya. Jalur terluar berbelok paling dulu supaya tidak ada yang bersilangan.
 */
export function branchPath(index: number, rows: number): string {
  const middle = (rows - 1) / 2;
  const from = trunkY(rows) + (index - middle) * MAP.gap;
  const to = MAP.dot + index * MAP.row;
  const rise = Math.abs(to - from);
  if (rise < 1) return `M0 ${from}H${MAP.trunk}`;

  const down = to > from ? 1 : -1;
  const end = MAP.trunk - MAP.radius - (middle - Math.abs(index - middle)) * MAP.gap;
  const start = end - rise;
  const r = Math.min(MAP.radius, rise / 2);
  const d = r * Math.SQRT1_2;
  const n = (value: number) => Number(value.toFixed(1));
  return [
    `M0 ${from}H${n(start - r)}`,
    `Q${n(start)} ${from} ${n(start + d)} ${n(from + down * d)}`,
    `L${n(end - d)} ${n(to - down * d)}`,
    `Q${n(end)} ${to} ${n(end + r)} ${to}`,
    `H${MAP.trunk}`,
  ].join('');
}
