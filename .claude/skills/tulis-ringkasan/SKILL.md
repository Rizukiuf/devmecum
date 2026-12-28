---
name: tulis-ringkasan
description: Gunakan saat diminta menulis atau memperbarui halaman Ringkasan (tingkat 1) untuk satu teknologi yang sudah terdaftar di src/data/tech/, misalnya "/tulis-ringkasan python". Argumen berupa slug teknologi.
---

# Menulis halaman Ringkasan

Argumen: `$ARGUMENTS` = slug teknologi (mis. `python`). Hasilnya `src/content/docs/<domain>/<slug>/index.mdx` berstatus `draf`. Skill ini **tidak pernah** menyetel `status: terbit` atau `factChecked`; itu tugas skill `verifikasi-halaman`.

Standar penulisan: `docs/panduan-menulis.md` §1–6. Nadanya santai dan natural (§2), bukan terjemahan dokumentasi. Urutan bagian tetap, tetapi panjang tiap bagian mengikuti topiknya.

## Langkah

1. **Siapkan.**
   - Pastikan `src/data/tech/<slug>.yaml` ada, lalu jalankan `pnpm validate`; harus tanpa galat.
   - Pastikan berada di cabang `konten/…`: cabang kelompok yang sedang dikerjakan, atau `konten/<slug>` baru dari `main`.
2. **Teliti.** Jalankan subagent `peneliti` dengan masukan slug itu. Tunggu catatan lengkapnya.
3. **Tulis.**
   - Salin `templates/ringkasan.mdx` ke `src/content/docs/<domain>/<slug>/index.mdx` (`<domain>` dari kolom `domain` di file data).
   - Ganti semua penanda `GANTI-…`: `title` = nama teknologi, `tech`, `techVersion` = seri yang dibahas dalam tanda kutip (`"3.15"`, bukan `"3.15.2"`; hapus barisnya bila topiknya tidak punya versi), `lastVerified` = tanggal hari ini, `sources` = minimal dua URL resmi dari catatan peneliti (survei atau statistik publik boleh ditambahkan untuk angka popularitas), `codeTested` tetap `false` sampai kodenya dijalankan.
   - Isi bagian-bagiannya dari catatan peneliti dengan kata-kata sendiri, lalu hapus semua komentar kerangka.
   - `pnpm content sources <slug>` menyalin tautan di bagian "Sumber resmi" ke `sources`; tambahkan sendiri URL lain yang dipakai di isi halaman.
   - **Setiap klaim faktual** (fitur, perilaku, angka, versi, tanggal, pemakai, perbandingan) harus bisa kamu tunjuk ke satu butir catatan peneliti yang ber-URL. Jangan menambah generalisasi sendiri seperti "sering dipakai" atau "mudah dipelajari" tanpa butirnya. Kalimat penjelas, analogi, pertanyaan pemancing, dan transisi bukan klaim; tulis bebas dan natural selama tidak menyelipkan fakta baru.
   - Hal yang ada di daftar "Tidak ditemukan sumber resmi" **tidak ditulis**.
   - Istilah lintas topik ditambahkan ke `src/data/glossary.yaml` (panduan §11), dan istilah dari topik lain ditandai `<Term id>` (panduan §7).
   - Biarkan `status: draf` dan jangan menambah `factChecked`.
4. **Perbarui data.** Bila catatan peneliti menunjukkan versi terbaru yang berbeda dari `latestVersion` di file data, perbarui nilai itu (dalam tanda kutip) dan samakan `techVersion` halaman bila seri-nya berganti.
5. **Sisir kalimat sendiri.** Sebelum memanggil pemeriksa, baca ulang dan perbaiki atau hapus:
   - generalisasi ("sering", "jarang", "umumnya", "perlu") dan sebab-akibat yang tidak ada di catatan peneliti;
   - angka yang satuannya bergeser saat diterjemahkan;
   - definisi yang mengikuti urutan kalimat sumber;
   - saran yang terbaca seperti fakta. Tulis sebagai ajakan: "Biasakan dulu dengan terminal", bukan "Git membutuhkan terminal";
   - klaim di `description`, yang juga ikut diperiksa.
6. **Validasi.** Jalankan `pnpm validate src/content/docs/<domain>/<slug>/index.mdx` sampai tanpa galat.
7. **Lanjut** ke skill `verifikasi-halaman` dengan slug yang sama.

Bila peneliti melaporkan terlalu banyak hal tak terpastikan sehingga sebuah bagian tidak bisa diisi jujur, tulis bagian itu sependek yang bisa dibuktikan. Bila bagian inti (Sekilas, Contoh minimal, Sumber resmi) tetap tidak bisa diisi, berhenti dan laporkan ke pemilik, jangan mengarang.

## Mode pembaruan

Bila `index.mdx` teknologi itu sudah ada (misalnya untuk memperbarui versi atau gaya bahasa), jangan menyalin templat di atasnya. Pakai halaman yang ada sebagai bahan: tulis ulang prosanya, kembalikan `status: draf`, hapus `factChecked` selagi menulis, lalu lanjut ke `verifikasi-halaman`. Fakta lama yang tidak ada di catatan peneliti yang baru tetap harus diperiksa ulang, jadi jangan dianggap aman.

## Mengerjakan banyak topik

- Satu sesi untuk satu PR (sekitar sepuluh topik). Mulai sesi baru untuk PR berikutnya supaya konteks tidak menumpuk.
- Kerjakan tiga atau empat topik sekaligus: `peneliti` dan `pemeriksa-fakta` berjalan paralel, penulisan dan uji kode tetap satu per satu.
- Prasyarat ditulis lebih dulu daripada topik yang membutuhkannya. `pnpm content todo [--template E]` menampilkan topik yang belum punya Ringkasan beserta prasyarat yang masih menunggu.
- Sesudah tiap topik, catat jumlah putaran dan klaim yang gagal di `.superpowers/sdd/`, supaya sesi yang terputus bisa dilanjutkan. Folder itu tidak masuk Git, jadi sesi lain (misalnya di cloud) tidak melihatnya.
- Sebagai commit terakhir di cabang kelompok, perbarui bagian "Status terkini" di rencana tahap yang aktif (`docs/superpowers/plans/`): jumlah topik, kelompok yang baru selesai, dan keputusan yang menunggu pemilik.
