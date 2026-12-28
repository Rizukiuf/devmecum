# Devmecum

Buku panduan teknologi IT berbahasa Indonesia, berbentuk situs web statis. Devmecum memetakan bahasa pemrograman, framework, tools, dan disiplin IT, lalu mendalaminya bertahap dari ringkasan sampai tingkat profesional. Setiap halaman mencantumkan sumber resmi, versi yang dibahas, dan tanggal verifikasinya.

Situsnya tayang di <https://devmecum.stellify.workers.dev>. Kerangka aplikasi (M1) dan katalog 440 teknologi (M2) sudah selesai. Di M3, 164 topik sudah punya halaman Ringkasan, dan roadmap, glosarium, serta `llms.txt` sudah tayang. Sisa topiknya menunggu keputusan berikutnya. Rancangan dan rencana pelaksanaannya ada di:

- [Rancangan](docs/superpowers/specs/2026-11-14-buku-panduan-teknologi-design.md)
- [Rencana per tahap](docs/superpowers/plans/)
- [Panduan menulis](docs/panduan-menulis.md), [rubrik adopsi](docs/rubrik-adopsi.md), dan [cara menambah bahasa](docs/menambah-bahasa.md)

## Menjalankan di komputer sendiri

Butuh Node 26 dan pnpm 10.

```
pnpm install
pnpm dev       # server pengembangan di http://localhost:4321
pnpm build     # build produksi ke dist/
pnpm check     # pemeriksaan tipe
pnpm test      # tes unit
pnpm validate  # validasi konten dan data
```

Perkakas katalog:

```
pnpm new-tech <slug> …        # kerangka YAML teknologi baru
pnpm versions [slug] --write  # cocokkan versi dengan registri resmi
pnpm links [berkas]           # periksa tautan eksternal
pnpm metrics                  # ambil angka popularitas (dijalankan saat deploy)
```

## Lisensi

- Kode aplikasi: [MIT](LICENSE).
- Konten di `src/content/` dan `src/data/`: [CC BY-SA 4.0](LICENSE-CONTENT).
