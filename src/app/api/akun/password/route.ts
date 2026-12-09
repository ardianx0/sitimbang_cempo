import { route } from "@/lib/api-handler";
import { gantiSandi } from "@/server/services/auth";
import { gantiSandiSchema } from "@/server/validators";

export const POST = route(async ({ req, session }) => {
  const d = gantiSandiSchema.parse(await req.json());
  await gantiSandi(session.userId, d.sandiLama, d.sandiBaru);
  return { ok: true };
});
