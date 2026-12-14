/**
 * Data CONTOH untuk demo/pengembangan — TIDAK dijalankan otomatis. Semua baris ditandai operator "[DEMO] …".
 *   npm run db:seed:demo            → buat ±45 hari transaksi contoh
 *   npm run db:seed:demo -- --hapus → hapus semua data contoh
 */
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { and, eq, inArray, like, notInArray, sql } from "drizzle-orm";
import * as schema from "../src/server/db/schema";
import { formatAuditId, formatNoTiket, geserHari, hariIniWIB } from "../src/lib/format";

function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const DEMO = "[DEMO] Simulasi";
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!;
const pool = new Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
const db = drizzle(pool, { schema });

async function hapus() {
  const demo = await db.select({ id: schema.transaksiTimbang.id }).from(schema.transaksiTimbang).where(like(schema.transaksiTimbang.operatorNama, "[DEMO]%"));
  const ids = demo.map((d) => d.id);
  for (let i = 0; i < ids.length; i += 1000) {
    await db.delete(schema.koreksiTransaksi).where(inArray(schema.koreksiTransaksi.transaksiId, ids.slice(i, i + 1000)));
    await db.delete(schema.transaksiTimbang).where(inArray(schema.transaksiTimbang.id, ids.slice(i, i + 1000)));
  }
  const sisa = await db.selectDistinct({ t: schema.transaksiTimbang.tanggal }).from(schema.transaksiTimbang);
  await db.delete(schema.tiketCounter).where(sisa.length ? notInArray(schema.tiketCounter.tanggal, sisa.map((s) => s.t)) : sql`true`);
  console.log(`✓ ${ids.length} transaksi contoh dihapus`);
}

async function buat() {
  const ada = await db.select({ n: sql<number>`count(*)::int` }).from(schema.transaksiTimbang).where(like(schema.transaksiTimbang.operatorNama, "[DEMO]%"));
  if (ada[0].n > 0) return console.log("Data contoh sudah ada. Jalankan dengan --hapus dulu bila ingin membuat ulang.");
  const armadas = await db
    .select({ a: schema.armada, k: schema.kelompokArmada.nama, kec: schema.kecamatan.nama, j: schema.jenisKendaraan.nama })
    .from(schema.armada)
    .innerJoin(schema.kelompokArmada, eq(schema.armada.kelompokId, schema.kelompokArmada.id))
    .leftJoin(schema.kecamatan, eq(schema.armada.kecamatanId, schema.kecamatan.id))
    .leftJoin(schema.jenisKendaraan, eq(schema.armada.jenisId, schema.jenisKendaraan.id));
  const [perangkat] = await db.select().from(schema.perangkatTimbang).limit(1);
  const [admin] = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (!admin) throw new Error("Belum ada user. Jalankan npm run db:seed dulu.");
  const today = hariIniWIB();
  let total = 0;
  for (let h = 45; h >= 0; h--) {
    const tgl = geserHari(today, -h);
    const dow = new Date(tgl + "T12:00:00Z").getUTCDay();
    if (dow === 0) continue; // Minggu libur
    const dipilih = armadas.filter((x) => hashSeed(x.a.id + tgl) % 100 < 22);
    const baris: { ts: number; row: typeof schema.transaksiTimbang.$inferInsert }[] = [];
    for (const x of dipilih) {
      const jumlah = 1 + (hashSeed(x.a.id + tgl + "r") % 3);
      for (let r = 1; r <= jumlah; r++) {
        const jam = 6 + (hashSeed(x.a.id + tgl + r) % 9);
        const menit = hashSeed(tgl + x.a.id + r) % 60;
        const waktu = new Date(`${tgl}T${String(jam).padStart(2, "0")}:${String(menit).padStart(2, "0")}:00+07:00`);
        if (waktu.getTime() > Date.now()) continue;
        const base = x.a.beratKosongKg ?? 1500;
        const netto = Math.max(10, Math.round((base * (0.6 + (hashSeed(x.a.id + tgl + r + "n") % 1000) / 1000)) / 10) * 10);
        const manual = hashSeed(x.a.id + tgl + r + "m") % 25 === 0;
        baris.push({
          ts: waktu.getTime(),
          row: {
            noTiket: "", auditId: "", tanggal: tgl, ritaseKe: r, armadaId: x.a.id, noPol: x.a.noPol, sopir: x.a.sopir, kelompokNama: x.k, kecamatanNama: x.kec,
            kelurahanAsal: x.a.kelurahanAsal ?? x.a.namaRute, jenisNama: x.j, beratBrutoKg: netto + (x.a.beratKosongKg ?? 0), beratTaraKg: x.a.beratKosongKg, beratNettoKg: netto, beratKosongRefKg: x.a.beratKosongKg,
            sumber: manual ? "MANUAL" : "TIMBANGAN", alasanManual: manual ? "[DEMO] Indikator timbangan error" : null, status: "TERSIMPAN",
            waktuPerangkat: waktu, waktuServer: waktu, perangkatId: manual ? null : perangkat?.id, operatorNama: DEMO, createdBy: admin.id,
          },
        });
      }
    }
    baris.sort((a, b) => a.ts - b.ts);
    baris.forEach((b, i) => { b.row.noTiket = formatNoTiket(tgl, i + 1); b.row.auditId = formatAuditId(tgl, i + 1); });
    if (!baris.length) continue;
    for (let i = 0; i < baris.length; i += 500) await db.insert(schema.transaksiTimbang).values(baris.slice(i, i + 500).map((b) => b.row));
    await db.insert(schema.tiketCounter).values({ tanggal: tgl, terakhir: baris.length }).onConflictDoUpdate({ target: schema.tiketCounter.tanggal, set: { terakhir: baris.length } });
    total += baris.length;
  }
  // Beberapa koreksi contoh
  const sampel = await db.select().from(schema.transaksiTimbang).where(and(like(schema.transaksiTimbang.operatorNama, "[DEMO]%"), eq(schema.transaksiTimbang.sumber, "TIMBANGAN"))).limit(6);
  for (const t of sampel) {
    const baru = Math.round(t.beratNettoKg * 1.05);
    await db.insert(schema.koreksiTransaksi).values({ transaksiId: t.id, beratLamaKg: t.beratNettoKg, beratBaruKg: baru, alasan: "[DEMO] Penyesuaian setelah verifikasi", dikoreksiOleh: DEMO });
    await db.update(schema.transaksiTimbang).set({ beratNettoKg: baru }).where(eq(schema.transaksiTimbang.id, t.id));
  }
  console.log(`✓ ${total} transaksi contoh dibuat (46 hari terakhir, kecuali Minggu), ${sampel.length} koreksi contoh`);
}

(process.argv.includes("--hapus") ? hapus() : buat()).finally(() => pool.end());
