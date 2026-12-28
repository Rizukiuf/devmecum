# Devmecum M3 — Ringkasan dan arah belajar

> **Status:** disetujui pemilik 24 Desember 2026. Gelombang 0–2 dan Task 6–9 selesai 28 Desember 2026 (PR #42–#69). Berikutnya menunggu keputusan K2.

**Tujuan:** setiap topik punya halaman Ringkasan, dan pembaca tahu harus mulai dari mana.

## Status terkini (28 Desember 2026)

Baca bagian ini sebelum melanjutkan M3. Setiap PR M3 memperbaruinya sebagai commit terakhirnya.

- **Konten:** 164 dari 440 teknologi punya Ringkasan, semuanya `terbit`. Gelombang 0–2 tuntas: tidak ada lagi topik `arus-utama` (beserta prasyaratnya) yang belum punya Ringkasan. Sisanya 111 topik konsep (gelombang 3) dan 165 topik lain (gelombang 4).
- **Aplikasi:** Task 6–9 selesai (PR #50–#55).
- **Situs:** build produksi 191 halaman; Lighthouse 100 di semua kategori.

**Menunggu pemilik:**

1. **K2:** lanjut ke gelombang 3–4, atau mulai M4 (pendalaman Python) dulu. Laporan waktu dan kuota gelombang 2 (Task 4) belum disusun.
2. **Halaman Ollama:** `genai/ollama` terbit dengan satu kalimat hasil uji penulis ("model ini menjawab merah, biru, dan ungu") yang dinilai pemeriksa `tidak bisa diperiksa`. Menurut skill `verifikasi-halaman`, itu butuh persetujuan pemilik. Pilihannya: setujui, hapus kalimatnya, atau tampilkan sebagai blok keluaran uji.
3. **Task 1:** tinjauan pemilik atas keempat halaman percobaan belum tercatat.

**Cara melanjutkan satu kelompok konten:**

- Cabang `konten/<kelompok>` dari `main`, sekitar sepuluh topik, prasyarat lebih dulu. Topik yang belum punya Ringkasan adalah teknologi di `src/data/tech/` yang belum punya `src/content/docs/<domain>/<slug>/index.mdx`.
- Tiap topik lewat skill `tulis-ringkasan` lalu `verifikasi-halaman`.
- Sebelum PR: `pnpm check`, `pnpm test`, `pnpm test:e2e`, `pnpm validate`, `pnpm build`, dan `pnpm links` untuk halaman baru. Tautan yang pindah diperbarui ke alamat barunya. Push dan merge hanya dengan izin pemilik.
- Uji contoh kode yang berat (image Docker, venv besar, unduhan model) dijalankan di cloud: sesi Claude Code di cloud, GitHub Codespaces, atau GitHub Actions, bergantian sesuai kebutuhan. Penyimpanan komputer pemilik terbatas.

**Perapian yang tertunda** (dari tinjauan kode 28 Desember; PR aplikasi tersendiri, bukan PR konten):

- `validateProject` di `src/lib/validate.ts` (sekitar 330 baris) dipecah per bagian. Rumus ID halaman yang ditulis tiga kali dipindah ke `src/lib/ids.ts`, dan pemeriksaan `adoption`/`trend` dipindah ke loop teknologi.
- Jenis masalah `warning` tidak pernah dibuat; cabangnya di `validate.ts`, `hook-io.ts`, dan `validate-content.mjs` bisa dihapus.
- Satu pembantu untuk cek `DEVMECUM_FIXTURES` (sekarang di `data.ts`, `locales.ts`, `schemas.ts`), satu validasi tanggal kalender (`schemas.ts`, `metrics.ts`), dan satu sumber daftar registri unduhan.
- `check-links.mjs` dan `check-versions.mjs` memakai `parseArgs` seperti `new-tech.mjs`.
- Gaya `RoadmapStop` ditulis dua kali (`lanjut.css`, `roadmap.css`); cukup satu kelas bersama.
- Opsional: gabungkan `AdoptionBadge`, `TrendBadge`, dan `StageBadge`; `extractTermIds` melewati blok kode seperti `extractLinks`.
- Alat bantu lokal di `.superpowers/sdd/2026-12-24-m3-ringkasan/alat/` (tidak di Git) dijadikan `scripts/*.mjs` yang menerima argumen, menggantikan versi bash, Python, dan PowerShell-nya.

**Rancangan:** `docs/superpowers/specs/2026-11-14-buku-panduan-teknologi-design.md` §5.5, §6, §7 (baris M3), §9, §12.

M3 punya dua jalur yang bisa berjalan bersamaan: **konten** (439 halaman Ringkasan) dan **aplikasi** (roadmap, glosarium, `llms.txt`).

## Titik awal

- 440 teknologi terdaftar; hanya Python yang punya Ringkasan.
- Jalur `tulis-ringkasan` → `verifikasi-halaman` baru teruji pada satu topik. Python butuh sekitar 9 menit dan tiga putaran pemeriksaan pada percobaan pertama, lalu 7,5 menit dan dua putaran pada penulisan ulang.
- Jalur itu belum pernah dipakai untuk templat B, C, D, dan E. Templat E (konsep) adalah yang terbanyak: 149 topik.

## Keputusan

| # | Keputusan | Alasan |
|---|---|---|
| K1 | Topik dikerjakan per gelombang (tabel di bawah), bukan per domain | Topik yang menjadi prasyarat banyak topik lain berguna paling awal, dan roadmap langsung punya isi |
| K2 | Berhenti sejenak sesudah gelombang 2, lalu pilih: lanjut ke gelombang 3–4, atau mulai M4 (pendalaman Python) dulu | Saat itu 161 topik terpenting sudah selesai. Sisanya topik yang lebih jarang dicari |
| K3 | Pemilik meninjau keempat halaman percobaan. Sesudah itu cukup contoh acak, sekitar satu dari sepuluh | Rancangan §10. Pemeriksa fakta tetap berjalan untuk setiap halaman |
| K4 | Batas "perlu ditinjau" untuk Ringkasan menjadi dua kali batas domainnya: 12 bulan, dan 6 bulan untuk domain yang cepat berubah. Bab mendalam tetap 6 dan 3 bulan | Dengan batas sekarang, 440 halaman berarti sekitar 87 pemeriksaan ulang per bulan; dengan usulan ini sekitar 43. Nomor versi di kartu data sudah dipantau terpisah |
| K5 | "Mulai dari sini" dan daftar roadmap menjadi satu halaman, `/roadmaps/` | Keduanya menjawab pertanyaan yang sama: "saya ingin jadi apa?" |
| K6 | Istilah glosarium ditandai penulis dengan `<Term id="…">`, bukan ditautkan otomatis | Penautan otomatis mudah salah sasaran, misalnya "Go" atau "port" |
| K7 | Menyetujui rencana ini berarti menyetujui pemakaian subagent `peneliti` dan `pemeriksa-fakta` untuk tiap topik. Modelnya biasanya Sonnet high; gelombang 0 memakai Opus high, sejak PR 1a Opus medium, sejak gelombang 2 kelompok kedua Opus low, diatur di `.claude/agents/` | Keduanya bagian dari skill, dan pemeriksa fakta memang harus bekerja di konteks terpisah |

## Jalur konten

| Gelombang | Isi | Topik |
|---|---|---|
| 0 Percobaan | Satu topik per templat yang belum teruji: `react` (B), `git` (C), `sqlite` (D), `http` (E) | 4 |
| 1 Akar | Topik yang menjadi prasyarat minimal lima topik lain, beserta prasyaratnya | 39 |
| 2 Arus utama | Semua topik beradopsi `arus-utama` yang tersisa, beserta prasyaratnya | 117 |
| 3 Konsep | Sisa templat E | 114 |
| 4 Sisanya | Bahasa, framework, tool, dan database lain | 165 |

Hasil ukur gelombang 0 (Opus high; hanya waktu dan token subagent):

| Topik | Riset | Pemeriksaan | Total | Hasil |
|---|---|---|---|---|
| SQLite | 76 ribu token | 2 putaran | 165 ribu | terbit |
| HTTP | 82 ribu | 2 putaran | 168 ribu | terbit |
| React | 72 ribu | 3 putaran | 239 ribu | terbit |
| Git | 68 ribu | 4 putaran | 293 ribu | draf |

Riset memakan sekitar 3 menit dan satu putaran pemeriksaan 2–3 menit, dan beberapa topik bisa berjalan bersamaan. Rata-ratanya sekitar 215 ribu token per topik, jadi gelombang 1 sekitar 8 juta token dan gelombang 2 sekitar 25 juta bila alurnya tidak berubah. Task 2 bertujuan menurunkannya; ukur lagi sesudah PR 1a.

### Task 1: Gelombang percobaan

Cabang `konten/ringkasan-0-percobaan`.

- [x] Kerjakan `git`, `sqlite`, `http`, lalu `react` lewat `/tulis-ringkasan` dan `/verifikasi-halaman`.
- [x] Catat per topik: waktu, jumlah putaran, klaim yang gagal beserta sebabnya, dan status `codeTested`.
- [ ] 👤 Pemilik meninjau akurasi dan gaya bahasa keempat halaman.

**Selesai bila** keempatnya terbit dan disetujui.

### Task 2: Perbaiki jalur dari hasil percobaan

Cabang `m3/perbaikan-jalur`. Ubah skill, agent, panduan, atau templat berdasarkan temuan Task 1. Yang sudah pasti perlu dijawab:

- [x] Bagian "Contoh minimal" dan "Popularitas dan status" untuk topik konsep: aturannya di panduan §3.
- [x] Contoh untuk layanan cloud yang butuh akun: emulator resmi, atau perintah tanpa keluaran dengan `codeTested: false`.
- [x] Putaran kedua dan ketiga memeriksa hanya kalimat yang berubah. Di gelombang 0, pemeriksa yang mengulang seluruh halaman menggagalkan kalimat yang sudah diloloskan putaran sebelumnya.
- [x] Banyak topik: satu sesi per PR, tiga atau empat topik bersamaan.
- [x] Tambahan dari temuan: `techVersion` tidak wajib untuk topik tanpa versi, dan validator menolak tautan yang belum ada di `sources`.

### Task 3: Gelombang 1 — akar

Satu PR per kelompok, sesuai urutan prasyarat:

| PR | Topik |
|---|---|
| 1a Fondasi | `how-computers-work`, `programming-paradigms`, `oop`, `operating-systems`, `computer-networks`, `tcp-ip`, `terminal-and-shell`, `json`, `linux`, `package-manager` |
| 1b Web dan bahasa | `html`, `css`, `javascript`, `web-api-dom`, `typescript`, `nodejs`, `rest-api-design`, `java`, `csharp`, `dotnet` |
| 1c Data dan AI | `sql`, `database-fundamentals`, `numpy`, `math-for-ml`, `machine-learning-fundamentals`, `deep-learning-fundamentals`, `transformer-architecture`, `how-llms-work`, `prompt-engineering`, `ai-agents` |
| 1d Rekayasa | `sdlc`, `testing-pyramid`, `information-security-fundamentals`, `cloud-concepts`, `docker`, `kubernetes`, `ci-cd`, `infrastructure-as-code`, `observability` |

Untuk setiap PR:

- [x] Semua halaman `terbit` dengan `HASIL: LOLOS`; yang tersangkut sesudah tiga putaran tetap `draf` dan dilaporkan.
- [x] `pnpm validate`, `pnpm links`, dan `pnpm build` bersih.
- [x] Istilah penting dikumpulkan untuk glosarium (Task 6).

Selesai: PR #45 (Git), #46 (1a), #47 (1b), #48 (1c), #49 (1d).

### Task 4: Gelombang 2 — arus utama

Sekitar sepuluh topik per PR, dikelompokkan per domain; prasyarat selalu masuk lebih dulu. Syarat tiap PR sama dengan Task 3.

- [x] Kelompok 2a–2l: PR #56, #58, #59, #60, #62–#69.
- [ ] Laporkan waktu dan kuota nyata, lalu pemilik memutuskan K2.

### Task 5: Gelombang 3 dan 4

Dikerjakan per domain dengan cara yang sama, bila K2 memilih lanjut.

## Jalur aplikasi

Setiap task satu PR beserta tesnya. Semua teks lewat `useI18n`, alamat berbahasa Inggris, dan Lighthouse tetap ≥ 95.

### Task 6: Glosarium

- [x] `src/data/glossary.yaml`: `id`, istilah, penjelasan satu–dua kalimat, teknologi terkait, `translations`.
- [x] Halaman `/glossary/` dan komponen `<Term id>` yang menautkan ke sana.
- [x] `pnpm validate` menolak `id` yang tidak dikenal atau ganda.
- [x] Isi awal dari gelombang 0 dan 1, lewat PR konten.

### Task 7: Roadmap dan "Mulai dari sini"

- [x] `src/data/roadmaps/<peran>.yaml`: tahap berurutan; tiap butir merujuk ID teknologi dan bertanda wajib, opsional, atau pilih salah satu. `after` menyebut roadmap pendahulu, sehingga isinya tidak diulang.
- [x] `/roadmaps/` untuk memilih tujuan, `/roadmaps/<peran>/` untuk jalurnya, memakai gaya "Peta jalur".
- [x] Topik tanpa Ringkasan tampil dengan tautan ke dokumentasi resminya, jadi roadmap berguna sejak awal.
- [x] `pnpm validate` menolak ID yang tidak terdaftar dan urutan yang melanggar `requires`.
- [x] Isi lewat PR konten. Lima peran pertama: pemula, frontend, backend, data analyst, AI/LLM engineer. Sebelas peran lain di rancangan §6 menyusul sesudah gelombang 2.
- [x] Beranda menautkan `/roadmaps/` sebagai pintu masuk utama.

### Task 8: Prasyarat dua arah dan batas tinjauan

- [x] Halaman Ringkasan menampilkan "Lanjut ke", dihitung dari kebalikan `requires`.
- [x] Batas "perlu ditinjau" sesuai K4, dengan rancangan §9 diperbarui.

### Task 9: Ramah AI

- [x] `/llms.txt` dibangkitkan dari halaman terbit.
- [x] Tombol "Salin sebagai Markdown" di halaman baca.

## Urutan

1. Task 1, lalu Task 2.
2. Task 3 bersamaan dengan Task 6, 7, dan 8.
3. Task 4 bersamaan dengan Task 9, lalu keputusan K2.

## Selesai bila

- Gelombang 0–2 terbit, dan keputusan K2 sudah diambil untuk sisanya.
- Lima roadmap, glosarium, dan `llms.txt` tayang.
- `pnpm validate` 0 galat, Lighthouse ≥ 95, dan jumlah file di bawah 15.000.

**Di luar M3:** bab mendalam (M4), halaman perbandingan (M5), serta materi karier. Materi karier belum punya tempat di struktur sekarang, jadi dirancang tersendiri.
