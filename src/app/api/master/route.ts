import { route } from "@/lib/api-handler";
import { dataMaster } from "@/server/services/armada";

export const GET = route(async () => dataMaster());
