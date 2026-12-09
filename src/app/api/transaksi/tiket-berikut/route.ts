import { route } from "@/lib/api-handler";
import { hariIniWIB } from "@/lib/format";
import { pratinjauTiketBerikut } from "@/server/services/tiket";

export const GET = route(async () => ({ noTiket: await pratinjauTiketBerikut(hariIniWIB()) }));
