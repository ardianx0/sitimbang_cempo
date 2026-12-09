import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, koreksiTransaksi, perangkatTimbang, transaksiTimbang } from "@/server/db/schema";
import { AppError, notFound } from "@/server/errors";
import { normalizeNoPol, tanggalWIB } from "@/lib/format";
import { getScaleAdapter, SimulatedAdapter } from "@/server/scale";
import { getArmada } from "./armada";
import { ambilNomorBerikut, pratinjauTiketBerikut } from "./tiket";
import { validasiNetto } from "./netto";
import { tandatanganiBacaan, verifikasiBacaan } from "./scale-token";
import type { TransaksiQuery } from "@/server/validators";

export type Pengguna = { userId: string; nama: string };

const adaKoreksi = sql<boolean>`exists (select 1 from ${koreksiTransaksi} k where k.transaksi_id = ${transaksiTimbang.id})`;

export const statusAudit = (terkoreksi: boolean) => (terkoreksi ? "TERKOREKSI" : "TERARSIP");

// ─── Perangkat & bacaan ───────────────────────────────────────────────────────

export async function getPerangkatUtama() {
  const [p] = await db.select().from(perangkatTimbang).orderBy(perangkatTimbang.kode).limit(1);
  return p ?? null;
}

/** Status efektif perangkat untuk UI: simulasi → Terhubung; disabled → status tersimpan di DB. */
export async function statusPerangkat() {
  const adapter = getScaleAdapter();
  const p = await getPerangkatUtama();
  const status = adapter.mode === "simulated" ? "TERHUBUNG" : (p?.status ?? "MENUNGGU_KONFIGURASI");
  return {
    mode: adapter.mode,
    simulasi: adapter.mode === "simulated",
    status,
    kode: p?.kode ?? "WB-PC-01",
    nama: p?.nama ?? "Jembatan Timbang Utama 01",
    protokol: adapter.mode === "simulated" ? adapter.protokol : (p?.protokol ?? null),
  };
}

async function ritaseBerikut(armadaId: string, tanggal: string, exec: Pick<typeof db, "select"> = db): Promise<number> {
  const [r] = await exec
    .select({ maks: sql<number>`coalesce(max(${transaksiTimbang.ritaseKe}), 0)::int` })
    .from(transaksiTimbang)
    .where(and(eq(transaksiTimbang.armadaId, armadaId), eq(transaksiTimbang.tanggal, tanggal)));
  return r.maks + 1;
}

export async function bacaTimbangan(armadaId: string) {
  const adapter = getScaleAdapter();
  if (adapter.mode === "disabled") {
    throw new AppError("TIMBANGAN_NONAKTIF", "Perangkat timbangan menunggu konfigurasi. Gunakan input manual.", 409);
  }
  const a = await getArmada(armadaId);
  const tanggal = tanggalWIB(new Date());
  const ritaseKe = await ritaseBerikut(armadaId, tanggal);
  const sim = adapter as SimulatedAdapter;
  const bacaan = sim.sampleReading(`${armadaId}|${tanggal}|${ritaseKe}`, a.beratKosongKg);
  const token = await tandatanganiBacaan({
    armadaId,
    tanggal,
    ritaseKe,
    beratNettoKg: bacaan.beratNettoKg,
    waktu: bacaan.waktu.toISOString(),
    mode: "simulated",
  });
  return {
    beratNettoKg: bacaan.beratNettoKg,
    waktu: bacaan.waktu.toISOString(),
    stabil: bacaan.stabil,
    ritaseKe,
    token,
    noTiketBerikut: await pratinjauTiketBerikut(tanggal),
    perangkat: await statusPerangkat(),
  };
}

// ─── Buat transaksi ───────────────────────────────────────────────────────────

export type BuatInput = {
  armadaId: string;
  sumber: "TIMBANGAN" | "MANUAL";
  beratNettoKg?: number;
  alasanManual?: string | null;
  bacaanToken?: string;
  konfirmasiPeringatan?: boolean;
};

export async function buatTransaksi(input: BuatInput, user: Pengguna) {
  const a = await getArmada(input.armadaId);
  const tanggal = tanggalWIB(new Date());

  let netto: number;
  let waktuPerangkat: Date;
  let perangkatId: string | null = null;
  let ritaseDiharapkan: number | null = null;

  if (input.sumber === "TIMBANGAN") {
    if (getScaleAdapter().mode === "disabled") {
      throw new AppError("TIMBANGAN_NONAKTIF", "Perangkat timbangan menunggu konfigurasi. Gunakan input manual.", 409);
    }
    const b = await verifikasiBacaan(input.bacaanToken ?? "");
    if (b.armadaId !== input.armadaId) throw new AppError("BACAAN_TIDAK_SESUAI", "Bacaan timbangan bukan untuk armada ini. Baca ulang data.", 409);
    if (b.tanggal !== tanggal) throw new AppError("BACAAN_KEDALUWARSA", "Bacaan timbangan berasal dari hari lain. Baca ulang data.", 409);
    netto = b.beratNettoKg;
    waktuPerangkat = new Date(b.waktu);
    ritaseDiharapkan = b.ritaseKe;
    perangkatId = (await getPerangkatUtama())?.id ?? null;
  } else {
    if (input.beratNettoKg === undefined) throw new AppError("VALIDASI", "Berat netto wajib diisi.", 400, { field: "beratNettoKg" });
    if (!input.alasanManual?.trim()) throw new AppError("VALIDASI", "Alasan pencatatan manual wajib diisi.", 400, { field: "alasanManual" });
    netto = input.beratNettoKg;
    waktuPerangkat = new Date();
  }

  const v = validasiNetto(netto, a.beratKosongKg);
  if (!v.ok) throw new AppError("VALIDASI", v.error, 400, { field: "beratNettoKg" });
  if (v.peringatan && !input.konfirmasiPeringatan) {
    throw new AppError("NETTO_TIDAK_WAJAR", v.peringatan, 409, { peringatan: v.peringatan });
  }

  return db.transaction(async (tx) => {
    // Serialisasi penomoran ritase per (armada, tanggal) → ritase_ke tidak ganda pada permintaan paralel.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${input.armadaId + "|" + tanggal}, 0))`);
    const ritaseKe = await ritaseBerikut(input.armadaId, tanggal, tx);
    if (ritaseDiharapkan !== null && ritaseDiharapkan !== ritaseKe) {
      throw new AppError("BACAAN_KEDALUWARSA", "Bacaan timbangan sudah dipakai atau kedaluwarsa. Baca ulang data.", 409);
    }
    const nomor = await ambilNomorBerikut(tx, tanggal);
    const [row] = await tx
      .insert(transaksiTimbang)
      .values({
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
        beratNettoKg: netto,
        beratKosongRefKg: a.beratKosongKg,
        sumber: input.sumber,
        alasanManual: input.sumber === "MANUAL" ? input.alasanManual!.trim() : null,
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
    .orderBy(desc(transaksiTimbang.tanggal), desc(transaksiTimbang.noTiket))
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
    .orderBy(desc(transaksiTimbang.tanggal), desc(transaksiTimbang.noTiket))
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
  user: Pengguna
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
