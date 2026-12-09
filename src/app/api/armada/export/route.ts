import { query, route, xlsxResponse } from "@/lib/api-handler";
import { semuaArmadaUntukExport } from "@/server/services/armada";
import { bukaWorkbookArmada } from "@/server/services/laporan";
import { armadaQuerySchema } from "@/server/validators";

export const GET = route(async ({ req }) => {
  const { page: _p, perPage: _pp, ...f } = armadaQuerySchema.parse(query(req));
  void _p; void _pp;
  return xlsxResponse(await bukaWorkbookArmada(await semuaArmadaUntukExport(f)), "data-kendaraan.xlsx");
});
