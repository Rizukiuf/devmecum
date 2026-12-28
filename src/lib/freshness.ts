// Kemutakhiran halaman (rancangan §9). Semua tanggal diperlakukan sebagai
// tanggal kalender yang disimpan di tengah malam UTC, supaya tidak bergeser
// oleh zona waktu mesin yang menjalankan build.

/** Zona waktu proyek: tanggal "hari ini" mengikuti kalender penulisnya. */
const PROJECT_TIME_ZONE = 'Asia/Jakarta';

/**
 * Tanggal hari ini. Bisa dikunci lewat DEVMECUM_TODAY=YYYY-MM-DD agar build
 * untuk tes memberi hasil yang sama kapan pun dijalankan.
 */
export function today(): Date {
  const fixed = process.env.DEVMECUM_TODAY;
  if (fixed !== undefined && fixed !== '') {
    const date = parseCalendarDate(fixed);
    if (date === undefined) throw new Error(`DEVMECUM_TODAY harus berbentuk YYYY-MM-DD, bukan "${fixed}"`);
    return date;
  }
  // Locale en-CA menghasilkan bentuk YYYY-MM-DD.
  const calendarDay = new Intl.DateTimeFormat('en-CA', { timeZone: PROJECT_TIME_ZONE }).format(new Date());
  return new Date(`${calendarDay}T00:00:00Z`);
}

/**
 * Teks `YYYY-MM-DD` yang ada di kalender, sebagai Date tengah malam UTC.
 * `2026-02-31` ditolak: `new Date` akan menggesernya diam-diam ke 3 Maret.
 */
export function parseCalendarDate(text: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return undefined;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text ? date : undefined;
}

/** Menambah bulan; hari dijepit ke hari terakhir bulan tujuan (31 Agu + 6 bulan = 28 Feb). */
export function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const lastDayOfTarget = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDayOfTarget)));
}

/**
 * Umur verifikasi yang diizinkan. Ringkasan (bab 1) mendapat dua kali batas
 * domainnya karena isinya lebih stabil daripada bab mendalam (rancangan §9).
 */
export function reviewMonths(domainMonths: number, chapter: number | undefined): number {
  return chapter === 1 ? domainMonths * 2 : domainMonths;
}

/** Halaman usang bila `now` sudah melewati `lastVerified` + `months`. */
export function isStale(lastVerified: Date, months: number, now: Date): boolean {
  return now.getTime() > addMonths(lastVerified, months).getTime();
}

/** `14 November 2026` dalam bahasa `locale`, selalu dibaca sebagai UTC. */
export function formatDate(date: Date, locale = 'id'): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}
