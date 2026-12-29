import { route } from "@/lib/api-handler";
import { db } from "@/server/db/client";
import { desktopDevice, users } from "@/server/db/schema";
import { getAkun, type SessionPayload } from "@/server/services/auth";
import { AppError } from "@/server/errors";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
async function admin(session: SessionPayload) {
  const akun = await getAkun(session.userId);
  if (akun.role !== "ADMIN" || !akun.aktif)
    throw new AppError("DITOLAK", "Akses ditolak.", 403);
}
export const GET = route(async ({ session }) => {
  await admin(session);
  const items = await db
    .select({
      id: desktopDevice.id,
      nama: users.nama,
      aktif: desktopDevice.aktif,
      lastSeen: desktopDevice.lastSeen,
    })
    .from(desktopDevice)
    .innerJoin(users, eq(users.id, desktopDevice.operatorId))
    .orderBy(desc(desktopDevice.lastSeen));
  return { items };
});
export const PATCH = route(async ({ session, req }) => {
  await admin(session);
  const { id, aktif } = z
    .object({ id: z.uuid(), aktif: z.boolean() })
    .parse(await req.json());
  const [row] = await db
    .update(desktopDevice)
    .set({ aktif })
    .where(eq(desktopDevice.id, id))
    .returning();
  if (!row) throw new AppError("LOKET", "Perangkat tidak ditemukan.", 404);
  return row;
});
export const POST = route(async ({ session, req }) => {
  await admin(session);
  const { id } = z.object({ id: z.uuid() }).parse(await req.json());
  await db
    .insert(desktopDevice)
    .values({ id, operatorId: session.userId })
    .onConflictDoNothing();
  const [row] = await db
    .select()
    .from(desktopDevice)
    .where(eq(desktopDevice.id, id));
  if (!row.aktif || row.operatorId !== session.userId)
    throw new AppError(
      "LOKET",
      "Perangkat tidak diizinkan. Hubungi admin pusat.",
      403,
    );
  return { id };
});
