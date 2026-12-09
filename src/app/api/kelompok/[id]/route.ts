import { z } from "zod";
import { route } from "@/lib/api-handler";
import { ubahKelompok } from "@/server/services/kelompok";
import { kelompokSchema } from "@/server/validators";

export const PATCH = route<{ id: string }>(async ({ req, params }) =>
  ubahKelompok(z.coerce.number().int().parse(params.id), kelompokSchema.parse(await req.json()))
);
