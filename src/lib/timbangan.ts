/**
 * Utilitas timbangan sisi klien (murni, bisa dites): parser data RS232 + pengaturan per-komputer.
 * Koneksi serial memakai Web Serial API di browser (Chrome/Edge); lihat components/TimbanganProvider.tsx.
 */
export type Bacaan = { kg: number; stabil: boolean; at: number; mentah: string };

export type PengaturanTimbangan = {
  /** serial = timbangan RS232 sungguhan · simulasi = data contoh (demo tanpa perangkat) */
  mode: "serial" | "simulasi";
  baudRate: number;
  dataBits: 7 | 8;
  stopBits: 1 | 2;
  parity: "none" | "even" | "odd";
  flowControl: "none" | "hardware";
  /** Regex opsional; grup tangkap pertama = angka berat. Kosong = deteksi otomatis. */
  polaKustom: string;
  autoConnect: boolean;
  /** Keterangan bawaan saat berat diinput manual (timbangan tidak terhubung). */
  keteranganManual: string;
};

export const PENGATURAN_BAWAAN: PengaturanTimbangan = {
  mode: "serial",
  baudRate: 9600,
  dataBits: 8,
  stopBits: 1,
  parity: "none",
  flowControl: "none",
  polaKustom: "",
  autoConnect: true,
  keteranganManual: "Perangkat bermasalah",
};

export const BAUD_RATES = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200];
const KUNCI = "sitimbang.timbangan.v1";

export function muatPengaturan(): PengaturanTimbangan {
  if (typeof window === "undefined") return PENGATURAN_BAWAAN;
  try {
    const raw = window.localStorage.getItem(KUNCI);
    return raw ? { ...PENGATURAN_BAWAAN, ...JSON.parse(raw) } : PENGATURAN_BAWAAN;
  } catch {
    return PENGATURAN_BAWAAN;
  }
}
export function simpanPengaturan(p: PengaturanTimbangan) {
  try {
    window.localStorage.setItem(KUNCI, JSON.stringify(p));
  } catch {
    /* penyimpanan penuh/diblokir: pengaturan tetap berlaku selama sesi */
  }
}

/**
 * Mengurai satu baris dari indikator timbangan menjadi berat dalam kg.
 * Mendukung format umum, mis. "ST,GS,+0012340kg", "WT:001234 kg", "  1234 kg", "US,GS,  1234.5kg".
 * Penanda "US"/"M"/"?" = belum stabil. Satuan gram dikonversi ke kg. Mengembalikan null bila tak ada angka.
 */
export function parseTimbangan(mentah: string, polaKustom = ""): { kg: number; stabil: boolean } | null {
  const baris = mentah.replace(/[\x00-\x1f\x7f]/g, " ").trim();
  if (!baris) return null;
  const tidakStabil = /(^|[\s,;:])(US|MOTION|M)([\s,;:]|$)/i.test(baris) || baris.includes("?");

  let angka: string | undefined;
  if (polaKustom) {
    try {
      const m = new RegExp(polaKustom).exec(baris);
      angka = m ? (m[1] ?? m[0]) : undefined;
    } catch {
      /* pola tidak valid → jatuh ke deteksi otomatis */
    }
  }
  if (!angka) angka = baris.match(/[-+]?\d[\d.,]*/)?.[0];
  if (!angka) return null;

  let n = angka.replace(/\s/g, "");
  if (n.includes(".") && n.includes(",")) n = n.replace(/,/g, "");
  else n = n.replace(",", ".");
  let nilai = Number(n);
  if (!Number.isFinite(nilai)) return null;
  if (/\d\s*g\b/i.test(baris) && !/kg/i.test(baris)) nilai = nilai / 1000;
  return { kg: Math.round(nilai), stabil: !tidakStabil };
}

/** Bacaan dianggap basi bila tidak ada data baru dalam rentang ini. */
export const BACAAN_BASI_MS = 3000;
