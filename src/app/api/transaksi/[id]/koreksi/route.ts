import { revalidateTag } from "next/cache";
import { z } from "zod";
import { route } from "@/lib/api-handler";
import { koreksiNetto } from "@/server/services/transaksi";
import { koreksiSchema } from "@/server/validators";

export const POST = route<{ id: string }>(async ({ req, session, params }) => {
  const hasil = await koreksiNetto(z.uuid("ID transaksi tidak valid").parse(params.id), koreksiSchema.parse(await req.json()), { userId: session.userId, nama: session.nama });
  revalidateTag("analitik-timbang", { expire: 0 });
  return hasil;
});
