import type { Tujuan } from "@/lib/tujuan";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, koreksiTransaksi, perangkatTimbang, transaksiTimbang, tujuanSampah } from "@/server/db/schema";
import { AppError, notFound } from "@/server/errors";
import { normalizeNoPol, tanggalWIB } from "@/lib/format";
import { getArmada, ubahBeratKosong } from "./armada";
import { ambilNomorBerikut, pratinjauTiketBerikut } from "./tiket";
import { validasiNetto } from "./netto";
import type { TransaksiQuery } from "@/server/validators";

export type Pengguna = { userId: string; nama: string };

const adaKoreksi = sql<boolean>`exists (select 1 from ${koreksiTransaksi} k where k.transaksi_id = ${transaksiTimbang.id})`;

export const statusAudit = (terkoreksi: boolean) => (terkoreksi ? "TERKOREKSI" : "TERARSIP");

// ─── Perangkat ────────────────────────────────────────────────────────────────

export async function getPerangkatUtama() {
  const [p] = await db.select().from(perangkatTimbang).orderBy(perangkatTimbang.kode).limit(1);
  return p ?? null;
}

/** Info perangkat (master). Status koneksi RS232 hidup di browser operator (Web Serial), bukan di server. */
export async function infoPerangkat() {
  const p = await getPerangkatUtama();
  return { kode: p?.kode ?? "WB-PC-01", nama: p?.nama ?? "Jembatan Timbang Utama 01", protokol: "RS232 (Serial)" };
}

async function ritaseBerikut(armadaId: string, tanggal: string, exec: Pick<typeof db, "select"> = db): Promise<number> {
  const [r] = await exec
    .select({ maks: sql<number>`coalesce(max(${transaksiTimbang.ritaseKe}), 0)::int` })
    .from(transaksiTimbang)
    .where(and(eq(transaksiTimbang.armadaId, armadaId), eq(transaksiTimbang.tanggal, tanggal)));
  return r.maks + 1;
}

/** Info ritase berikut + pratinjau nomor tiket untuk armada terpilih (dipakai Loket). */
export async function pratinjauLoket(armadaId: string) {
  const tanggal = tanggalWIB(new Date());
  return { tanggal, ritaseKe: await ritaseBerikut(armadaId, tanggal), noTiketBerikut: await pratinjauTiketBerikut(tanggal) };
}

// ─── Buat transaksi ───────────────────────────────────────────────────────────

export type BuatInput = {
  tujuan: Tujuan;
  armadaId: string;
  sumber: "TIMBANGAN" | "MANUAL";
  beratKotorKg: number;
  keterangan?: string | null;
  beratKosongKg?: number;
  simpanBeratKosong?: boolean;
  konfirmasiPeringatan?: boolean;
};

/**
 * Netto = berat kotor (bruto, mentah dari timbangan) − berat kosong (tara) dari data kendaraan.
 * Tanpa berat kosong → error TARA_KOSONG (409); klien meminta operator mengisinya lalu mengirim ulang.
 */
export async function buatTransaksi(input: BuatInput, user: Pengguna, lokal?: {id:string; waktu:Date; tiket:string}) {
  const a = await getArmada(input.armadaId);
  const waktuPerangkat = lokal?.waktu ?? new Date();
  const tanggal = tanggalWIB(waktuPerangkat);

  if (input.sumber === "MANUAL" && (input.keterangan ?? "").trim().length < 3) {
    throw new AppError("VALIDASI", "Keterangan input manual wajib diisi.", 400, { field: "keterangan" });
  }
  const tara = a.beratKosongKg ?? input.beratKosongKg ?? null;
  if (tara === null) {
    throw new AppError("TARA_KOSONG", "Berat kosong kendaraan ini belum terdata. Masukkan berat kosong untuk menghitung berat netto.", 409);
  }
  const netto = input.beratKotorKg - tara;
  if (netto <= 0) {
    throw new AppError(
      "VALIDASI",
      `Berat kotor (${input.beratKotorKg.toLocaleString("id-ID")} kg) harus lebih besar dari berat kosong (${tara.toLocaleString("id-ID")} kg).`,
      400,
      { field: "beratKotorKg" }
    );
  }
  const v = validasiNetto(netto, tara);
  if (!v.ok) throw new AppError("VALIDASI", v.error, 400, { field: "beratKotorKg" });
  if (v.peringatan && !input.konfirmasiPeringatan) {
    throw new AppError("NETTO_TIDAK_WAJAR", v.peringatan, 409, { peringatan: v.peringatan });
  }
  const perangkatId = input.sumber === "TIMBANGAN" ? ((await getPerangkatUtama())?.id ?? null) : null;

  return db.transaction(async (tx) => {
    // Tahan status dan nama tujuan sampai tiket selesai disimpan.
    const [tujuan] = await tx.select({ nama: tujuanSampah.nama }).from(tujuanSampah)
      .where(and(eq(tujuanSampah.kode, input.tujuan), eq(tujuanSampah.aktif, true))).for("share");
    if (!tujuan) throw new AppError("TUJUAN_NONAKTIF", "Tujuan tidak tersedia. Pilih tujuan lain.", 409, { field: "tujuan" });
    // Serialisasi penomoran ritase per (armada, tanggal) → ritase_ke tidak ganda pada permintaan paralel.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${input.armadaId + "|" + tanggal}, 0))`);
    const ritaseKe = await ritaseBerikut(input.armadaId, tanggal, tx);
    const nomor = lokal ? {noTiket: lokal.tiket, auditId: "AUD-"+lokal.id} : await ambilNomorBerikut(tx, tanggal);
    if (a.beratKosongKg === null && input.simpanBeratKosong !== false) {
      await ubahBeratKosong(a.id, tara, tx);
    }
    const [row] = await tx
      .insert(transaksiTimbang)
      .values({
        id: lokal?.id,
        noTiket: nomor.noTiket,
        auditId: nomor.auditId,
        tanggal,
        ritaseKe,
        armadaId: a.id,
        noPol: a.noPol,
        sopir: a.sopir,
        kelompokNama: a.kelompokNama,
        kecamatanNama: a.kecamatanNama,
        kelurahanAsal: a.kelurahanAsal ?? a.namaRute,
        jenisNama: a.jenisNama,
        beratBrutoKg: input.beratKotorKg,
        beratTaraKg: tara,
        beratNettoKg: netto,
        beratKosongRefKg: tara,
        tujuan: input.tujuan,
        tujuanNama: tujuan.nama,
        sumber: input.sumber,
        alasanManual: input.sumber === "MANUAL" ? (input.keterangan ?? "").trim() : null,
        status: "TERSIMPAN",
        waktuPerangkat,
        perangkatId,
        operatorNama: user.nama,
        createdBy: user.userId,
      })
      .returning();
    return row;
  });
}

// ─── Daftar / filter ──────────────────────────────────────────────────────────

function kondisi(f: Partial<TransaksiQuery>): SQL | undefined {
  const c: (SQL | undefined)[] = [];
  if (f.tanggal) c.push(eq(transaksiTimbang.tanggal, f.tanggal));
  if (f.dari) c.push(gte(transaksiTimbang.tanggal, f.dari));
  if (f.sampai) c.push(lte(transaksiTimbang.tanggal, f.sampai));
  if (f.kecamatan) c.push(eq(transaksiTimbang.kecamatanNama, f.kecamatan));
  if (f.kelompokId)
    c.push(sql`exists (select 1 from ${armada} a where a.id = ${transaksiTimbang.armadaId} and a.kelompok_id = ${f.kelompokId})`);
  if (f.status) c.push(eq(transaksiTimbang.status, f.status));
  if (f.sumber) c.push(eq(transaksiTimbang.sumber, f.sumber));
  if (f.catatan === "KOREKSI") c.push(adaKoreksi);
  if (f.catatan === "ASLI") c.push(sql`not ${adaKoreksi}`);
  if (f.q) {
    const esc = (s: string) => s.replace(/[%_]/g, "\\$&");
    const norm = normalizeNoPol(f.q);
    c.push(
      or(
        ilike(transaksiTimbang.noTiket, `%${esc(f.q)}%`),
        ilike(transaksiTimbang.noPol, `%${esc(f.q)}%`),
        norm ? sql`replace(upper(${transaksiTimbang.noPol}), ' ', '') like ${"%" + esc(norm) + "%"}` : undefined,
        ilike(transaksiTimbang.operatorNama, `%${esc(f.q)}%`)
      )
    );
  }
  return and(...c);
}

export async function listTransaksi(f: TransaksiQuery) {
  const where = kondisi(f);
  const [ringkas] = await db
    .select({
      totalRitase: sql<number>`count(*)::int`,
      totalNettoKg: sql<number>`coalesce(sum(${transaksiTimbang.beratNettoKg}), 0)::bigint`.mapWith(Number),
      jumlahTerkoreksi: sql<number>`count(*) filter (where ${adaKoreksi})::int`,
    })
    .from(transaksiTimbang)
    .where(where);
  const items = await db
    .select({ t: transaksiTimbang, terkoreksi: adaKoreksi })
    .from(transaksiTimbang)
    .where(where)
    .orderBy(desc(transaksiTimbang.tanggal), desc(sql`coalesce(${transaksiTimbang.waktuPerangkat}, ${transaksiTimbang.waktuServer})`), desc(transaksiTimbang.noTiket))
    .limit(f.perPage)
    .offset((f.page - 1) * f.perPage);
  return {
    items: items.map((r) => ({ ...r.t, terkoreksi: r.terkoreksi, statusAudit: statusAudit(r.terkoreksi) })),
    total: ringkas.totalRitase,
    page: f.page,
    perPage: f.perPage,
    ringkasan: ringkas,
  };
}

export async function semuaTransaksiUntukExport(f: Partial<TransaksiQuery>) {
  const rows = await db
    .select({ t: transaksiTimbang, terkoreksi: adaKoreksi })
    .from(transaksiTimbang)
    .where(kondisi(f))
    .orderBy(desc(transaksiTimbang.tanggal), desc(sql`coalesce(${transaksiTimbang.waktuPerangkat}, ${transaksiTimbang.waktuServer})`), desc(transaksiTimbang.noTiket))
    .limit(50_000);
  return rows.map((r) => ({ ...r.t, terkoreksi: r.terkoreksi, statusAudit: statusAudit(r.terkoreksi) }));
}

// ─── Detail & koreksi ─────────────────────────────────────────────────────────

export async function getDetail(id: string) {
  const [row] = await db
    .select({ t: transaksiTimbang, perangkatKode: perangkatTimbang.kode, perangkatNama: perangkatTimbang.nama })
    .from(transaksiTimbang)
    .leftJoin(perangkatTimbang, eq(transaksiTimbang.perangkatId, perangkatTimbang.id))
    .where(eq(transaksiTimbang.id, id))
    .limit(1);
  if (!row) throw notFound("Transaksi");
  const koreksi = await db.select().from(koreksiTransaksi).where(eq(koreksiTransaksi.transaksiId, id)).orderBy(desc(koreksiTransaksi.waktu));
  return {
    ...row.t,
    perangkatKode: row.perangkatKode,
    perangkatNama: row.perangkatNama,
    koreksi,
    terkoreksi: koreksi.length > 0,
    statusAudit: statusAudit(koreksi.length > 0),
  };
}

/** Koreksi netto: ubah berat_netto_kg + tulis jejak audit dalam SATU transaksi DB. Transaksi tidak pernah dihapus. */
export async function koreksiNetto(
  id: string,
  input: { beratBaruKg: number; alasan: string; konfirmasiPeringatan?: boolean },
  user: Pengguna,
  lokal?: {id:string; waktu:Date}
) {
  await db.transaction(async (tx) => {
    const [t] = await tx.select().from(transaksiTimbang).where(eq(transaksiTimbang.id, id)).for("update");
    if (!t) throw notFound("Transaksi");
    if (t.beratNettoKg === input.beratBaruKg)
      throw new AppError("TIDAK_BERUBAH", "Berat netto baru sama dengan berat saat ini.", 400, { field: "beratBaruKg" });
    const v = validasiNetto(input.beratBaruKg, t.beratKosongRefKg);
    if (!v.ok) throw new AppError("VALIDASI", v.error, 400, { field: "beratBaruKg" });
    if (v.peringatan && !input.konfirmasiPeringatan) throw new AppError("NETTO_TIDAK_WAJAR", v.peringatan, 409, { peringatan: v.peringatan });
    await tx.insert(koreksiTransaksi).values({
      id: lokal?.id, waktu: lokal?.waktu,
      transaksiId: id,
      beratLamaKg: t.beratNettoKg,
      beratBaruKg: input.beratBaruKg,
      alasan: input.alasan,
      dikoreksiOleh: user.nama,
    });
    await tx.update(transaksiTimbang).set({ beratNettoKg: input.beratBaruKg }).where(eq(transaksiTimbang.id, id));
  });
  return getDetail(id);
}
