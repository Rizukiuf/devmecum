/**
 * Tanda halaman berisi kisi kartu, dipasang di <head> dan dibaca `src/styles/katalog.css`.
 * Karena ada di <head>, lebar isi sudah benar sejak halaman pertama digambar.
 */
export const WIDE_LAYOUT_HEAD: { tag: 'meta'; attrs: Record<string, string> }[] = [
  { tag: 'meta', attrs: { name: 'dm-layout', content: 'wide' } },
];
