---
name: daftar-teknologi
description: Gunakan saat diminta menambahkan teknologi baru ke katalog Devmecum (tingkat 0) atau menyegarkan versi entri yang sudah ada, misalnya "/daftar-teknologi bun-test turso". Argumen berupa nama atau slug teknologi.
---

# Mendaftarkan teknologi ke katalog

Argumen: `$ARGUMENTS` = satu atau beberapa nama/slug. Hasilnya satu berkas `src/data/tech/<slug>.yaml` per teknologi. Skill ini tidak menulis halaman; itu pekerjaan `tulis-ringkasan`.

Bahan: skema `techSchema` di `src/lib/schemas.ts`, `docs/rubrik-adopsi.md` untuk `adoption` dan `trend`, dan entri lama sejenis di `src/data/tech/` sebagai contoh bentuk (jangan menyalin angkanya).

## 1. Tentukan entri

- Layak masuk: masih dipakai industri atau penting untuk belajar, **dan** punya dokumentasi resmi. Konsep cukup punya rujukan otoritatif. Bila tidak layak, jangan daftarkan; laporkan sebabnya.
- Pastikan belum ada, juga dengan nama lain: cari di `src/data/tech/` (alat Grep, pola `^name:`).
- **Dipisah** bila tiap bagian punya dokumentasi dan rilis sendiri (Svelte, SvelteKit). **Disatukan** bila konsepnya selalu dibahas bersama (TDD dan BDD).
- **Slug** bahasa Inggris, huruf kecil dan tanda hubung, tidak berawalan `uji-`. Slug menjadi alamat permanen.
- **Domain** dari `src/data/domains.yaml`. **Templat** mengikuti `type`: `language` A; `framework`, `library` B; `tool`, `platform` C; `database` D; `concept`, `standard` E. Pengecualian yang ada: HTML, CSS, Web API memakai B dan WebAssembly memakai A, karena dipakai langsung seperti framework atau bahasa.
- Cabang `konten/<topik>` dari `main`.

## 2. Buat kerangka

```
pnpm new-tech <slug> --name "<Nama>" --domain <id> --type <type> --template <A-E>
```

## 3. Isi dari sumber resmi

Buka situs, dokumentasi, registri, atau repo resminya. Isi berkas dalam satu suntingan; hook memang melaporkan galat selama kerangka baru separuh terisi. **Fakta yang tidak ditemukan sumbernya tidak ditulis:** hapus baris kolom opsionalnya. Bila `website` atau `docs` sendiri tidak jelas, jangan daftarkan.

| Kolom | Aturan |
|---|---|
| `website`, `docs` | URL https resmi; `docs` ke dokumentasinya bila terpisah. Konsep: badan standar, spesifikasi, atau panduan yang diakui (IETF, W3C, ISO, NIST, OWASP, ACM CS2023); bukan Wikipedia, blog, atau kursus. Pengecualian: halaman resmi pencipta istilahnya |
| `creator`, `firstRelease` | Hanya bila sumber resmi menyebutnya, dengan `# sumber: <URL>` di baris yang sama |
| `license` | Pengenal SPDX; hapus barisnya bila tidak jelas |
| `versionSource` | Lihat langkah 4. Konsep, layanan cloud, dan bahasa yang versinya ditetapkan badan standar umumnya tidak memakainya |
| `metrics` | `github: { repo }` dan/atau `downloads: { registry, name }`, dilihat langsung di halamannya |
| `requires`, `alternatives` | Hanya slug yang sudah terdaftar (yang lain galat), tanpa lingkaran `requires`. Prasyarat yang jelas wajib diisi |
| `adoption`, `trend` | Menurut rubrik, dengan bukti dan URL sebagai komentar di baris yang sama. Angka hanya dari halaman yang dibuka di sesi ini |
| `tags`, `useCases` | Beberapa kata kunci huruf kecil; 2–4 frasa pendek berbahasa Indonesia |

`surveys` diisi terpisah, jangan ditambahkan.

## 4. Versi

1. Pilih `versionSource`: utamakan registri paket resmi (`npm`, `pypi`, `crates`, `maven` dengan `name`); selain itu `github` dengan `repo`.
   - `github` tanpa `tagPattern` hanya bila `/releases/latest` menunjuk rilis stabil produk itu sendiri dan tag-nya berbentuk `v1.2.3`.
   - `tagPattern` dicocokkan penuh terhadap nama tag. Tiap komponen angka punya grup sendiri, dalam kutip tunggal: `'^v(\d+)_(\d+)_(\d+)$'`. Lihat dulu nama tag aslinya.
2. Tulis `latestVersion: "0"` sebagai penanda, lalu `pnpm versions <slug…> --write`. Jangan menulis angka versi dengan tangan.
3. **Cocokkan hasilnya dengan halaman rilis resmi.** Alat hanya tahu versi yang tertinggi, bukan yang benar: waspadai versi satu komponen, versi paket lain di monorepo, dan seri lama. Bila salah, perbaiki sumbernya, kembalikan ke `"0"`, lalu ulangi.
4. Bila `gagal`: `404` atau pola tidak cocok berarti sumbernya salah, perbaiki. `403`, `429`, `5xx`, atau kehabisan waktu berarti gangguan sementara; ulangi sekali, lalu laporkan sebagai tertunda.
5. Bila tidak ada sumber versi yang benar, hapus `versionSource` dan `latestVersion`, lalu laporkan.

**Menyegarkan entri lama:** `pnpm versions <slug> --write`, lalu cocokkan seperti butir 3.

## 5. Periksa dan commit

1. `pnpm validate` tanpa galat dan peringatan.
2. Sisa kerangka lolos validasi, jadi cari sendiri dengan alat Grep di berkas baru: `^latestVersion: "0"|GANTI|^#`. Harus kosong.
3. `pnpm links src/data/tech/<slug>.yaml …`: perbaiki yang `mati` dan `pindah`. Untuk `tak-pasti` (situs memblokir bot), buka tautannya sekali.
4. Commit hanya berkas yang dibuat: `docs: daftarkan <nama>`. Jangan push kecuali diminta.
5. Laporkan tabel `slug | versi (sumber) | adoption | trend | bukti`, serta entri yang ditolak, tertunda, atau tanpa pemantau versi beserta sebabnya.
