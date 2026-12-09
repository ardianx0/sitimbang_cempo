import { route } from "@/lib/api-handler";
import { statusPerangkat } from "@/server/services/transaksi";

export const GET = route(async () => statusPerangkat());
