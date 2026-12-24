# Menambah bahasa

Menambah bahasa tidak menuntut perubahan kode. Contoh di bawah memakai `ja`.

1. Tambahkan `ja: { label: '日本語', dir: 'ltr', published: false }` di `site.config.mjs`. Kodenya tag BCP 47 huruf kecil dan menjadi awalan alamat (`/ja/`). Bahasa yang ditulis dari kanan ke kiri memakai `dir: 'rtl'`.
2. Salin `src/content/i18n/en.json` menjadi `ja.json`, lalu terjemahkan nilainya. Kunci dan isian seperti `{{total}}` dibiarkan.
3. Tambahkan `translations.ja` di `src/data/domains.yaml` (`name`, `description`) dan pada setiap bab di `src/data/templates.yaml` (`title`).
4. Jalankan `pnpm test`. Tes melaporkan kunci, domain, atau bab yang belum diterjemahkan.
5. Terjemahkan isinya:
   - halaman: salin ke `src/content/docs/ja/` dengan path yang sama, mis. `ja/languages/python/index.mdx`;
   - data teknologi: `translations: { ja: { useCases: [...] } }` di berkas YAML-nya, dan `name` bila namanya memang berbeda;
   - roadmap: `translations.ja` di tingkat roadmap (`name`, `description`) dan di setiap tahap (`title`, `description`);
   - glosarium: `translations.ja` di setiap istilah (`description`, dan `term` bila namanya berbeda).
6. Ubah menjadi `published: true` bila isinya sudah layak tayang.

Yang belum diterjemahkan tetap tampil dalam bahasa Indonesia. Halaman seperti itu diberi keterangan oleh Starlight.

## Yang perlu diketahui

- Bahasa Indonesia adalah acuan struktur: terjemahan tanpa halaman asli ditolak `pnpm validate`.
- Bahasa dengan `published: false` hanya ikut build uji (`pnpm test:e2e`). Bahasa Inggris saat ini berstatus begitu.
- Alamat, ID, dan nilai seperti `arus-utama` atau `terbit` adalah kode internal yang sama di semua bahasa. Teks yang dibaca pengunjung hanya ada di kamus dan kolom `translations`.
- Teks baru di komponen selalu lewat `useI18n(Astro)` (`src/lib/i18n.ts`), begitu juga tautan internal, tanggal, dan angka.
- Pesan skrip dan validator tetap berbahasa Indonesia karena pembacanya pengelola proyek.
