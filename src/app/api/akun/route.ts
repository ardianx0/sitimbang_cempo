import { route } from "@/lib/api-handler";
import { getAkun, ubahProfil } from "@/server/services/auth";
import { profilSchema } from "@/server/validators";

export const GET = route(async ({ session }) => getAkun(session.userId));
export const PATCH = route(async ({ req, session }) => ubahProfil(session.userId, profilSchema.parse(await req.json())));
