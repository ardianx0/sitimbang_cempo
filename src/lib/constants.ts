export const BERAT_NETTO_MAX_KG = 60_000;
export const BERAT_NETTO_MIN_KG = 1;
/** Di bawah nilai ini netto dianggap janggal (peringatan, bukan blokir). */
export const NETTO_PERINGATAN_MIN_KG = 50;
/** Netto > pengali × berat kosong acuan dianggap di luar kewajaran jenis kendaraan. */
export const NETTO_PERINGATAN_PENGALI_KOSONG = 3;
/** Batas peringatan bila berat kosong acuan tidak diketahui. */
export const NETTO_PERINGATAN_TANPA_ACUAN_KG = 20_000;

export const SESSION_COOKIE_NAME = "sitimbang_neon_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari
export const SESSION_SHORT_SECONDS = 60 * 60 * 8; // 8 jam bila tanpa "Ingat sesi saya"
export const RATE_LIMIT_MAX = 10; // percobaan login gagal per window
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 menit
export const APP_TIMEZONE = "Asia/Jakarta";
export const PER_PAGE_OPTIONS = [10, 25, 50] as const;
export const SIMULASI_TOKEN_TTL_SECONDS = 10 * 60;
