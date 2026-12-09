import { z } from "zod";
import { route } from "@/lib/api-handler";
import { getDetail } from "@/server/services/transaksi";

export const GET = route<{ id: string }>(async ({ params }) => getDetail(z.uuid("ID transaksi tidak valid").parse(params.id)));
