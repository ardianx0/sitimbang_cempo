import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { tujuanSampah } from "@/server/db/schema";
import { AppError, notFound } from "@/server/errors";

const nama = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .transform((s) => s.replace(/\s+/g, " "))
  .refine(
    (s) => s.toLowerCase() !== "belum tercatat",
    "Nama ini digunakan untuk transaksi lama.",
  );
const rincian = z.object({
  nama,
  keterangan: z
    .string()
    .trim()
    .max(120)
    .transform((s) => s || null),
});
const kode = z.string().min(1).max(64);
export const perubahanTujuan = z.discriminatedUnion("aksi", [
  rincian.extend({ aksi: z.literal("tambah") }),
  rincian.extend({ aksi: z.literal("edit"), kode }),
  z.object({ aksi: z.literal("status"), kode, aktif: z.boolean() }),
]);

export function daftarTujuan(semua = false) {
  return db
    .select()
    .from(tujuanSampah)
    .where(semua ? undefined : eq(tujuanSampah.aktif, true))
    .orderBy(tujuanSampah.urutan);
}

export async function kelolaTujuan(input: z.infer<typeof perubahanTujuan>, id?: string) {
  return db.transaction(async (tx) => {
    const t = tujuanSampah;
    // Cegah dua admin menonaktifkan dua tujuan terakhir bersamaan.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('master_tujuan_sampah'))`,
    );
    if (input.aksi === "status") {
      if (!input.aktif) {
        const aktif = await tx
          .select({ kode: t.kode })
          .from(t)
          .where(eq(t.aktif, true));
        if (!aktif.some((x) => x.kode !== input.kode))
          throw new AppError("VALIDASI", "Minimal satu tujuan harus aktif.");
      }
      const [row] = await tx
        .update(t)
        .set({ aktif: input.aktif })
        .where(eq(t.kode, input.kode))
        .returning();
      if (!row) throw notFound("Tujuan");
      return row;
    }
    const [sama] = await tx
      .select({ kode: t.kode })
      .from(t)
      .where(sql`lower(${t.nama}) = lower(${input.nama})`);
    if (sama && (input.aksi === "tambah" || sama.kode !== input.kode)) {
      throw new AppError(
        "DUPLIKAT",
        "Nama tujuan sudah digunakan. Periksa juga daftar nonaktif.",
        409,
      );
    }
    const data = { nama: input.nama, keterangan: input.keterangan };
    if (input.aksi === "tambah") {
      const [row] = await tx
        .insert(t)
        .values({ ...data, kode: id ?? crypto.randomUUID() })
        .returning();
      return row;
    }
    const [row] = await tx
      .update(t)
      .set(data)
      .where(eq(t.kode, input.kode))
      .returning();
    if (!row) throw notFound("Tujuan");
    return row;
  });
}
