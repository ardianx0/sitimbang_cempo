import { dbPool } from "@/server/db/client";
import cadangan from "../../../seed/pin-kawasan.json";

export type PinKawasan = (typeof cadangan)[number];

export async function daftarPin(): Promise<PinKawasan[]> {
  try {
    const { rows } = await dbPool.query<PinKawasan>(
      "select id, x, y, nama, ikon, isi, hasil from public.sitimbang_pin_kawasan order by id"
    );
    if (rows.length === cadangan.length) return rows;
  } catch {
    console.warn("Data pin Neon tidak tersedia. Menggunakan data cadangan.");
  }
  return cadangan;
}
