import { revalidateTag } from "next/cache";
import { route } from "@/lib/api-handler";
import { AppError } from "@/server/errors";
import { getAkun, type SessionPayload } from "@/server/services/auth";
import {
  daftarTujuan,
  kelolaTujuan,
  perubahanTujuan,
} from "@/server/services/tujuan";

async function cekAdmin(session: SessionPayload) {
  const akun = await getAkun(session.userId);
  if (session.role !== "ADMIN" || akun.role !== "ADMIN" || !akun.aktif)
    throw new AppError(
      "DITOLAK",
      "Hanya admin aktif yang dapat mengelola tujuan.",
      403,
    );
}

export const GET = route(async ({ req, session }) => {
  const semua = req.nextUrl.searchParams.get("semua") === "1";
  if (semua) await cekAdmin(session);
  return daftarTujuan(semua);
});

export const POST = route(async ({ req, session }) => {
  await cekAdmin(session);
  const data = perubahanTujuan.parse(await req.json());
  const tujuan = await kelolaTujuan(data);
  revalidateTag("analitik-timbang", { expire: 0 });
  return tujuan;
});
