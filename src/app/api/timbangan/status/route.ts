import { route } from "@/lib/api-handler";
import { infoPerangkat } from "@/server/services/transaksi";

export const GET = route(async () => infoPerangkat());
