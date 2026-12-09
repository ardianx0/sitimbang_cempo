import { eq } from "drizzle-orm";
import { db, dbPool } from "@/server/db/client";
import { armada, koreksiTransaksi, tiketCounter, transaksiTimbang, users } from "@/server/db/schema";

export const adaDb = !!process.env.TEST_DATABASE_URL;

export async function kosongkanTransaksi() {
  await db.delete(koreksiTransaksi);
  await db.delete(transaksiTimbang);
  await db.delete(tiketCounter);
}
export async function penggunaUji() {
  const [u] = await db.select().from(users).where(eq(users.username, "admin.tes"));
  return { userId: u.id, nama: u.nama };
}
export async function ambilArmada(n: number, opsi: { denganPlat?: boolean } = {}) {
  const rows = await db.select().from(armada).limit(2000);
  return rows.filter((a) => (opsi.denganPlat === false ? !a.noPol : !!a.noPol && a.beratKosongKg)).slice(0, n);
}
export async function tutupDb() {
  await dbPool.end();
}
