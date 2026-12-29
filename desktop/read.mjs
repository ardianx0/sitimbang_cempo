import * as a from "@/server/services/armada";
import * as t from "@/server/services/transaksi";
import * as l from "@/server/services/laporan";
import { listKelompok } from "@/server/services/kelompok";
import { getDashboard } from "@/server/services/dashboard";
import { daftarTujuan } from "@/server/services/tujuan";
import * as v from "@/server/validators";
import { AppError } from "@/server/errors";
import { z } from "zod";
export async function read(path, q, preview) {
  switch (path) {
    case "/api/master":
      return a.dataMaster();
    case "/api/armada/cari":
      return q.plat !== undefined
        ? a.cariByPlat(q.plat)
        : { hasil: await a.cariAlternatif(q.q ?? "") };
    case "/api/armada":
      return {
        ...(await a.listArmada(v.armadaQuerySchema.parse(q))),
        ringkasan: await a.ringkasanArmada(),
      };
    case "/api/kelompok":
      return listKelompok();
    case "/api/tujuan-sampah":
      return daftarTujuan(q.semua === "1");
    case "/api/dashboard":
      return getDashboard(v.dashboardQuerySchema.parse(q).periode);
    case "/api/transaksi":
      return t.listTransaksi(v.transaksiQuerySchema.parse(q));
    case "/api/timbangan/status":
      return t.infoPerangkat();
    case "/api/timbangan/pratinjau":
      return {
        ...(await t.pratinjauLoket(z.uuid().parse(q.armadaId))),
        noTiketBerikut: preview,
      };
    case "/api/armada/export":
      return l.bukaWorkbookArmada(
        await a.semuaArmadaUntukExport(v.armadaQuerySchema.parse(q)),
      );
    case "/api/transaksi/export":
      return l.bukaWorkbookTransaksi(
        await t.semuaTransaksiUntukExport(v.transaksiQuerySchema.parse(q)),
        "Data Penimbangan",
        "Salinan lokal",
      );
    case "/api/dashboard/export":
      return l.bukaWorkbookDashboard(
        await getDashboard(v.dashboardQuerySchema.parse(q).periode),
      );
    case "/api/laporan/form-harian":
      return l.bukaWorkbookFormHarian(v.formHarianQuerySchema.parse(q).tanggal);
  }
  if (path.startsWith("/api/transaksi/"))
    return t.getDetail(z.uuid().parse(path.split("/")[3]));
  if (path.startsWith("/api/armada/"))
    return a.getArmada(z.uuid().parse(path.split("/")[3]));
  throw new AppError("RUTE", "Halaman tidak tersedia.", 404);
}
