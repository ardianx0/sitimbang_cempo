import { dokumenPublik } from "@/lib/dokumen-publik";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { artikel } from "@/server/db/schema";

export const masukanArtikel = z.object({
  judul: z.string().trim().min(1).max(160),
  ringkasan: z.string().trim().min(1).max(350),
  isi: z.string().trim().min(1).max(50000),
  lampiran: z
    .enum(dokumenPublik.map((d) => d.file))
    .or(z.literal(""))
    .nullish()
    .transform((file) => file || null)
    .optional(),
  status: z.enum(["draf", "terbit"]),
});

export function daftarTerbit() {
  const { id, judul, ringkasan, lampiran, terbitPada } = artikel;
  return db
    .select({ id, judul, ringkasan, lampiran, terbitPada })
    .from(artikel)
    .where(isNotNull(terbitPada))
    .orderBy(desc(terbitPada), desc(id));
}

export async function bacaTerbit(id: number) {
  const [baris] = await db
    .select()
    .from(artikel)
    .where(and(eq(artikel.id, id), isNotNull(artikel.terbitPada)));
  return baris;
}

export async function simpanArtikel(
  id: number | null,
  data: z.infer<typeof masukanArtikel>,
) {
  const { status, ...teks } = data;
  const sekarang = new Date();
  if (id === null) {
    return db
      .insert(artikel)
      .values({ ...teks, terbitPada: status === "terbit" ? sekarang : null })
      .returning({ id: artikel.id });
  }
  return db
    .update(artikel)
    .set({
      ...teks,
      diperbarui: sekarang,
      terbitPada:
        status === "terbit"
          ? sql`coalesce(${artikel.terbitPada}, now())`
          : null,
    })
    .where(eq(artikel.id, id))
    .returning({ id: artikel.id });
}

export function hapusArtikel(id: number) {
  return db
    .delete(artikel)
    .where(eq(artikel.id, id))
    .returning({ id: artikel.id });
}
