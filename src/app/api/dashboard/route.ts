import { query, route } from "@/lib/api-handler";
import { getDashboard } from "@/server/services/dashboard";
import { dashboardQuerySchema } from "@/server/validators";

export const GET = route(async ({ req }) => getDashboard(dashboardQuerySchema.parse(query(req)).periode));
