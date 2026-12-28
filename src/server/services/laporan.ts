import { namaTujuan } from "@/lib/tujuan";
import ExcelJS from "exceljs";
import { asc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { armada, kecamatan, kelompokArmada, transaksiTimbang } from "@/server/db/schema";
import { formatJamWIB, formatTanggalStr, formatTanggalPendek } from "@/lib/format";
import type { ArmadaDetail } from "./armada";
import type { DashboardData } from "./dashboard";

const HIJAU = "FF14532D";
const HIJAU_MUDA = "FFDCFCE7";
const ABU = "FFF1F5F9";
const garis: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

function headerRow(row: ExcelJS.Row) {
  row.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HIJAU } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.border = garis;
  });
  row.height = 22;
}

async function keBuffer(wb: ExcelJS.Workbook): Promise<Buffer> {
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function judul(ws: ExcelJS.Worksheet, teks: string, sub: string, lebarKolom: number) {
  ws.mergeCells(1, 1, 1, lebarKolom);
  ws.getCell(1, 1).value = teks;
  ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: HIJAU } };
  ws.mergeCells(2, 1, 2, lebarKolom);
  ws.getCell(2, 1).value = sub;
  ws.getCell(2, 1).font = { size: 10, color: { argb: "FF64748B" } };
}

const SUMBER_LABEL = { TIMBANGAN: "Timbangan", MANUAL: "Manual", IMPOR: "Impor" } as const;

type TrxExport = Awaited<ReturnType<typeof import("./transaksi").semuaTransaksiUntukExport>>;

export async function bukaWorkbookTransaksi(rows: TrxExport, namaJudul: string, keterangan: string) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "SiTimbang Cempo";
  const ws = wb.addWorksheet("Penimbangan");
  const kolom = ["No.", "No. Tiket", "Tanggal", "Waktu Perangkat (WIB)", "No. Polisi", "Sopir", "Kelompok Armada", "Kecamatan", "Kelurahan/Rute", "Berat Kotor (kg)", "Berat Kosong (kg)", "Berat Netto (kg)", "Sumber", "Status", "Catatan Audit", "Operator", "ID Audit", "Tujuan sampah"];
  judul(ws, namaJudul, `UPTD TPA Putri Cempo · DLH Kota Surakarta · ${keterangan}`, kolom.length);
  const h = ws.getRow(4);
  kolom.forEach((k, i) => (h.getCell(i + 1).value = k));
  headerRow(h);
  const lebar = [6, 20, 12, 22, 14, 18, 20, 16, 20, 16, 16, 16, 12, 18, 14, 20, 20, 22];
  lebar.forEach((w, i) => (ws.getColumn(i + 1).width = w));
  rows.forEach((t, i) => {
    const r = ws.addRow([
      i + 1,
      t.noTiket,
      formatTanggalPendek(t.tanggal + "T12:00:00+07:00"),
      t.waktuPerangkat ? formatJamWIB(t.waktuPerangkat) : "—",
      t.noPol ?? "—",
      t.sopir ?? "—",
      t.kelompokNama ?? "—",
      t.kecamatanNama ?? "—",
      t.kelurahanAsal ?? "—",
      t.beratBrutoKg ?? "—",
      t.beratKosongRefKg ?? "—",
      t.beratNettoKg,
      SUMBER_LABEL[t.sumber],
      t.status === "TERSIMPAN" ? "Tersimpan" : "Menunggu Validasi",
      t.terkoreksi ? "Terkoreksi" : "Terarsip",
      t.operatorNama,
      t.auditId,
      namaTujuan(t.tujuanNama),
    ]);
    for (const c of [10, 11, 12]) r.getCell(c).numFmt = "#,##0";
    r.eachCell((c) => (c.border = garis));
  });
  const total = ws.addRow(["", "", "", "", "", "", "", "", "JUMLAH", "", "", rows.reduce((s, t) => s + t.beratNettoKg, 0)]);
  total.font = { bold: true };
  total.getCell(12).numFmt = "#,##0";
  total.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HIJAU_MUDA } };
    c.border = garis;
  });
  ws.views = [{ state: "frozen", ySplit: 4 }];
  return keBuffer(wb);
}

export async function bukaWorkbookArmada(rows: ArmadaDetail[]) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "SiTimbang Cempo";
  const ws = wb.addWorksheet("Data Kendaraan");
  const kolom = ["No.", "No. Polisi", "Jenis Kendaraan", "Kelompok Armada", "Kecamatan", "Kelurahan / Rute", "Sopir", "Berat Kosong (kg)", "Status", "Perlu Verifikasi", "Catatan Verifikasi"];
  judul(ws, "Data Kendaraan (Master Armada)", `UPTD TPA Putri Cempo · DLH Kota Surakarta · ${rows.length} armada`, kolom.length);
  const h = ws.getRow(4);
  kolom.forEach((k, i) => (h.getCell(i + 1).value = k));
  headerRow(h);
  [6, 14, 22, 20, 16, 26, 20, 16, 12, 14, 40].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  rows.forEach((a, i) => {
    const r = ws.addRow([
      i + 1,
      a.noPol ?? "—",
      a.jenisNama ?? "—",
      a.kelompokNama,
      a.kecamatanNama ?? "—",
      a.kelurahanAsal ?? a.namaRute ?? "—",
      a.sopir ?? "—",
      a.beratKosongKg ?? "—",
      a.status === "AKTIF" ? "Aktif" : "Perawatan",
      a.perluVerifikasi ? "Ya" : "",
      (a.catatanVerifikasi ?? []).join("; "),
    ]);
    r.eachCell((c) => (c.border = garis));
    if (a.perluVerifikasi) r.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } }));
  });
  ws.views = [{ state: "frozen", ySplit: 4 }];
  return keBuffer(wb);
}

export async function bukaWorkbookDashboard(d: DashboardData) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "SiTimbang Cempo";
  const ws = wb.addWorksheet("Ringkasan");
  ws.getColumn(1).width = 38;
  ws.getColumn(2).width = 22;
  ws.getColumn(3).width = 18;
  judul(ws, "Laporan Operasional TPA Putri Cempo", `Periode ${formatTanggalStr(d.rentang.dari)} s.d. ${formatTanggalStr(d.rentang.sampai)}`, 3);
  const baris: [string, string | number][] = [
    ["Total Berat Netto (kg)", d.kartu.nettoKg],
    ["Total Data Penimbangan (ritase)", d.kartu.ritase],
    ["Total Kendaraan Bertransaksi", d.kartu.kendaraanBertransaksi],
    ["Rata-rata Ritase / Kendaraan", Number(d.kartu.rataRitasePerKendaraan.toFixed(2))],
    ["Total Armada Terdaftar", d.kartu.totalArmada],
    ["Total Sampah Bulan Ini (kg)", d.kartu.bulanIniKg],
    ...d.perTujuan.flatMap<[string, number]>(x => [
      [x.nama + " (kg)", x.kg],
      [x.nama + " (ritase)", x.ritase],
    ]),
  ];
  baris.forEach(([k, v], i) => {
    ws.getCell(4 + i, 1).value = k;
    ws.getCell(4 + i, 2).value = v;
    ws.getCell(4 + i, 2).numFmt = "#,##0.##";
    ws.getCell(4 + i, 1).border = garis;
    ws.getCell(4 + i, 2).border = garis;
  });
  const tambahTabel = (nama: string, data: { nama: string; kg: number }[]) => {
    const s = wb.addWorksheet(nama);
    s.getColumn(1).width = 36;
    s.getColumn(2).width = 18;
    s.getColumn(3).width = 12;
    const h = s.getRow(1);
    h.getCell(1).value = nama.replace("Per ", "");
    h.getCell(2).value = "Berat Netto (kg)";
    h.getCell(3).value = "Porsi";
    headerRow(h);
    const tot = data.reduce((a, x) => a + x.kg, 0) || 1;
    data.forEach((x) => {
      const r = s.addRow([x.nama, x.kg, x.kg / tot]);
      r.getCell(2).numFmt = "#,##0";
      r.getCell(3).numFmt = "0.0%";
      r.eachCell((c) => (c.border = garis));
    });
  };
  tambahTabel("Per Kelompok", d.perKelompok);
  tambahTabel("Per Kecamatan", d.perKecamatan);
  const t7 = wb.addWorksheet("Tren 7 Hari");
  t7.getColumn(1).width = 16;
  t7.getColumn(2).width = 18;
  t7.getRow(1).getCell(1).value = "Tanggal";
  t7.getRow(1).getCell(2).value = "Berat Netto (kg)";
  headerRow(t7.getRow(1));
  d.tren7.forEach((x) => {
    const r = t7.addRow([formatTanggalStr(x.tanggal), x.kg]);
    r.getCell(2).numFmt = "#,##0";
    r.eachCell((c) => (c.border = garis));
  });
  return keBuffer(wb);
}

// ─── Form Harian (meniru formulir kertas "Armada Angkutan Sampah Kelurahan") ───

export type BarisForm = {
  no: number;
  noPol: string;
  asal: string;
  beratKosong: number | null;
  jam: (string | null)[]; // 4 kolom: JAM I–IV
  berat: (number | null)[]; // 4 kolom: BERAT 1–4 (ritase ke-4 dst. dijumlahkan di kolom 4)
  jumlah: number;
};
export type SeksiForm = { judul: string; jenis: "KECAMATAN" | "KELOMPOK"; baris: BarisForm[]; jumlahBerat: number[]; jumlah: number };

const URUTAN_KECAMATAN = ["Banjarsari", "Jebres", "Pasar Kliwon", "Serengan", "Laweyan"];
const URUTAN_KELOMPOK = ["Sie Angkutan", "Sie Kebersihan", "Sie Taman", "Dinas Perdagangan", "Armada Umum"];

const jamHM = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(".", ":") : null;

export async function dataFormHarian(tanggal: string): Promise<{ tanggal: string; seksi: SeksiForm[]; total: { berat: number[]; jumlah: number } }> {
  const semua = await db
    .select({
      id: armada.id,
      urutan: armada.urutan,
      noPol: armada.noPol,
      namaRute: armada.namaRute,
      kelurahan: armada.kelurahanAsal,
      sopir: armada.sopir,
      beratKosong: armada.beratKosongKg,
      kelompokNama: kelompokArmada.nama,
      kelompokTipe: kelompokArmada.tipe,
      kelompokKode: kelompokArmada.kode,
      kecamatanNama: kecamatan.nama,
    })
    .from(armada)
    .innerJoin(kelompokArmada, eq(armada.kelompokId, kelompokArmada.id))
    .leftJoin(kecamatan, eq(armada.kecamatanId, kecamatan.id))
    .orderBy(asc(kelompokArmada.kode), asc(kecamatan.nama), asc(armada.urutan));

  const trx = await db
    .select({ armadaId: transaksiTimbang.armadaId, ritase: transaksiTimbang.ritaseKe, netto: transaksiTimbang.beratNettoKg, waktu: transaksiTimbang.waktuPerangkat })
    .from(transaksiTimbang)
    .where(eq(transaksiTimbang.tanggal, tanggal))
    .orderBy(asc(transaksiTimbang.ritaseKe));
  const perArmada = new Map<string, typeof trx>();
  for (const t of trx) perArmada.set(t.armadaId, [...(perArmada.get(t.armadaId) ?? []), t]);

  const buatBaris = (a: (typeof semua)[number], no: number): BarisForm => {
    const ts = perArmada.get(a.id) ?? [];
    const jam: (string | null)[] = [null, null, null, null];
    const berat: (number | null)[] = [null, null, null, null];
    ts.forEach((t, i) => {
      const k = Math.min(i, 3);
      if (i <= 3) jam[k] = jamHM(t.waktu);
      berat[k] = (berat[k] ?? 0) + t.netto;
    });
    const asal = [a.kelurahan ?? a.namaRute, a.sopir].filter(Boolean).join(" / ") || "—";
    return { no, noPol: a.noPol ?? "—", asal, beratKosong: a.beratKosong, jam, berat, jumlah: ts.reduce((s, t) => s + t.netto, 0) };
  };
  const seksi = (judulSeksi: string, jenis: "KECAMATAN" | "KELOMPOK", daftar: typeof semua): SeksiForm => {
    const baris = daftar.map((a, i) => buatBaris(a, i + 1));
    const jumlahBerat = [0, 1, 2, 3].map((k) => baris.reduce((s, b) => s + (b.berat[k] ?? 0), 0));
    return { judul: judulSeksi, jenis, baris, jumlahBerat, jumlah: baris.reduce((s, b) => s + b.jumlah, 0) };
  };

  const out: SeksiForm[] = [];
  const kelurahan = semua.filter((a) => a.kelompokTipe === "KELURAHAN");
  const namaKec = [...URUTAN_KECAMATAN, ...new Set(kelurahan.map((a) => a.kecamatanNama ?? "Tanpa Kecamatan").filter((n) => !URUTAN_KECAMATAN.includes(n)))];
  for (const kec of namaKec) {
    const d = kelurahan.filter((a) => (a.kecamatanNama ?? "Tanpa Kecamatan") === kec);
    if (d.length) out.push(seksi(`KECAMATAN ${kec.toUpperCase()}`, "KECAMATAN", d));
  }
  const lain = semua.filter((a) => a.kelompokTipe !== "KELURAHAN");
  const namaKlp = [...URUTAN_KELOMPOK, ...new Set(lain.map((a) => a.kelompokNama).filter((n) => !URUTAN_KELOMPOK.includes(n)))];
  for (const klp of namaKlp) {
    const d = lain.filter((a) => a.kelompokNama === klp);
    if (d.length) out.push(seksi(klp.toUpperCase(), "KELOMPOK", d));
  }
  const total = { berat: [0, 1, 2, 3].map((k) => out.reduce((s, x) => s + x.jumlahBerat[k], 0)), jumlah: out.reduce((s, x) => s + x.jumlah, 0) };
  return { tanggal, seksi: out, total };
}

export async function bukaWorkbookFormHarian(tanggal: string) {
  const f = await dataFormHarian(tanggal);
  const wb = new ExcelJS.Workbook();
  wb.creator = "SiTimbang Cempo";
  const ws = wb.addWorksheet("Form Harian", { pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const kolom = ["NO", "NO POL", "KELURAHAN/SOPIR", "BERAT KOSONG", "JAM I", "JAM II", "JAM III", "JAM IV", "BERAT 1", "BERAT 2", "BERAT 3", "BERAT 4", "JMLH"];
  [6, 14, 34, 13, 8, 8, 8, 8, 11, 11, 11, 11, 13].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  judul(ws, "ARMADA ANGKUTAN SAMPAH — FORM HARIAN", `UPTD TPA Putri Cempo · DLH Kota Surakarta · Tanggal ${formatTanggalStr(tanggal)} (berat = netto per ritase, kg; ritase ke-4 dst. dijumlahkan pada BERAT 4)`, kolom.length);
  const h = ws.getRow(4);
  kolom.forEach((k, i) => (h.getCell(i + 1).value = k));
  headerRow(h);
  let rowNo = 5;
  for (const s of f.seksi) {
    ws.mergeCells(rowNo, 1, rowNo, kolom.length);
    const c = ws.getCell(rowNo, 1);
    c.value = s.judul;
    c.font = { bold: true, color: { argb: HIJAU } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HIJAU_MUDA } };
    rowNo++;
    for (const b of s.baris) {
      const r = ws.getRow(rowNo++);
      [b.no, b.noPol, b.asal, b.beratKosong ?? "", ...b.jam.map((j) => j ?? ""), ...b.berat.map((x) => x ?? ""), b.jumlah || ""].forEach((v, i) => {
        r.getCell(i + 1).value = v as ExcelJS.CellValue;
        r.getCell(i + 1).border = garis;
      });
      for (const col of [4, 9, 10, 11, 12, 13]) r.getCell(col).numFmt = "#,##0";
    }
    const j = ws.getRow(rowNo++);
    j.getCell(3).value = `JUMLAH ${s.judul}`;
    s.jumlahBerat.forEach((v, i) => (j.getCell(9 + i).value = v));
    j.getCell(13).value = s.jumlah;
    j.font = { bold: true };
    for (let i = 1; i <= kolom.length; i++) {
      j.getCell(i).fill = { type: "pattern", pattern: "solid", fgColor: { argb: ABU } };
      j.getCell(i).border = garis;
      if (i >= 9) j.getCell(i).numFmt = "#,##0";
    }
  }
  const g = ws.getRow(rowNo++);
  g.getCell(3).value = "JUMLAH KESELURUHAN";
  f.total.berat.forEach((v, i) => (g.getCell(9 + i).value = v));
  g.getCell(13).value = f.total.jumlah;
  g.font = { bold: true, color: { argb: "FFFFFFFF" } };
  for (let i = 1; i <= kolom.length; i++) {
    g.getCell(i).fill = { type: "pattern", pattern: "solid", fgColor: { argb: HIJAU } };
    if (i >= 9) g.getCell(i).numFmt = "#,##0";
  }
  ws.views = [{ state: "frozen", ySplit: 4 }];
  return keBuffer(wb);
}
