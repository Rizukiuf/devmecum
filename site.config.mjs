// Satu-satunya tempat untuk alamat situs, info repositori, dan daftar bahasa.
// Pindah domain, menutup repo, atau menambah bahasa cukup dimulai dari berkas ini.
export default {
  url: 'https://devmecum.stellify.workers.dev',
  title: 'Devmecum',
  tagline: 'Buku panduan teknologi IT berbahasa Indonesia',
  // Bahasa bawaan tampil tanpa awalan alamat; bahasa lain di /<kode>/.
  // `published: false`: bahasa hanya ikut build uji (DEVMECUM_FIXTURES=1), tidak tayang.
  // Langkah menambah bahasa: docs/menambah-bahasa.md.
  defaultLocale: 'id',
  locales: {
    id: { label: 'Bahasa Indonesia', dir: 'ltr', published: true },
    en: { label: 'English', dir: 'ltr', published: false },
  },
  repo: {
    owner: 'Rizukiuf',
    name: 'devmecum',
    branch: 'main',
    // false mematikan tautan "Sunting halaman" dan "Lapor kesalahan".
    public: true,
  },
};
