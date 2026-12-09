import { query, route, xlsxResponse } from "@/lib/api-handler";
import { bukaWorkbookFormHarian } from "@/server/services/laporan";
import { formHarianQuerySchema } from "@/server/validators";

export const GET = route(async ({ req }) => {
  const { tanggal } = formHarianQuerySchema.parse(query(req));
  return xlsxResponse(await bukaWorkbookFormHarian(tanggal), `form-harian-${tanggal}.xlsx`);
});
