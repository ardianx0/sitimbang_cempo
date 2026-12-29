import { and, asc, between, countDistinct, eq, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, kelompokArmada, transaksiTimbang } from "@/server/db/schema";
import { AppError, notFound } from "@/server/errors";
import { awalBulan, hariIniWIB } from "@/lib/format";

type Input = { nama: string; keterangan: string | null; tipe: "KELURAHAN" | "INSTANSI" | "UMUM"; aktif: boolean };

/** Daftar kelompok + jumlah armada + tonase bulan berjalan (dihitung nyata dari transaksi, WIB). */
export async function listKelompok(tanggalAcuan = hariIniWIB()) {
  const dari = awalBulan(tanggalAcuan);
  const rows = await db
    .select({
      id: kelompokArmada.id,
      kode: kelompokArmada.kode,
      nama: kelompokArmada.nama,
      keterangan: kelompokArmada.keterangan,
      tipe: kelompokArmada.tipe,
      aktif: kelompokArmada.aktif,
      jumlahArmada: countDistinct(armada.id),
      tonaseBulanIniKg: sql<number>`coalesce(sum(${transaksiTimbang.beratNettoKg}), 0)`.mapWith(Number),
    })
    .from(kelompokArmada)
    .leftJoin(armada, eq(armada.kelompokId, kelompokArmada.id))
    // Batasi tanggal di JOIN agar kelompok tanpa transaksi tetap muncul.
    .leftJoin(
      transaksiTimbang,
      and(eq(transaksiTimbang.armadaId, armada.id), between(transaksiTimbang.tanggal, dari, tanggalAcuan)),
    )
    .groupBy(kelompokArmada.id)
    .orderBy(asc(kelompokArmada.kode));
  return {
    items: rows,
    ringkasan: {
      totalKelompok: rows.length,
      totalUnit: rows.reduce((s, r) => s + r.jumlahArmada, 0),
      totalTonaseKg: rows.reduce((s, r) => s + r.tonaseBulanIniKg, 0),
    },
  };
}

export async function buatKelompok(input: Input, id?: number) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('kode_kelompok_armada'))`);
    const [{ maks }] = await tx
      .select({ maks: sql<number>`coalesce(max(substring(${kelompokArmada.kode} from 'KLP-(\\d+)')::int), 0)::int` })
      .from(kelompokArmada);
    const kode = `KLP-${String(maks + 1).padStart(2, "0")}`;
    const [row] = await tx.insert(kelompokArmada).values({ kode, ...input, id }).returning();
    return row;
  });
}

export async function ubahKelompok(id: number, input: Input) {
  const [row] = await db.update(kelompokArmada).set(input).where(eq(kelompokArmada.id, id)).returning();
  if (!row) throw notFound("Kelompok armada");
  return row;
}

export async function getKelompok(id: number) {
  const [row] = await db.select().from(kelompokArmada).where(eq(kelompokArmada.id, id));
  if (!row) throw new AppError("TIDAK_DITEMUKAN", "Kelompok armada tidak ditemukan.", 404);
  return row;
}
