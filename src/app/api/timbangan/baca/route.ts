import { route } from "@/lib/api-handler";
import { bacaTimbangan } from "@/server/services/transaksi";
import { bacaTimbanganSchema } from "@/server/validators";

/** Mengambil bacaan netto dari ScaleAdapter (simulasi / perangkat) untuk armada terpilih. */
export const POST = route(async ({ req }) => bacaTimbangan(bacaTimbanganSchema.parse(await req.json()).armadaId));
