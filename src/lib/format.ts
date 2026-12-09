// Format angka dengan locale id-ID
export function formatBerat(kg: number | null | undefined): string {
  if (kg == null) return "—";
  return new Intl.NumberFormat("id-ID").format(kg) + " kg";
}

export function formatBeratTon(kg: number | null | undefined): string {
  if (kg == null) return "—";
  const ton = kg / 1000;
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(ton) + " ton";
}

export function formatAngka(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("id-ID").format(n);
}

// Format tanggal WIB
const TZ = "Asia/Jakarta";

export function formatTanggalWIB(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatWaktuWIB(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })
    .format(d)
    .replace(",", " ·") + " WIB";
}

export function formatJamWIB(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(d) + " WIB"
  );
}

export function formatTanggalPendek(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

// Tanggal hari ini di WIB sebagai string YYYY-MM-DD
export function hariIniWIB(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")?.value ?? "";
  const m = parts.find((p) => p.type === "month")?.value ?? "";
  const d = parts.find((p) => p.type === "day")?.value ?? "";
  return `${y}-${m}-${d}`;
}

// Format nomor tiket
export function formatNoTiket(tanggal: string, urutan: number): string {
  const tgl = tanggal.replace(/-/g, "");
  return `TKT-${tgl}-${String(urutan).padStart(4, "0")}`;
}

export function formatAuditId(tanggal: string, urutan: number): string {
  const tgl = tanggal.replace(/-/g, "");
  return `AUD-${tgl}-${String(urutan).padStart(4, "0")}`;
}

// Normalisasi nomor polisi
export function normalizeNoPol(noPol: string | null | undefined): string | null {
  if (!noPol) return null;
  return noPol.toUpperCase().replace(/[\s\-]/g, "");
}

// Nama bulan Indonesia
const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function namaBulan(bulan: number): string {
  return BULAN[bulan - 1] ?? "";
}

export function formatBulanTahun(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    month: "long",
    year: "numeric",
  }).format(d);
  return parts;
}

/** Tanggal pertama bulan dari string YYYY-MM-DD. */
export function awalBulan(tanggal: string): string {
  return tanggal.slice(0, 8) + "01";
}

/** Geser tanggal (YYYY-MM-DD) sebanyak n hari — murni aritmetika kalender, tanpa zona waktu. */
export function geserHari(tanggal: string, n: number): string {
  const [y, m, d] = tanggal.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Geser bulan: kembalikan tanggal 1 pada bulan (tanggal ± n). */
export function geserBulan(tanggal: string, n: number): string {
  const [y, m] = tanggal.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return dt.toISOString().slice(0, 10);
}

/** Tanggal terakhir bulan dari YYYY-MM-DD. */
export function akhirBulan(tanggal: string): string {
  const [y, m] = tanggal.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

/** YYYY-MM-DD → "30 Nov 2026" (tanpa konversi zona waktu). */
export function formatTanggalStr(tanggal: string | null | undefined): string {
  if (!tanggal) return "—";
  const [y, m, d] = tanggal.split("-").map(Number);
  const bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][m - 1];
  return `${d} ${bln} ${y}`;
}

export function formatTon(kg: number | null | undefined, digit = 1): string {
  if (kg == null) return "—";
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: digit, maximumFractionDigits: digit }).format(kg / 1000) + " ton";
}

export function formatPersen(n: number): string {
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n) + "%";
}

/** Tanggal WIB (YYYY-MM-DD) dari sebuah instan waktu. */
export function tanggalWIB(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")}`;
}
