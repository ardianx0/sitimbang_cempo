import { route } from "@/lib/api-handler";
import { getAkun } from "@/server/services/auth";

export const GET = route(async ({ session }) => getAkun(session.userId));
