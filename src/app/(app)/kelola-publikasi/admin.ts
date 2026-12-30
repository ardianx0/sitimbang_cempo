import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { users } from "@/server/db/schema";
import { verifikasiToken } from "@/server/services/auth";

export async function filterAdminAktif() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const sesi = token && (await verifikasiToken(token));
  if (!sesi || sesi.role !== "ADMIN") redirect("/login");
  return and(
    eq(users.id, sesi.userId),
    eq(users.aktif, true),
    eq(users.role, "ADMIN"),
  );
}

export async function wajibAdmin() {
  const admin = await filterAdminAktif();
  const [akun] = await db.select({ id: users.id }).from(users).where(admin);
  if (!akun) redirect("/login");
}
