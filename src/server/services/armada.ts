import { and, asc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, jenisKendaraan, kecamatan, kelompokArmada, transaksiTimbang } from "@/server/db/schema";
import { AppError, notFound } from "@/server/errors";
import { normalizeNoPol } from "@/lib/format";
import type { ArmadaInput, ArmadaQuery } from "@/server/validators";

const kolom = {
  id: armada.id,
  urutan: armada.urutan,
  noPol: armada.noPol,
  namaRute: armada.namaRute,
  kelurahanAsal: armada.kelurahanAsal,
  sopir: armada.sopir,
  alamatAsal: armada.alamatAsal,
  beratKosongKg: armada.beratKosongKg,
  status: armada.status,
  keterangan: armada.keterangan,
  perluVerifikasi: armada.perluVerifikasi,
  catatanVerifikasi: armada.catatanVerifikasi,
  kelompokId: armada.kelompokId,
  kelompokKode: kelompokArmada.kode,
  kelompokNama: kelompokArmada.nama,
  kecamatanId: armada.kecamatanId,
  kecamatanNama: kecamatan.nama,
  jenisId: armada.jenisId,
  jenisNama: jenisKendaraan.nama,
};
function dasar() {
  return db
    .select(kolom)
    .from(armada)
    .innerJoin(kelompokArmada, eq(armada.kelompokId, kelompokArmada.id))
    .leftJoin(kecamatan, eq(armada.kecamatanId, kecamatan.id))
    .leftJoin(jenisKendaraan, eq(armada.jenisId, jenisKendaraan.id));
}

export type ArmadaDetail = Awaited<ReturnType<typeof dasar>>[number];

const urutDefault = [asc(kelompokArmada.kode), asc(kecamatan.nama), asc(armada.urutan)];

export async function getArmada(id: string): Promise<ArmadaDetail> {
  const [row] = await dasar().where(eq(armada.id, id)).limit(1);
  if (!row) throw notFound("Armada");
  return row;
}

/** Loket: cocokkan nomor polisi (dinormalisasi). Bisa >1 hasil (plat ganda). */
export async function cariByPlat(plat: string): Promise<{ norm: string | null; hasil: ArmadaDetail[] }> {
  const norm = normalizeNoPol(plat);
  if (!norm) return { norm: null, hasil: [] };
  const rows = await dasar().where(eq(armada.noPolNorm, norm)).orderBy(...urutDefault);
  return { norm, hasil: rows };
}

/** Loket: pencarian alternatif (armada tanpa plat) berdasarkan nama rute / sopir / kelurahan / sebagian plat. */
export async function cariAlternatif(q: string, limit = 20): Promise<ArmadaDetail[]> {
  const kata = q.trim();
  if (kata.length < 2) return [];
  const like = `%${kata.replace(/[%_]/g, "\\$&")}%`;
  const norm = normalizeNoPol(kata);
  const kondisi: SQL[] = [
    ilike(armada.namaRute, like),
    ilike(armada.sopir, like),
    ilike(armada.kelurahanAsal, like),
    ilike(armada.noPol, like),
  ];
  if (norm) kondisi.push(ilike(armada.noPolNorm, `%${norm.replace(/[%_]/g, "\\$&")}%`));
  const rows = await dasar()
    .where(or(...kondisi))
    .orderBy(...urutDefault)
    .limit(limit);
  return rows;
}

function kondisiList(f: Pick<ArmadaQuery, "q" | "kelompokId" | "kecamatanId" | "status" | "verifikasi">): SQL | undefined {
  const c: (SQL | undefined)[] = [];
  if (f.kelompokId) c.push(eq(armada.kelompokId, f.kelompokId));
  if (f.kecamatanId) c.push(eq(armada.kecamatanId, f.kecamatanId));
  if (f.status) c.push(eq(armada.status, f.status));
  if (f.verifikasi) c.push(eq(armada.perluVerifikasi, true));
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, "\\$&")}%`;
    const norm = normalizeNoPol(f.q);
    c.push(
      or(
        ilike(armada.noPol, like),
        norm ? ilike(armada.noPolNorm, `%${norm.replace(/[%_]/g, "\\$&")}%`) : undefined,
        ilike(armada.sopir, like),
        ilike(armada.namaRute, like),
        ilike(armada.kelurahanAsal, like)
      )
    );
  }
  return and(...c);
}

export async function listArmada(f: ArmadaQuery) {
  const where = kondisiList(f);
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(armada).where(where);
  const items = await dasar()
    .where(where)
    .orderBy(...urutDefault)
    .limit(f.perPage)
    .offset((f.page - 1) * f.perPage);
  return { items: items, total, page: f.page, perPage: f.perPage };
}

export async function semuaArmadaUntukExport(f: Omit<ArmadaQuery, "page" | "perPage">) {
  return (await dasar().where(kondisiList(f)).orderBy(...urutDefault));
}

export async function ringkasanArmada() {
  const [r] = await db
    .select({
      total: sql<number>`count(*)::int`,
      aktif: sql<number>`count(*) filter (where ${armada.status} = 'AKTIF')::int`,
      perawatan: sql<number>`count(*) filter (where ${armada.status} = 'PERAWATAN')::int`,
      perluVerifikasi: sql<number>`count(*) filter (where ${armada.perluVerifikasi})::int`,
    })
    .from(armada);
  return r;
}

async function urutanBerikut(kelompokId: number, kecamatanId: number | null): Promise<number> {
  const [r] = await db
    .select({ maks: sql<number>`coalesce(max(${armada.urutan}), 0)::int` })
    .from(armada)
    .where(
      and(
        eq(armada.kelompokId, kelompokId),
        kecamatanId == null ? sql`${armada.kecamatanId} is null` : eq(armada.kecamatanId, kecamatanId)
      )
    );
  return r.maks + 1;
}

async function pastikanReferensi(input: ArmadaInput) {
  const [k] = await db.select({ id: kelompokArmada.id }).from(kelompokArmada).where(eq(kelompokArmada.id, input.kelompokId));
  if (!k) throw new AppError("VALIDASI", "Kelompok armada tidak ditemukan.", 400, { field: "kelompokId" });
  if (input.kecamatanId != null) {
    const [c] = await db.select({ id: kecamatan.id }).from(kecamatan).where(eq(kecamatan.id, input.kecamatanId));
    if (!c) throw new AppError("VALIDASI", "Kecamatan tidak ditemukan.", 400, { field: "kecamatanId" });
  }
  if (input.jenisId != null) {
    const [j] = await db.select({ id: jenisKendaraan.id }).from(jenisKendaraan).where(eq(jenisKendaraan.id, input.jenisId));
    if (!j) throw new AppError("VALIDASI", "Jenis kendaraan tidak ditemukan.", 400, { field: "jenisId" });
  }
}

export async function buatArmada(input: ArmadaInput) {
  await pastikanReferensi(input);
  const urutan = await urutanBerikut(input.kelompokId, input.kecamatanId);
  const [row] = await db
    .insert(armada)
    .values({
      kelompokId: input.kelompokId,
      kecamatanId: input.kecamatanId,
      jenisId: input.jenisId,
      urutan,
      noPol: input.noPol,
      noPolNorm: normalizeNoPol(input.noPol),
      namaRute: input.namaRute,
      kelurahanAsal: input.kelurahanAsal,
      sopir: input.sopir,
      alamatAsal: input.alamatAsal,
      beratKosongKg: input.beratKosongKg,
      status: input.status,
      keterangan: input.keterangan,
    })
    .returning({ id: armada.id });
  return getArmada(row.id);
}

export async function ubahArmada(id: string, input: ArmadaInput) {
  const lama = await getArmada(id);
  await pastikanReferensi(input);
  const pindah = lama.kelompokId !== input.kelompokId || (lama.kecamatanId ?? null) !== input.kecamatanId;
  const urutan = pindah ? await urutanBerikut(input.kelompokId, input.kecamatanId) : lama.urutan;
  await db
    .update(armada)
    .set({
      kelompokId: input.kelompokId,
      kecamatanId: input.kecamatanId,
      jenisId: input.jenisId,
      urutan,
      noPol: input.noPol,
      noPolNorm: normalizeNoPol(input.noPol),
      namaRute: input.namaRute,
      kelurahanAsal: input.kelurahanAsal,
      sopir: input.sopir,
      alamatAsal: input.alamatAsal,
      beratKosongKg: input.beratKosongKg,
      status: input.status,
      keterangan: input.keterangan,
      updatedAt: new Date(),
    })
    .where(eq(armada.id, id));
  return getArmada(id);
}

export async function ubahStatusArmada(id: string, status: "AKTIF" | "PERAWATAN") {
  await getArmada(id);
  await db.update(armada).set({ status, updatedAt: new Date() }).where(eq(armada.id, id));
  return getArmada(id);
}

/**
 * "Hapus" = nonaktifkan bila armada sudah punya transaksi (riwayat tidak boleh yatim);
 * bila belum pernah bertransaksi, baris benar-benar dihapus.
 */
/** Isi berat kosong (tara) armada yang belum terdata. Dipakai saat operator melengkapi data di Loket. */
export async function ubahBeratKosong(id: string, beratKosongKg: number, exec: Pick<typeof db, "update"> = db) {
  await exec.update(armada).set({ beratKosongKg, updatedAt: new Date() }).where(eq(armada.id, id));
}

export async function hapusArmada(id: string): Promise<{ mode: "DIHAPUS" | "DINONAKTIFKAN" }> {
  await getArmada(id);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(transaksiTimbang).where(eq(transaksiTimbang.armadaId, id));
  if (n > 0) {
    await db.update(armada).set({ status: "PERAWATAN", updatedAt: new Date() }).where(eq(armada.id, id));
    return { mode: "DINONAKTIFKAN" };
  }
  await db.delete(armada).where(eq(armada.id, id));
  return { mode: "DIHAPUS" };
}

export async function dataMaster() {
  const [kec, klp, jns] = await Promise.all([
    db.select().from(kecamatan).orderBy(asc(kecamatan.nama)),
    db.select().from(kelompokArmada).orderBy(asc(kelompokArmada.kode)),
    db.select().from(jenisKendaraan).orderBy(asc(jenisKendaraan.nama)),
  ]);
  return { kecamatan: kec, kelompok: klp, jenis: jns };
}

