import { desc } from "drizzle-orm";
import { db } from "@/server/db/client";
import { artikel } from "@/server/db/schema";
import { wajibAdmin } from "./admin";
import { Editor } from "./Editor";

export default async function KelolaPublikasi() {
  await wajibAdmin();
  const daftar = await db
    .select()
    .from(artikel)
    .orderBy(desc(artikel.diperbarui));
  return <Editor daftar={daftar} />;
}
