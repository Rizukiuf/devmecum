# Panduan menulis Devmecum

Standar untuk setiap halaman, baik ditulis manusia maupun Claude Code. Yang mengikat adalah prinsip, struktur halaman, frontmatter, dan aturan sumber. Angka panjang dan jumlah butir hanya gambaran; isi mengikuti kebutuhan topiknya.

## 1. Prinsip

Delapan standar. Halaman yang melanggar salah satunya belum boleh terbit.

1. **Bahasa Indonesia yang santai dan natural**, seperti menjelaskan ke teman sesama pembelajar: rapi, tapi tidak kaku.
   - Benar: "Kalau tidak ada hasil, fungsi ini mengembalikan daftar kosong."
   - Salah: "Fungsi tersebut dikembalikan oleh sistem apabila hasil tidak diperoleh." (kaku) atau "Nah gaes, fungsinya bakal balikin list kosong." (terlalu gaul)
2. **Istilah teknis tetap Inggris**, dijelaskan saat pertama muncul.
3. **Satu gagasan per paragraf.** Paragraf yang membahas dua hal dipecah.
4. **Contoh kode utuh dan bisa dijalankan** apa adanya.
5. **Keunggulan dan kelemahan berimbang dan berkonteks.** Setiap butir menyebut pembanding atau kondisinya. Jumlahnya tidak harus sama, tapi halaman tanpa kelemahan belum jujur.
   - Benar: "Startup-nya lambat dibanding Go karena interpreter dimuat dulu."
   - Salah: "Python itu lambat." / "Mudah dipelajari." (bagi siapa? dibanding apa?)
6. **Setiap versi, tanggal, angka, dan klaim performa bersumber**, tidak dari ingatan, dengan tanggal akses bila angkanya bisa berubah.
   - Benar: "Rilis stabil terbaru 3.15.2 (python.org, per 15 November 2026)."
   - Salah: "Python dipakai jutaan developer."
7. **Tulisan orisinal.** Jangan menyalin atau memparafrase kalimat per kalimat dari dokumentasi resmi. Pahami, lalu tulis ulang dengan struktur dan contoh sendiri.
8. **Materi keamanan bersifat defensif**: cara melindungi, bukan cara menyerang.

## 2. Bahasa

**Nada.** Tulis seperti menjelaskan langsung ke teman yang sedang belajar: hangat, jelas, dan to the point. Mulai dari apa yang berguna buat pembaca, bukan dari definisi.

- Sapaan: "kamu". Hindari "Anda" dan "saya". "Kita" boleh bila menggambarkan langkah bersama ("sekarang kita coba jalankan"), bukan menggantikan subjek yang tak jelas.
- Pakai kata sehari-hari yang dipahami semua orang: "kalau", "biar", "cuma", "bisa", "lewat", "dipakai untuk". Hindari kata yang kaku di tulisan teknis: "apabila", "terdapat", "merupakan", "dapat", "hendaknya", "sehingga dapat dikatakan", "dalam rangka". Gaul seperti "gaes", "bro", atau "banget" berulang-ulang juga dihindari.
- Variasikan kalimat. Pertanyaan pendek yang memancing rasa ingin tahu ("Kenapa begitu?") dan kalimat yang sangat pendek boleh dipakai sesekali; tiga kalimat berturut-turut dengan pola yang sama terasa seperti dibaca robot.
- Kalimat aktif dan pendek. Satu kalimat, satu informasi.
- Jangan membuka halaman dengan "Python adalah bahasa pemrograman yang…" dan jangan meniru urutan kalimat sumber. Mulai dari situasi yang dikenal pembaca, lalu hubungkan ke faktanya.
- Analogi atau perumpamaan boleh, asal tidak membuat klaim faktual baru yang tak bersumber.
- Istilah Inggris ditulis apa adanya, tanpa cetak miring dan tanpa "di-" yang dipaksakan (tulis "deploy", bukan "mendeploy" berulang-ulang; "men-deploy" boleh sesekali).
- Istilah baru: jelaskan dalam satu kalimat saat pertama muncul di halaman, **dengan kata dan contohmu sendiri**. Jangan membawa definisi sumber dengan susunan kalimat yang sama; kalau kata aslinya penting, kutip pendek dengan tanda kutip dan sebutkan sumbernya.
- Hindari superlatif tak bersumber ("terbaik", "tercepat", "paling populer").
- Tanggal: "14 November 2026". Angka desimal memakai koma di prosa ("3,5"), titik di kode.

## 3. Halaman Ringkasan

Halaman `index.mdx` setiap teknologi. Mulai dari `templates/ringkasan.mdx`. **Urutan bagian tetap; panjang dan jumlah butir tidak.** Setiap teknologi berbeda: bahasa pemrograman besar butuh lebih banyak ruang daripada tool kecil. Kisaran umumnya 600–1.200 kata, tapi itu gambaran, bukan target. Informasi penting boleh masuk walau halaman jadi lebih panjang; bagian yang memang tipis untuk topik itu boleh pendek.

| Bagian | Isi |
|---|---|
| Sekilas | Apa itu, singkat (sekitar dua kalimat) |
| Kartu data | `<TechCard />`, tanpa teks tambahan |
| Untuk apa dan siapa pemakainya | Pekerjaan yang diselesaikan, pemakai nyata |
| Popularitas dan status | Angka bersumber dan bertanggal; masih aktif dikembangkan atau tidak |
| Keunggulan dan kelemahan | `<ProsCons>`, butir berkonteks |
| Kapan dipakai, kapan tidak | Dua daftar pendek |
| Contoh minimal | Kode atau perintah utuh beserta keluaran persis; lebih dari satu boleh bila perlu |
| Konsep kunci | Istilah yang perlu dikenal pemula, satu kalimat masing-masing |
| Prasyarat dan langkah berikutnya | Yang perlu dikuasai dulu, dan ke mana sesudahnya. Daftar "Lanjut ke" di akhir halaman muncul sendiri dari `requires` topik lain, jadi jangan disalin; tulis saran urutan dan alasannya |
| Alternatif | Alternatif yang relevan dan beda utamanya |
| Sumber resmi | Tautan sama dengan `sources` di frontmatter |

`pnpm validate` menolak tautan eksternal di halaman yang belum ada di `sources`.

Dua bagian menyesuaikan jenis topiknya:

- **Popularitas dan status.** Konsep dan standar jarang punya angka pemakaian. Tulis status standarnya atau tempat konsep itu dipakai; satu atau dua kalimat cukup.
- **Contoh minimal.** Utamakan kode kecil yang bisa dijalankan.
  - Konsep tanpa kode: satu contoh kasus konkret, perhitungan kecil, atau `<Diagram>`, dengan `codeTested: tidak-berlaku`.
  - Layanan cloud: emulator resmi atau perintah yang jalan tanpa akun. Kalau tidak ada, tampilkan konfigurasi atau perintahnya tanpa keluaran, dengan `codeTested: false`, dan beri tahu pembaca bila langkahnya bisa menimbulkan biaya.

## 4. Frontmatter

Skema lengkapnya ada di `src/lib/schemas.ts`; `pnpm validate` menolak yang salah.

```yaml
title: Fungsi, Closure, dan Decorator
description: Satu kalimat yang dipakai mesin pencari.
tech: python               # slug di src/data/tech/
chapter: 7                 # nomor bab di templat; 1 = Ringkasan
level: menengah            # dasar | menengah | lanjut | profesional | umum
status: draf               # draf | terbit
prerequisites: [python/variabel-tipe-data]
techVersion: "3.x"         # SELALU dalam tanda kutip; tidak ditulis bila topiknya tanpa versi
lastVerified: 2026-11-15
factChecked: 2026-11-15    # hanya untuk status terbit
sources: [https://docs.python.org/3/tutorial/controlflow.html]
codeTested: true           # true | false | tidak-berlaku
tags: [fungsi, closure]
```

- **Versi selalu dalam tanda kutip.** `3.10` tanpa kutip dibaca YAML sebagai angka `3.1`.
- **`techVersion` halaman adalah seri yang dibahas** (`"3.15"`, atau `"3.x"` bila halaman netral terhadap versi), bukan nomor rilis persis. Nomor rilis persis (`3.15.2`) hanya ada di `latestVersion` pada `src/data/tech/<slug>.yaml`; kalau berubah, sesuaikan `techVersion` hanya bila seri-nya ikut berganti. Kolom ini wajib hanya bila data teknologinya punya `latestVersion`.
- `index.mdx` wajib `chapter: 1` dan `level: umum`. Halaman bab berada di folder `NN-nama-bab/` dengan `NN` sama dengan `chapter`, dan `level` harus sama dengan level bab itu di `src/data/templates.yaml`.
- Status `terbit` mensyaratkan `factChecked` dan minimal satu sumber (Ringkasan: dua).
- **`factChecked` hanya diisi oleh skill `verifikasi-halaman`**, tidak pernah dengan tangan.
- `codeTested: false` boleh terbit; halaman menampilkan label "Belum diuji otomatis".
- `lastVerified` diperbarui setiap kali halaman dicocokkan ulang dengan versi terkini.

## 5. Sumber

Urutan keutamaan: (1) dokumentasi resmi, (2) catatan rilis dan changelog, (3) dokumen standar (RFC, spesifikasi), (4) kode sumber resmi. Blog, tutorial, dan forum bukan sumber untuk klaim faktual.

- Ringkasan: minimal dua sumber resmi (dokumentasi, situs resmi, catatan rilis, atau spesifikasi).
- **Angka popularitas dan penggunaan** boleh bersumber dari survei atau statistik publik yang bisa diperiksa (misalnya Stack Overflow Developer Survey, TIOBE, statistik registri paket). Tulis nama sumber dan tahun atau tanggalnya. Sumber seperti ini hanya untuk angka, bukan untuk klaim tentang cara kerja teknologinya.
- Perbandingan dengan alternatif memakai dokumentasi resmi kedua pihak. Kalau tidak ada sumber yang membandingkan, tulis perbedaan yang bisa dibuktikan masing-masing, atau lewati.
- Klaim yang tidak ditemukan sumber resminya **dihapus**, bukan dilunakkan.
- Hanya tautan `https`.

## 6. Contoh kode

- Utuh: bisa disalin, dijalankan, dan hasilnya sama dengan yang tertulis.
- Keluaran ditulis persis seperti hasil menjalankannya, bukan dikarang.
- Utamakan yang jalan di Windows, macOS, dan Linux; tanpa perintah khusus satu OS kecuali topiknya memang itu.
- Beri nama file dan sorot baris penting: ` ```python title="halo.py" {2} `.
- Tampilkan perubahan dengan blok `diff`, dan beberapa bahasa dengan `<Tabs>`.
- Jalankan sebelum menulis klaim tentang perilakunya (skill `verifikasi-halaman`).
- Kode dan keluarannya dibuktikan dengan menjalankannya, jadi tidak perlu sumber. Penjelasan di sekitarnya yang berisi fakta (misalnya "perintah ini ada sejak versi 3.12") tetap harus bersumber.

## 7. Komponen

Impor di MDX dengan `import X from '@components/X.astro';`.

```mdx
<TechCard />

<ProsCons>
<Fragment slot="keunggulan">

- Butir keunggulan.

</Fragment>
<Fragment slot="kelemahan">

- Butir kelemahan.

</Fragment>
</ProsCons>

<BestPractice>Praktik yang disarankan, satu atau dua kalimat.</BestPractice>

<VersionNote version="3.12">Perilaku yang baru ada sejak versi ini.</VersionNote>

Server menyimpan jawabannya di <Term id="cache">cache</Term>.

<Diagram title="Alur permintaan" code={`flowchart LR
  A[Klien] --> B[Server]`} />

:::note
Catatan netral.
:::

:::tip
Saran yang mempermudah.
:::

:::caution
Peringatan tentang hal yang bisa salah.
:::
```

- `TechCard`: sekali per Ringkasan; isinya dari file data, jangan diulang di teks.
- `VersionNote`: bungkus semua detail yang terikat versi supaya mudah dicari saat versi baru rilis. Konsep ditulis netral terhadap versi.
- `Diagram`: wajib `title` (dibaca pembaca layar). Hanya bila gambar menjelaskan mekanisme yang sulit dengan kata.
- `Term`: istilah dari topik lain yang belum dijelaskan di halaman itu, pada kemunculan pertamanya di dalam kalimat. Cukup yang benar-benar menolong pembaca, umumnya paling banyak tiga per halaman; jangan di judul, di "Konsep kunci", atau di dalam tautan. ID-nya ada di `src/data/glossary.yaml`.
- Jangan menulis blok kode ` ```mermaid `; itu tidak dirender.
- Pakai hanya komponen di bagian ini dan `Tabs`. Setiap halaman juga terbit sebagai Markdown (`/<halaman>.md`), dan komponen atau ekspresi `{…}` lain menggagalkan build. Komponen baru didaftarkan di `src/lib/markdown.ts` lewat PR aplikasi.

## 8. Rujukan antarhalaman

Rujukan selalu **ID**, bukan path atau URL: `python` (Ringkasan), `python/variabel-tipe-data` (halaman). Berlaku di `prerequisites`, `requires`, dan `alternatives`. ID diterjemahkan menjadi URL di satu tempat (`src/lib/ids.ts`), sehingga struktur folder bisa berubah tanpa memutus rujukan.

Tautan di dalam teks memakai path situs (`/languages/python/`); penjaga tautan saat build menolak yang mati.

## 9. Keamanan

Materi keamanan menjelaskan ancaman agar pembaca bisa bertahan: cara kerja, tanda-tandanya, dan pencegahannya. Tidak memuat contoh serangan yang siap dipakai terhadap sistem nyata, kode eksploitasi, atau cara menghindari deteksi.

## 10. Roadmap

Satu berkas `src/data/roadmaps/<id>.yaml` per tujuan belajar. Contoh yang memuat semua jenis butir: `src/data/roadmaps/uji-rute.yaml`.

- `need: wajib` hanya untuk yang tidak bisa dilewati. Sisanya `opsional`, atau `pilih` bila cukup satu dari beberapa.
- Setiap prasyarat (`requires`) harus sudah muncul sebelumnya di roadmap itu atau di pendahulunya (`after`). Butir `pilih` di pendahulu tidak dihitung, karena pembaca hanya mengambil salah satunya.
- Judul tahap berupa ajakan ("Simpan data"), dan penjelasannya satu atau dua kalimat nasihat tanpa klaim yang butuh sumber. Keterangan tiap topik diambil dari butir pertama `useCases` teknologinya.

## 11. Glosarium

Semua istilah ada di `src/data/glossary.yaml`, urut `id`.

- Yang masuk: istilah yang muncul di lebih dari satu topik atau sering ditemui pembaca di luar Devmecum. Perintah, kata kunci, dan nama berkas milik satu alat cukup di "Konsep kunci" halamannya.
- Penjelasannya satu atau dua kalimat, diambil dari "Konsep kunci" halaman yang sudah lolos pemeriksaan fakta. Klaim baru harus diperiksa ke sumber resmi dulu.
- `tech` menyebut teknologi yang menjelaskannya, paling relevan lebih dulu; warna titiknya mengikuti yang pertama.
- Bila satu kata punya dua arti, beri keterangan di `term` ("Paket (jaringan)") atau jelaskan keduanya.
