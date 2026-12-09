import { z } from "zod";
import { query, route } from "@/lib/api-handler";
import { cariAlternatif, cariByPlat } from "@/server/services/armada";

const s = z.object({ plat: z.string().optional(), q: z.string().optional() });
/** ?plat= → cocok persis (dinormalisasi; bisa >1 untuk plat ganda). ?q= → pencarian nama rute/sopir. */
export const GET = route(async ({ req }) => {
  const { plat, q } = s.parse(query(req));
  if (plat !== undefined) return cariByPlat(plat);
  return { norm: null, hasil: await cariAlternatif(q ?? "") };
});
