import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { query, route } from "@/lib/api-handler";
import { buatTransaksi, listTransaksi } from "@/server/services/transaksi";
import { transaksiBuatSchema, transaksiQuerySchema } from "@/server/validators";
// Sengaja TIDAK ada DELETE untuk transaksi_timbang: hanya dikoreksi (jejak audit).

export const GET = route(async ({ req }) => listTransaksi(transaksiQuerySchema.parse(query(req))));
export const POST = route(async ({ req, session }) => {
  const input = transaksiBuatSchema.parse(await req.json());
  const t = await buatTransaksi(input, { userId: session.userId, nama: session.nama });
  revalidateTag("analitik-timbang", { expire: 0 });
  return NextResponse.json(t, { status: 201 });
});
