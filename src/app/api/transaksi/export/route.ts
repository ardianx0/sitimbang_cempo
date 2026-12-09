import { query, route, xlsxResponse } from "@/lib/api-handler";
import { semuaTransaksiUntukExport } from "@/server/services/transaksi";
import { bukaWorkbookTransaksi } from "@/server/services/laporan";
import { transaksiQuerySchema } from "@/server/validators";

export const GET = route(async ({ req }) => {
  const { page: _p, perPage: _pp, ...f } = transaksiQuerySchema.parse(query(req));
  void _p; void _pp;
  const rows = await semuaTransaksiUntukExport(f);
  const ket = f.tanggal ? `Tanggal ${f.tanggal}` : f.dari || f.sampai ? `Periode ${f.dari ?? "…"} s.d. ${f.sampai ?? "…"}` : "Semua tanggal";
  return xlsxResponse(await bukaWorkbookTransaksi(rows, "Data Penimbangan", ket), `penimbangan-${f.tanggal ?? f.dari ?? "semua"}.xlsx`);
});
