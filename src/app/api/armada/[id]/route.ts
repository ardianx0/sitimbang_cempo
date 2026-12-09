import { z } from "zod";
import { route } from "@/lib/api-handler";
import { getArmada, hapusArmada, ubahArmada, ubahStatusArmada } from "@/server/services/armada";
import { armadaSchema } from "@/server/validators";

type P = { id: string };
const id = z.uuid("ID armada tidak valid");

export const GET = route<P>(async ({ params }) => getArmada(id.parse(params.id)));
export const PATCH = route<P>(async ({ req, params }) => {
  const body = await req.json();
  // Ubah cepat status saja: { status } ; selain itu ubah penuh.
  if (body && Object.keys(body).length === 1 && body.status) {
    return ubahStatusArmada(id.parse(params.id), z.enum(["AKTIF", "PERAWATAN"]).parse(body.status));
  }
  return ubahArmada(id.parse(params.id), armadaSchema.parse(body));
});
export const DELETE = route<P>(async ({ params }) => hapusArmada(id.parse(params.id)));
