import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { getAkun, verifikasiToken } from "@/server/services/auth";

export async function wajibAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const sesi = token && (await verifikasiToken(token));
  if (!sesi || sesi.role !== "ADMIN") redirect("/login");
  const akun = await getAkun(sesi.userId);
  if (!akun.aktif || akun.role !== "ADMIN") redirect("/login");
}
