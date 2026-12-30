import { desc, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/server/db/client";
import { artikel, users } from "@/server/db/schema";
import { filterAdminAktif } from "./admin";
import { Editor } from "./Editor";

export default async function KelolaPublikasi() {
  const admin = await filterAdminAktif();
  const { id, judul, ringkasan, lampiran, terbitPada, diperbarui } = artikel;
  // LEFT JOIN membedakan admin tanpa artikel dari sesi yang sudah dicabut.
  const baris = await db
    .select({
      item: { id, judul, ringkasan, lampiran, terbitPada, diperbarui },
    })
    .from(users)
    .leftJoin(artikel, sql`true`)
    .where(admin)
    .orderBy(desc(diperbarui), desc(id));
  if (!baris.length) redirect("/login");
  return <Editor daftar={baris.flatMap(({ item }) => (item ? [item] : []))} />;
}
