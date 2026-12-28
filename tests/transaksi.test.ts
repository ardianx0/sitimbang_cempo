import { kelolaTujuan, daftarTujuan } from "@/server/services/tujuan";
import { transaksiBuatSchema } from "@/server/validators";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, transaksiTimbang, tujuanSampah } from "@/server/db/schema";
import { hariIniWIB } from "@/lib/format";
import { buatTransaksi, getDetail, koreksiNetto, listTransaksi, pratinjauLoket } from "@/server/services/transaksi";
import { buatArmada, cariAlternatif, cariByPlat, getArmada, hapusArmada } from "@/server/services/armada";
import { listKelompok } from "@/server/services/kelompok";
import { getDashboard, getRingkasan } from "@/server/services/dashboard";
import { bukaWorkbookFormHarian, bukaWorkbookTransaksi, dataFormHarian } from "@/server/services/laporan";
import { semuaTransaksiUntukExport } from "@/server/services/transaksi";
import { AppError } from "@/server/errors";
import { adaDb, ambilArmada, kosongkanTransaksi, penggunaUji } from "./helpers";

const d = describe.skipIf(!adaDb);
type A = Awaited<ReturnType<typeof ambilArmada>>[number];
/** Berat kotor yang menghasilkan netto tertentu untuk armada ber-tara. */
const kotor = (a: A, netto: number) => a.beratKosongKg! + netto;
const manual = (a: A, netto: number, extra = {}) => ({ tujuan: "WASTE_PROCESSING" as const, armadaId: a.id, sumber: "MANUAL" as const, beratKotorKg: kotor(a, netto), keterangan: "Perangkat bermasalah", ...extra });

it("loket wajib memilih tujuan yang dikenal", () => {
  const input = { armadaId: "11111111-1111-4111-8111-111111111111", sumber: "TIMBANGAN", beratKotorKg: 2400 };
  expect(transaksiBuatSchema.safeParse(input).success).toBe(false);
  expect(transaksiBuatSchema.safeParse({ ...input, tujuan: " " }).success).toBe(false);
  for (const tujuan of ["LANDFILL", "WASTE_PROCESSING"]) {
    expect(transaksiBuatSchema.safeParse({ ...input, tujuan }).success).toBe(true);
  }
});

d("transaksi (database)", () => {
  let user: { userId: string; nama: string };
  beforeAll(async () => { await kosongkanTransaksi(); user = await penggunaUji(); });
  afterAll(async () => { await kosongkanTransaksi(); });

  it("netto = berat kotor − berat kosong (data kendaraan); bruto/tara tersimpan", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const t = await buatTransaksi({ tujuan: "LANDFILL", armadaId: a.id, sumber: "TIMBANGAN", beratKotorKg: a.beratKosongKg! + 1200 }, user);
    expect(t.beratBrutoKg).toBe(a.beratKosongKg! + 1200);
    expect(t.beratTaraKg).toBe(a.beratKosongKg);
    expect(t.beratKosongRefKg).toBe(a.beratKosongKg);
    expect(t.beratNettoKg).toBe(1200);
    expect(t.sumber).toBe("TIMBANGAN");
    expect(t.perangkatId).toBeTruthy();
    expect(t.alasanManual).toBeNull();
  });

  it("berat kotor ≤ berat kosong ditolak (netto harus > 0)", async () => {
    const [a] = await ambilArmada(1);
    await expect(buatTransaksi({ tujuan: "LANDFILL", armadaId: a.id, sumber: "TIMBANGAN", beratKotorKg: a.beratKosongKg! }, user)).rejects.toMatchObject({ code: "VALIDASI" });
    await expect(buatTransaksi({ tujuan: "LANDFILL", armadaId: a.id, sumber: "TIMBANGAN", beratKotorKg: a.beratKosongKg! - 10 }, user)).rejects.toMatchObject({ code: "VALIDASI" });
  });

  it("kendaraan tanpa berat kosong → TARA_KOSONG; bila diisi operator, netto dihitung dan tara disimpan ke master", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1, { tanpaTara: true });
    expect(a.beratKosongKg).toBeNull();
    await expect(buatTransaksi({ tujuan: "LANDFILL", armadaId: a.id, sumber: "TIMBANGAN", beratKotorKg: 3000 }, user)).rejects.toMatchObject({ code: "TARA_KOSONG", status: 409 });
    const t = await buatTransaksi({ tujuan: "LANDFILL", armadaId: a.id, sumber: "TIMBANGAN", beratKotorKg: 3000, beratKosongKg: 1800, simpanBeratKosong: true }, user);
    expect(t.beratNettoKg).toBe(1200);
    expect((await getArmada(a.id)).beratKosongKg).toBe(1800);
    // ritase berikutnya memakai tara tersimpan tanpa perlu input lagi
    const t2 = await buatTransaksi({ tujuan: "LANDFILL", armadaId: a.id, sumber: "TIMBANGAN", beratKotorKg: 3100 }, user);
    expect(t2.beratNettoKg).toBe(1300);
    await db.update(armada).set({ beratKosongKg: null }).where(eq(armada.id, a.id));
  });

  it("tara dari operator tidak disimpan ke master bila simpanBeratKosong=false", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1, { tanpaTara: true });
    const t = await buatTransaksi({ tujuan: "LANDFILL", armadaId: a.id, sumber: "MANUAL", beratKotorKg: 2500, keterangan: "Perangkat bermasalah", beratKosongKg: 1500, simpanBeratKosong: false }, user);
    expect(t.beratNettoKg).toBe(1000);
    expect((await getArmada(a.id)).beratKosongKg).toBeNull();
  });

  it("penomoran tiket atomik: 25 simpan paralel → nomor 0001..0025 tanpa ganda", async () => {
    await kosongkanTransaksi();
    const unit = await ambilArmada(25);
    expect(unit).toHaveLength(25);
    const hasil = await Promise.all(unit.map((a) => buatTransaksi(manual(a, 1000), user)));
    const tgl = hariIniWIB().replace(/-/g, "");
    const nomor = hasil.map((h) => h.noTiket).sort();
    expect(new Set(nomor).size).toBe(25);
    expect(nomor[0]).toBe(`TKT-${tgl}-0001`);
    expect(nomor[24]).toBe(`TKT-${tgl}-0025`);
    expect(new Set(hasil.map((h) => h.auditId)).size).toBe(25);
  });

  it("multi-ritase: simpan paralel untuk armada yang sama → ritase_ke 1..5 tanpa ganda; pratinjau benar", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    expect((await pratinjauLoket(a.id)).ritaseKe).toBe(1);
    const hasil = await Promise.all(Array.from({ length: 5 }, () => buatTransaksi(manual(a, 800), user)));
    expect(hasil.map((h) => h.ritaseKe).sort()).toEqual([1, 2, 3, 4, 5]);
    expect((await pratinjauLoket(a.id)).ritaseKe).toBe(6);
  });

  it("kelompok menghitung tiap armada sekali dan menjumlahkan semua ritase", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const unit = await db.select({ id: armada.id }).from(armada).where(eq(armada.kelompokId, a.kelompokId));
    const awal = await listKelompok();
    expect(awal.ringkasan.totalTonaseKg).toBe(0);
    await buatTransaksi(manual(a, 800), user);
    await buatTransaksi(manual(a, 900), user);
    const akhir = await listKelompok();
    expect(akhir.items.find((k) => k.id === a.kelompokId)).toMatchObject({
      jumlahArmada: unit.length,
      tonaseBulanIniKg: 1700,
    });
    expect(akhir.ringkasan).toEqual({ ...awal.ringkasan, totalTonaseKg: 1700 });
  });

  it("validasi: manual tanpa keterangan, netto di atas batas wajar ditolak", async () => {
    const [a] = await ambilArmada(1);
    await expect(buatTransaksi(manual(a, 500, { keterangan: "  " }), user)).rejects.toBeInstanceOf(AppError);
    await expect(buatTransaksi(manual(a, 60_001), user)).rejects.toMatchObject({ code: "VALIDASI" });
  });

  it("netto tidak wajar → 409 NETTO_TIDAK_WAJAR, lolos bila dikonfirmasi", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const berlebih = a.beratKosongKg! * 4;
    await expect(buatTransaksi(manual(a, berlebih), user)).rejects.toMatchObject({ code: "NETTO_TIDAK_WAJAR", status: 409 });
    const t = await buatTransaksi(manual(a, berlebih, { konfirmasiPeringatan: true }), user);
    expect(t.beratNettoKg).toBe(berlebih);
    expect(t.sumber).toBe("MANUAL");
    expect(t.alasanManual).toBe("Perangkat bermasalah");
    expect(t.perangkatId).toBeNull();
  });

  it("koreksi: mengubah netto, menulis jejak audit, status TERKOREKSI; filter Riwayat bekerja", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const t = await buatTransaksi(manual(a, 1000), user);
    const asli = await buatTransaksi(manual(a, 900), user);
    await expect(koreksiNetto(t.id, { beratBaruKg: 1000, alasan: "sama" }, user)).rejects.toMatchObject({ code: "TIDAK_BERUBAH" });
    const det = await koreksiNetto(t.id, { beratBaruKg: 1100, alasan: "salah baca sensor" }, user);
    expect(det.beratNettoKg).toBe(1100);
    expect(det.statusAudit).toBe("TERKOREKSI");
    expect(det.koreksi[0]).toMatchObject({ beratLamaKg: 1000, beratBaruKg: 1100, alasan: "salah baca sensor" });
    expect((await getDetail(asli.id)).statusAudit).toBe("TERARSIP");
    const base = { page: 1, perPage: 10 } as const;
    expect((await listTransaksi({ ...base, catatan: "KOREKSI" })).total).toBe(1);
    expect((await listTransaksi({ ...base, catatan: "ASLI" })).total).toBe(1);
  });

  it("tujuan mengikuti periode dan koreksi, data lama dihitung terpisah", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const olah = await buatTransaksi(manual(a, 1200), user);
    const timbun = await buatTransaksi(manual(a, 700, { tujuan: "LANDFILL" }), user);
    const lama = await buatTransaksi(manual(a, 300), user);
    await db.update(transaksiTimbang).set({ tujuan: null, tujuanNama: null }).where(eq(transaksiTimbang.id, lama.id));
    await koreksiNetto(olah.id, { beratBaruKg: 1100, alasan: "uji koreksi" }, user);
    const dash = await getDashboard("hari");
    expect(dash.perTujuan.filter(x => x.ritase > 0)).toMatchObject([
      { tujuan: "WASTE_PROCESSING", kg: 1100, ritase: 1 },
      { tujuan: "LANDFILL", kg: 700, ritase: 1 },
      { tujuan: null, kg: 300, ritase: 1 },
    ]);
    expect(dash.kartu.nettoKg).toBe(2100);
    await db.update(transaksiTimbang).set({ tanggal: "2024-03-31" }).where(eq(transaksiTimbang.id, timbun.id));
    expect((await getRingkasan("7hari", "2024-04-01")).perTujuan[1].kg).toBe(700);
    expect((await getRingkasan("bulan", "2024-04-01")).perTujuan[1].kg).toBe(0);
  });

  it("tujuan baru, perubahan nama, dan penonaktifan tetap menjaga riwayat", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const tujuan = await kelolaTujuan({aksi:"tambah",nama:"Kompos",keterangan:null});
    const kode = tujuan.kode;
    try {
      expect((await daftarTujuan()).some(t => t.kode === kode)).toBe(true);
      await expect(kelolaTujuan({aksi:"tambah",nama:"kompos",keterangan:null})).rejects.toMatchObject({code:"DUPLIKAT"});
      await expect(buatTransaksi(manual(a,500,{tujuan:"LAIN"}),user)).rejects.toMatchObject({code:"TUJUAN_NONAKTIF"});
      const tiket = await buatTransaksi(manual(a,500,{tujuan:kode}),user);
      await kelolaTujuan({aksi:"edit",kode,nama:"Pengomposan",keterangan:null});
      await buatTransaksi(manual(a,700,{tujuan:kode}),user);
      await kelolaTujuan({aksi:"status",kode,aktif:false});
      expect((await daftarTujuan()).some(t => t.kode === kode)).toBe(false);
      await expect(buatTransaksi(manual(a,600,{tujuan:kode}),user)).rejects.toMatchObject({code:"TUJUAN_NONAKTIF"});
      expect((await getDetail(tiket.id)).tujuanNama).toBe("Kompos");
      const dash = await getDashboard("hari");
      expect(dash.perTujuan.find(x=>x.tujuan===kode)).toMatchObject({nama:"Pengomposan",kg:1200,ritase:2});
      expect((await getRingkasan("hari","2000-01-01")).perTujuan.some(x=>x.tujuan===kode)).toBe(false);
      await kelolaTujuan({aksi:"status",kode,aktif:true});
      expect((await daftarTujuan()).some(t=>t.kode===kode)).toBe(true);
    } finally {
      await kosongkanTransaksi();
      await db.delete(tujuanSampah).where(eq(tujuanSampah.kode,kode));
    }
  });

  it("analitik membedakan periode lintas bulan dan membatasi pembanding Februari", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    for (const [tanggal, kg] of [["2024-02-01", 100], ["2024-02-29", 200], ["2024-03-01", 300]] as const) {
      const t = await buatTransaksi(manual(a, kg), user);
      await db.update(transaksiTimbang).set({ tanggal }).where(eq(transaksiTimbang.id, t.id));
    }
    expect((await getRingkasan("7hari", "2024-03-01")).kartu).toMatchObject({
      nettoKg: 500, bulanIniKg: 300, bulanLaluKg: 100, kendaraanBertransaksi: 1,
    });
    expect((await getRingkasan("bulan", "2024-03-31")).kartu).toMatchObject({
      nettoKg: 300, nettoPembandingKg: 300, bulanIniKg: 300, bulanLaluKg: 300,
    });
  });

  it("agregat: total netto, dashboard, pencarian plat tanpa spasi, export Excel memuat kolom kotor/kosong", async () => {
    await kosongkanTransaksi();
    const [a, b] = await ambilArmada(2);
    await buatTransaksi(manual(a, 1000), user);
    await buatTransaksi(manual(a, 500), user);
    await buatTransaksi(manual(b, 700), user);
    const l = await listTransaksi({ page: 1, perPage: 10, tanggal: hariIniWIB() });
    expect(l.ringkasan).toMatchObject({ totalRitase: 3, totalNettoKg: 2200 });
    expect((await listTransaksi({ page: 1, perPage: 10, q: a.noPol!.replace(/\s/g, "").toLowerCase() })).total).toBeGreaterThanOrEqual(2);
    const dash = await getDashboard("hari");
    expect(dash.kartu).toMatchObject({ nettoKg: 2200, ritase: 3, kendaraanBertransaksi: 2, totalArmada: 316, bulanIniKg: 2200 });
    expect(dash.perKelompok.reduce((s, x) => s + x.kg, 0)).toBe(2200);
    const buf = await bukaWorkbookTransaksi(await semuaTransaksiUntukExport({ tanggal: hariIniWIB() }), "Tes", "tes");
    expect(buf.byteLength).toBeGreaterThan(3000);
  });

  it("Form Harian: ritase ke-4 dst. dijumlahkan di BERAT 4, JMLH = jumlah netto", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    for (const n of [100, 200, 300, 400, 500]) await buatTransaksi(manual(a, n, { konfirmasiPeringatan: true }), user);
    const f = await dataFormHarian(hariIniWIB());
    const baris = f.seksi.flatMap((s) => s.baris).find((b) => b.noPol === a.noPol && b.jumlah > 0)!;
    expect(baris.berat).toEqual([100, 200, 300, 900]);
    expect(baris.jumlah).toBe(1500);
    expect(f.seksi[0].judul.startsWith("KECAMATAN")).toBe(true);
    expect((await bukaWorkbookFormHarian(hariIniWIB())).byteLength).toBeGreaterThan(5000);
  });

  it("plat ganda >1 hasil; plat tanpa spasi/huruf kecil cocok; armada tanpa plat dicari lewat nama dan bisa ditimbang", async () => {
    const ganda = await cariByPlat("ad 8406 xa");
    expect(ganda.hasil.length).toBeGreaterThan(1);
    expect((await cariByPlat("AD8406XA")).hasil.length).toBe(ganda.hasil.length);
    const tanpaPlat = (await db.select().from(armada)).filter((a) => !a.noPol && a.namaRute);
    expect(tanpaPlat.length).toBeGreaterThan(0);
    expect((await cariAlternatif(tanpaPlat[0].namaRute!)).some((h) => h.id === tanpaPlat[0].id)).toBe(true);
    await kosongkanTransaksi();
    const t = await buatTransaksi({ tujuan: "LANDFILL", armadaId: tanpaPlat[0].id, sumber: "MANUAL", beratKotorKg: (tanpaPlat[0].beratKosongKg ?? 4000) + 1000, beratKosongKg: 4000, simpanBeratKosong: false, keterangan: "Perangkat bermasalah", konfirmasiPeringatan: true }, user);
    expect(t.noPol).toBeNull();
    expect(t.beratNettoKg).toBe(1000);
  });

  it("hapus armada: dinonaktifkan bila punya transaksi, dihapus bila belum", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    await buatTransaksi(manual(a, 900), user);
    expect(await hapusArmada(a.id)).toEqual({ mode: "DINONAKTIFKAN" });
    expect((await getArmada(a.id)).status).toBe("PERAWATAN");
    await db.update(armada).set({ status: "AKTIF" }).where(eq(armada.id, a.id));
    const baru = await buatArmada({ kelompokId: a.kelompokId, kecamatanId: null, jenisId: null, noPol: null, namaRute: "UJI TANPA PLAT", kelurahanAsal: null, sopir: null, alamatAsal: null, beratKosongKg: null, status: "AKTIF", keterangan: null });
    expect(await hapusArmada(baru.id)).toEqual({ mode: "DIHAPUS" });
  });

  it("constraint DB: netto > 0 dan alasan manual wajib ditegakkan di level database", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const t = await buatTransaksi(manual(a, 500), user);
    await expect(db.update(transaksiTimbang).set({ beratNettoKg: 0 }).where(eq(transaksiTimbang.id, t.id))).rejects.toThrow();
    await expect(db.update(transaksiTimbang).set({ alasanManual: null }).where(eq(transaksiTimbang.id, t.id))).rejects.toThrow();
  });
});
