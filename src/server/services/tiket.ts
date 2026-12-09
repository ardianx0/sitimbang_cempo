import { sql } from "drizzle-orm";
import { db, type DB } from "@/server/db/client";
import { tiketCounter } from "@/server/db/schema";
import { formatAuditId, formatNoTiket } from "@/lib/format";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

/**
 * Nomor urut harian ATOMIK:
 *   INSERT ... ON CONFLICT (tanggal) DO UPDATE SET terakhir = terakhir + 1 RETURNING terakhir
 * Harus dipanggil di dalam transaksi DB yang sama dengan insert transaksi_timbang
 * (baris counter terkunci sampai commit → tidak ada nomor ganda, dan rollback tidak menyisakan lubang).
 */
export async function ambilNomorBerikut(tx: Tx, tanggal: string) {
  const [row] = await tx
    .insert(tiketCounter)
    .values({ tanggal, terakhir: 1 })
    .onConflictDoUpdate({ target: tiketCounter.tanggal, set: { terakhir: sql`${tiketCounter.terakhir} + 1` } })
    .returning({ terakhir: tiketCounter.terakhir });
  return { urutan: row.terakhir, noTiket: formatNoTiket(tanggal, row.terakhir), auditId: formatAuditId(tanggal, row.terakhir) };
}

/** Pratinjau nomor tiket berikutnya (tidak mengubah counter; nomor final tetap ditetapkan saat simpan). */
export async function pratinjauTiketBerikut(tanggal: string): Promise<string> {
  const r = await db.execute(sql`SELECT terakhir FROM tiket_counter WHERE tanggal = ${tanggal}`);
  const terakhir = (r.rows[0] as { terakhir?: number } | undefined)?.terakhir ?? 0;
  return formatNoTiket(tanggal, terakhir + 1);
}
