import { z } from "zod";
import { query, route } from "@/lib/api-handler";
import { pratinjauLoket } from "@/server/services/transaksi";

/** Ritase berikut + nomor tiket berikut untuk armada terpilih. */
export const GET = route(async ({ req }) => pratinjauLoket(z.object({ armadaId: z.uuid() }).parse(query(req)).armadaId));
