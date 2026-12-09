import { query, route, xlsxResponse } from "@/lib/api-handler";
import { getDashboard } from "@/server/services/dashboard";
import { bukaWorkbookDashboard } from "@/server/services/laporan";
import { dashboardQuerySchema } from "@/server/validators";

export const GET = route(async ({ req }) => {
  const d = await getDashboard(dashboardQuerySchema.parse(query(req)).periode);
  return xlsxResponse(await bukaWorkbookDashboard(d), `laporan-operasional-${d.hari}.xlsx`);
});
