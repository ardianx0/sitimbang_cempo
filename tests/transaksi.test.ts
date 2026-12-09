import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, transaksiTimbang } from "@/server/db/schema";
import { hariIniWIB } from "@/lib/format";
import { bacaTimbangan, buatTransaksi, getDetail, koreksiNetto, listTransaksi } from "@/server/services/transaksi";
import { cariAlternatif, cariByPlat, hapusArmada, buatArmada } from "@/server/services/armada";
import { getDashboard } from "@/server/services/dashboard";
import { dataFormHarian, bukaWorkbookFormHarian } from "@/server/services/laporan";
import { AppError } from "@/server/errors";
import { adaDb, ambilArmada, kosongkanTransaksi, penggunaUji } from "./helpers";

const d = describe.skipIf(!adaDb);

d("transaksi (database)", () => {
  let user: { userId: string; nama: string };
  beforeAll(async () => {
    await kosongkanTransaksi();
    user = await penggunaUji();
  });
  afterAll(async () => {
    await kosongkanTransaksi();
  });

  it("penomoran tiket atomik: 25 simpan paralel → nomor 0001..0025 tanpa ganda", async () => {
    await kosongkanTransaksi();
    const unit = await ambilArmada(25);
    expect(unit).toHaveLength(25);
    const hasil = await Promise.all(
      unit.map((a) => buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 1000, alasanManual: "uji konkurensi" }, user))
    );
    const tgl = hariIniWIB().replace(/-/g, "");
    const nomor = hasil.map((h) => h.noTiket).sort();
    expect(new Set(nomor).size).toBe(25);
    expect(nomor[0]).toBe(`TKT-${tgl}-0001`);
    expect(nomor[24]).toBe(`TKT-${tgl}-0025`);
    expect(new Set(hasil.map((h) => h.auditId)).size).toBe(25);
  });

  it("multi-ritase: simpan paralel untuk armada yang sama → ritase_ke 1..5 tanpa ganda", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const hasil = await Promise.all(
      Array.from({ length: 5 }, () => buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 800, alasanManual: "uji ritase" }, user))
    );
    expect(hasil.map((h) => h.ritaseKe).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("validasi: netto 0 / di atas batas ditolak; manual tanpa alasan ditolak", async () => {
    const [a] = await ambilArmada(1);
    await expect(buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 0, alasanManual: "x salah" }, user)).rejects.toBeInstanceOf(AppError);
    await expect(buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 60_001, alasanManual: "terlalu besar" }, user)).rejects.toMatchObject({ code: "VALIDASI" });
    await expect(buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 500, alasanManual: "  " }, user)).rejects.toMatchObject({ code: "VALIDASI" });
  });

  it("netto tidak wajar → 409 NETTO_TIDAK_WAJAR, lolos bila dikonfirmasi (netto dicatat apa adanya, tanpa pengurangan berat kosong)", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const berlebih = (a.beratKosongKg ?? 1000) * 4;
    await expect(buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: berlebih, alasanManual: "uji peringatan" }, user)).rejects.toMatchObject({
      code: "NETTO_TIDAK_WAJAR",
      status: 409,
    });
    const t = await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: berlebih, alasanManual: "uji peringatan", konfirmasiPeringatan: true }, user);
    expect(t.beratNettoKg).toBe(berlebih);
    expect(t.beratKosongRefKg).toBe(a.beratKosongKg); // hanya referensi
    expect(t.sumber).toBe("MANUAL");
  });

  it("timbangan simulasi: bacaan stabil, token sekali pakai, ritase berikut menghasilkan bacaan baru", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const b1 = await bacaTimbangan(a.id);
    const b1b = await bacaTimbangan(a.id);
    expect(b1b.beratNettoKg).toBe(b1.beratNettoKg);
    const t = await buatTransaksi({ armadaId: a.id, sumber: "TIMBANGAN", bacaanToken: b1.token, konfirmasiPeringatan: true }, user);
    expect(t.beratNettoKg).toBe(b1.beratNettoKg);
    expect(t.sumber).toBe("TIMBANGAN");
    expect(t.perangkatId).toBeTruthy();
    await expect(buatTransaksi({ armadaId: a.id, sumber: "TIMBANGAN", bacaanToken: b1.token, konfirmasiPeringatan: true }, user)).rejects.toMatchObject({ code: "BACAAN_KEDALUWARSA" });
    const [lain] = await ambilArmada(2).then((x) => x.slice(1));
    await expect(buatTransaksi({ armadaId: lain.id, sumber: "TIMBANGAN", bacaanToken: b1.token }, user)).rejects.toBeInstanceOf(AppError);
    const b2 = await bacaTimbangan(a.id);
    expect(b2.ritaseKe).toBe(2);
  });

  it("koreksi: mengubah netto, menulis jejak audit, status audit jadi TERKOREKSI; filter Riwayat bekerja", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const t = await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 1000, alasanManual: "awal" }, user);
    const asli = await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 900, alasanManual: "kedua" }, user);
    await expect(koreksiNetto(t.id, { beratBaruKg: 1000, alasan: "sama" }, user)).rejects.toMatchObject({ code: "TIDAK_BERUBAH" });
    const det = await koreksiNetto(t.id, { beratBaruKg: 1100, alasan: "salah baca sensor" }, user);
    expect(det.beratNettoKg).toBe(1100);
    expect(det.statusAudit).toBe("TERKOREKSI");
    expect(det.koreksi).toHaveLength(1);
    expect(det.koreksi[0]).toMatchObject({ beratLamaKg: 1000, beratBaruKg: 1100, alasan: "salah baca sensor" });
    expect((await getDetail(asli.id)).statusAudit).toBe("TERARSIP");
    const base = { page: 1, perPage: 10 } as const;
    const kor = await listTransaksi({ ...base, catatan: "KOREKSI" });
    expect(kor.total).toBe(1);
    expect(kor.ringkasan.jumlahTerkoreksi).toBe(1);
    expect((await listTransaksi({ ...base, catatan: "ASLI" })).total).toBe(1);
  });

  it("ringkasan agregat: total netto, ritase, filter pencarian plat tanpa spasi", async () => {
    await kosongkanTransaksi();
    const [a, b] = await ambilArmada(2);
    await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 1000, alasanManual: "agregat 1" }, user);
    await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 500, alasanManual: "agregat 2" }, user);
    await buatTransaksi({ armadaId: b.id, sumber: "MANUAL", beratNettoKg: 700, alasanManual: "agregat 3" }, user);
    const l = await listTransaksi({ page: 1, perPage: 10, tanggal: hariIniWIB() });
    expect(l.ringkasan).toMatchObject({ totalRitase: 3, totalNettoKg: 2200 });
    const cari = await listTransaksi({ page: 1, perPage: 10, q: a.noPol!.replace(/\s/g, "").toLowerCase() });
    expect(cari.total).toBeGreaterThanOrEqual(2);

    const dash = await getDashboard("hari");
    expect(dash.kartu.nettoKg).toBe(2200);
    expect(dash.kartu.ritase).toBe(3);
    expect(dash.kartu.kendaraanBertransaksi).toBe(2);
    expect(dash.kartu.rataRitasePerKendaraan).toBeCloseTo(1.5);
    expect(dash.kartu.totalArmada).toBe(316);
    expect(dash.kartu.bulanIniKg).toBe(2200);
    expect(dash.tren7.at(-1)?.kg).toBe(2200);
    expect(dash.perKelompok.reduce((s, x) => s + x.kg, 0)).toBe(2200);
  });

  it("Form Harian: ritase ke-4 dst. dijumlahkan di BERAT 4, JMLH = jumlah netto", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    for (const n of [100, 200, 300, 400, 500]) await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: n, alasanManual: "form harian" }, user);
    const f = await dataFormHarian(hariIniWIB());
    const baris = f.seksi.flatMap((s) => s.baris).find((b) => b.noPol === a.noPol && b.jumlah > 0)!;
    expect(baris.berat).toEqual([100, 200, 300, 900]);
    expect(baris.jumlah).toBe(1500);
    expect(f.total.jumlah).toBe(1500);
    expect(f.seksi[0].judul.startsWith("KECAMATAN")).toBe(true);
    const buf = await bukaWorkbookFormHarian(hariIniWIB());
    expect(buf.byteLength).toBeGreaterThan(5000);
  });

  it("plat ganda memunculkan >1 hasil; plat tanpa spasi/huruf kecil tetap cocok; armada tanpa plat bisa dicari lewat nama", async () => {
    const ganda = await cariByPlat("ad 8406 xa");
    expect(ganda.hasil.length).toBeGreaterThan(1);
    expect((await cariByPlat("AD8406XA")).hasil.length).toBe(ganda.hasil.length);
    const tanpaPlat = (await db.select().from(armada)).filter((a) => !a.noPol && a.namaRute);
    expect(tanpaPlat.length).toBeGreaterThan(0);
    const hasil = await cariAlternatif(tanpaPlat[0].namaRute!);
    expect(hasil.some((h) => h.id === tanpaPlat[0].id)).toBe(true);
    // dan armada tanpa plat tetap bisa ditimbang
    const user = await penggunaUji();
    await kosongkanTransaksi();
    const t = await buatTransaksi({ armadaId: tanpaPlat[0].id, sumber: "MANUAL", beratNettoKg: 600, alasanManual: "tanpa plat", konfirmasiPeringatan: true }, user);
    expect(t.noPol).toBeNull();
  });

  it("hapus armada: dinonaktifkan bila punya transaksi, benar-benar dihapus bila belum", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 900, alasanManual: "riwayat" }, user);
    expect(await hapusArmada(a.id)).toEqual({ mode: "DINONAKTIFKAN" });
    const [cek] = await db.select().from(armada).where(and(eq(armada.id, a.id)));
    expect(cek.status).toBe("PERAWATAN");
    await db.update(armada).set({ status: "AKTIF" }).where(eq(armada.id, a.id));
    const baru = await buatArmada({ kelompokId: a.kelompokId, kecamatanId: null, jenisId: null, noPol: null, namaRute: "UJI TANPA PLAT", kelurahanAsal: null, sopir: null, alamatAsal: null, beratKosongKg: null, status: "AKTIF", keterangan: null });
    expect(baru.noPol).toBeNull();
    expect(baru.beratKosongKg).toBeNull();
    expect(await hapusArmada(baru.id)).toEqual({ mode: "DIHAPUS" });
  });

  it("constraint DB: netto > 0 dan alasan manual wajib ditegakkan di level database", async () => {
    await kosongkanTransaksi();
    const [a] = await ambilArmada(1);
    const t = await buatTransaksi({ armadaId: a.id, sumber: "MANUAL", beratNettoKg: 500, alasanManual: "ok" }, user);
    await expect(db.update(transaksiTimbang).set({ beratNettoKg: 0 }).where(eq(transaksiTimbang.id, t.id))).rejects.toThrow();
    await expect(db.update(transaksiTimbang).set({ alasanManual: null }).where(eq(transaksiTimbang.id, t.id))).rejects.toThrow();
  });
});
