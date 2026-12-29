import { route } from "@/lib/api-handler";
import { atomic, db } from "@/server/db/client";
import { getAkun, type SessionPayload } from "@/server/services/auth";
import { perintah, terima } from "@/server/services/desktop";
import { AppError } from "@/server/errors";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { revalidateTag } from "next/cache";

async function admin(session: SessionPayload) {
  const akun = await getAkun(session.userId);
  if (!akun.aktif || akun.role !== "ADMIN" || session.role !== "ADMIN")
    throw new AppError("DITOLAK", "Akun tidak aktif.", 403);
  return akun;
}
async function cek(id: string, userId: string) {
  const result = await db.execute(
    sql`select 1 from desktop_device where id=${id} and operator_id=${userId} and aktif`,
  );
  if (!result.rows.length)
    throw new AppError("LOKET", "Perangkat tidak diizinkan.", 403);
}
export const GET = route(async ({ req, session }) => {
  const akun = await admin(session);
  const device = z.uuid().parse(req.nextUrl.searchParams.get("device"));
  await cek(device, akun.id);
  await db.execute(
    sql`update desktop_device set last_seen=now() where id=${device} and last_seen<now()-interval '1 minute'`,
  );
  const sejak = z.coerce
    .number()
    .int()
    .nonnegative()
    .parse(req.nextUrl.searchParams.get("sejak") ?? 0);
  const hasil = await db.execute(
    sql`select rev::text as cursor,sumber,kunci,isi from desktop_feed where rev>${sejak} order by rev limit 300`,
  );
  return Response.json(
    { akun, rows: hasil.rows },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
export const POST = route(async ({ req, session }) => {
  const akun = await admin(session);
  const c = perintah.parse(await req.json());
  await cek(c.device, akun.id);
  const hasil = await atomic(() =>
    terima(c, { userId: akun.id, nama: akun.nama }),
  );
  revalidateTag("analitik-timbang", { expire: 0 });
  return hasil;
});
