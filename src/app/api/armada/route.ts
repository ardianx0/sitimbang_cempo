import { NextResponse } from "next/server";
import { query, route } from "@/lib/api-handler";
import { buatArmada, listArmada, ringkasanArmada } from "@/server/services/armada";
import { armadaQuerySchema, armadaSchema } from "@/server/validators";

export const GET = route(async ({ req }) => {
  const f = armadaQuerySchema.parse(query(req));
  const [data, ringkasan] = await Promise.all([listArmada(f), ringkasanArmada()]);
  return { ...data, ringkasan };
});
export const POST = route(async ({ req }) => NextResponse.json(await buatArmada(armadaSchema.parse(await req.json())), { status: 201 }));
