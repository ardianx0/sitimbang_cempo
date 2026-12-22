import { desc, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, koreksiTransaksi, transaksiTimbang } from "@/server/db/schema";
import { akhirBulan, awalBulan, geserBulan, geserHari, hariIniWIB } from "@/lib/format";
import { infoPerangkat } from "./transaksi";

export type Periode = "hari" | "7hari" | "bulan";

type Agregat = { nettoKg: number; ritase: number; kendaraan: number };

async function agregat(dari: string, sampai: string): Promise<Agregat> {
  const [r] = await db
    .select({
      nettoKg: sql<number>`coalesce(sum(${transaksiTimbang.beratNettoKg}), 0)::bigint`.mapWith(Number),
      ritase: sql<number>`count(*)::int`,
      kendaraan: sql<number>`count(distinct ${transaksiTimbang.armadaId})::int`,
    })
    .from(transaksiTimbang)
    .where(sql`${transaksiTimbang.tanggal} >= ${dari} and ${transaksiTimbang.tanggal} <= ${sampai}`);
  return r;
}

export function rentang(periode: Periode, hari: string) {
  if (periode === "hari") return { dari: hari, sampai: hari, pembDari: geserHari(hari, -1), pembSampai: geserHari(hari, -1) };
  if (periode === "7hari") return { dari: geserHari(hari, -6), sampai: hari, pembDari: geserHari(hari, -13), pembSampai: geserHari(hari, -7) };
  const dari = awalBulan(hari);
  const bulanLalu = geserBulan(hari, -1);
  const lamaHari = Number(hari.slice(8, 10));
  const akhirLalu = akhirBulan(bulanLalu);
  const pembSampai = Number(akhirLalu.slice(8, 10)) < lamaHari ? akhirLalu : bulanLalu.slice(0, 8) + String(lamaHari).padStart(2, "0");
  return { dari, sampai: hari, pembDari: bulanLalu, pembSampai };
}

export const persenPerubahan = (sekarang: number, lalu: number): number | null => (lalu > 0 ? ((sekarang - lalu) / lalu) * 100 : null);

export async function getTrenPublik(hari = hariIniWIB()) {
  // Tren 7 hari terakhir (berakhir di "hari"), hari tanpa data = 0
  const awal7 = geserHari(hari, -6);
  const per7 = await db
    .select({ tanggal: transaksiTimbang.tanggal, kg: sql<number>`sum(${transaksiTimbang.beratNettoKg})::bigint`.mapWith(Number) })
    .from(transaksiTimbang)
    .where(sql`${transaksiTimbang.tanggal} >= ${awal7} and ${transaksiTimbang.tanggal} <= ${hari}`)
    .groupBy(transaksiTimbang.tanggal);
  const peta7 = new Map(per7.map((x) => [x.tanggal, x.kg]));
  const tren7 = Array.from({ length: 7 }, (_, i) => {
    const t = geserHari(awal7, i);
    return { tanggal: t, kg: peta7.get(t) ?? 0 };
  });

  // Volume bulanan tahun berjalan (Jan .. bulan berjalan)
  const tahun = hari.slice(0, 4);
  const perBulan = await db
    .select({ bulan: sql<number>`extract(month from ${transaksiTimbang.tanggal})::int`, kg: sql<number>`sum(${transaksiTimbang.beratNettoKg})::bigint`.mapWith(Number) })
    .from(transaksiTimbang)
    .where(sql`${transaksiTimbang.tanggal} >= ${tahun + "-01-01"} and ${transaksiTimbang.tanggal} <= ${hari}`)
    .groupBy(sql`1`);
  const petaBulan = new Map(perBulan.map((x) => [x.bulan, x.kg]));
  const bulanBerjalan = Number(hari.slice(5, 7));
  const volumeBulanan = Array.from({ length: bulanBerjalan }, (_, i) => ({ bulan: i + 1, kg: petaBulan.get(i + 1) ?? 0 }));

  return { tren7, volumeBulanan, tahun };
}

export async function getAnalitik(periode: Periode = "hari", hari = hariIniWIB()) {
  const r = rentang(periode, hari);
  const awalBln = awalBulan(hari);
  const bulanLalu = geserBulan(hari, -1);
  const rLalu = rentang("bulan", hari);

  const [kini, lalu, bulanIni, bulanLaluAgg, totalArmada, jmlKelompok] = await Promise.all([
    agregat(r.dari, r.sampai),
    agregat(r.pembDari, r.pembSampai),
    agregat(awalBln, hari),
    agregat(rLalu.pembDari, rLalu.pembSampai),
    db.select({ n: sql<number>`count(*)::int` }).from(armada),
    db.execute(sql`select count(*)::int as n from kelompok_armada`),
  ]);

  const { tren7, volumeBulanan } = await getTrenPublik(hari);

  const rentangSql = sql`${transaksiTimbang.tanggal} >= ${r.dari} and ${transaksiTimbang.tanggal} <= ${r.sampai}`;
  const perKelompok = await db
    .select({ nama: sql<string>`coalesce(${transaksiTimbang.kelompokNama}, 'Tanpa Kelompok')`, kg: sql<number>`sum(${transaksiTimbang.beratNettoKg})::bigint`.mapWith(Number) })
    .from(transaksiTimbang)
    .where(rentangSql)
    .groupBy(sql`1`)
    .orderBy(desc(sql`2`));
  const perKecamatan = await db
    .select({ nama: sql<string>`coalesce(${transaksiTimbang.kecamatanNama}, 'Non-Kelurahan (Instansi/Umum)')`, kg: sql<number>`sum(${transaksiTimbang.beratNettoKg})::bigint`.mapWith(Number) })
    .from(transaksiTimbang)
    .where(rentangSql)
    .groupBy(sql`1`)
    .orderBy(desc(sql`2`));

  // Aktivitas per jam (WIB), kelompok per 2 jam
  const perJamRaw = await db
    .select({
      jam: sql<number>`extract(hour from ${transaksiTimbang.waktuPerangkat} at time zone 'Asia/Jakarta')::int`,
      n: sql<number>`count(*)::int`,
    })
    .from(transaksiTimbang)
    .where(rentangSql)
    .groupBy(sql`1`);
  const ember = new Map<number, number>();
  for (const x of perJamRaw) {
    const k = x.jam - (x.jam % 2);
    ember.set(k, (ember.get(k) ?? 0) + x.n);
  }
  const perJam = Array.from({ length: 9 }, (_, i) => 4 + i * 2).map((j) => ({ jam: j, n: ember.get(j) ?? 0 }));
  const puncak = [...perJam].sort((a, b) => b.n - a.n)[0];

  return {
    hari,
    periode,
    rentang: r,
    bulanLaluAcuan: bulanLalu,
    kartu: {
      nettoKg: kini.nettoKg,
      nettoPembandingKg: lalu.nettoKg,
      nettoPerubahanPersen: persenPerubahan(kini.nettoKg, lalu.nettoKg),
      ritase: kini.ritase,
      kendaraanBertransaksi: kini.kendaraan,
      rataRitasePerKendaraan: kini.kendaraan > 0 ? kini.ritase / kini.kendaraan : 0,
      totalArmada: totalArmada[0].n,
      totalKelompok: (jmlKelompok.rows[0] as { n: number }).n,
      bulanIniKg: bulanIni.nettoKg,
      bulanLaluKg: bulanLaluAgg.nettoKg,
      bulanPerubahanPersen: persenPerubahan(bulanIni.nettoKg, bulanLaluAgg.nettoKg),
    },
    tren7,
    rata7Kg: tren7.reduce((s, x) => s + x.kg, 0) / 7,
    volumeBulanan,
    perKelompok,
    perKecamatan,
    perJam,
    puncakJam: puncak && puncak.n > 0 ? puncak.jam : null,
  };
}

export async function getDashboard(periode: Periode = "hari", hari = hariIniWIB()) {
  const [analitik, perangkat] = await Promise.all([getAnalitik(periode, hari), infoPerangkat()]);

  // Kendaraan baru: ditambahkan setelah gelombang seed awal (> 1 jam sesudah baris tertua)
  const baru = await db
    .select({ noPol: armada.noPol, namaRute: armada.namaRute, sopir: armada.sopir, createdAt: armada.createdAt, kelompokId: armada.kelompokId })
    .from(armada)
    .where(sql`${armada.createdAt} > (select min(created_at) from armada) + interval '1 hour'`)
    .orderBy(desc(armada.createdAt))
    .limit(5);
  const kelompokRows = await db.execute(sql`select id, nama from kelompok_armada`);
  const namaKelompok = new Map((kelompokRows.rows as { id: number; nama: string }[]).map((k) => [k.id, k.nama]));

  // Aktivitas sistem terbaru: transaksi + koreksi
  const tx = await db
    .select({ noTiket: transaksiTimbang.noTiket, operator: transaksiTimbang.operatorNama, sumber: transaksiTimbang.sumber, waktu: transaksiTimbang.waktuServer })
    .from(transaksiTimbang)
    .orderBy(desc(transaksiTimbang.waktuServer))
    .limit(5);
  const kr = await db
    .select({ noTiket: transaksiTimbang.noTiket, oleh: koreksiTransaksi.dikoreksiOleh, waktu: koreksiTransaksi.waktu })
    .from(koreksiTransaksi)
    .innerJoin(transaksiTimbang, sql`${transaksiTimbang.id} = ${koreksiTransaksi.transaksiId}`)
    .orderBy(desc(koreksiTransaksi.waktu))
    .limit(5);
  const aktivitas = [
    ...tx.map((x) => ({
      waktu: x.waktu,
      jenis: x.sumber === "MANUAL" ? ("MANUAL" as const) : ("TIMBANG" as const),
      noTiket: x.noTiket,
      oleh: x.operator,
    })),
    ...kr.map((x) => ({ waktu: x.waktu, jenis: "KOREKSI" as const, noTiket: x.noTiket, oleh: x.oleh })),
  ]
    .sort((a, b) => b.waktu.getTime() - a.waktu.getTime())
    .slice(0, 5);

  return {
    ...analitik,
    kartu: { ...analitik.kartu, perangkat },
    kendaraanBaru: baru.map((b) => ({ ...b, kelompokNama: namaKelompok.get(b.kelompokId) ?? "" })),
    aktivitas,
  };
}
export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;
