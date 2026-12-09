import { asc, eq, sql } from "drizzle-orm";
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
      jumlahArmada: sql<number>`(select count(*)::int from ${armada} a where a.kelompok_id = ${kelompokArmada.id})`,
      tonaseBulanIniKg: sql<number>`coalesce((
        select sum(t.berat_netto_kg) from ${transaksiTimbang} t
        join ${armada} a on a.id = t.armada_id
        where a.kelompok_id = ${kelompokArmada.id} and t.tanggal >= ${dari} and t.tanggal <= ${tanggalAcuan}
      ), 0)::int`,
    })
    .from(kelompokArmada)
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

export async function buatKelompok(input: Input) {
  const [{ maks }] = await db
    .select({ maks: sql<number>`coalesce(max(substring(${kelompokArmada.kode} from 'KLP-(\\d+)')::int), 0)::int` })
    .from(kelompokArmada);
  const kode = `KLP-${String(maks + 1).padStart(2, "0")}`;
  const [row] = await db.insert(kelompokArmada).values({ kode, ...input }).returning();
  return row;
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
