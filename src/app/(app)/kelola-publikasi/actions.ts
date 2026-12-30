"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { artikel, users } from "@/server/db/schema";
import { filterAdminAktif, wajibAdmin } from "./admin";
import {
  masukanArtikel,
  simpanArtikel,
  hapusArtikel,
} from "@/server/services/publikasi";

export async function bacaUntukEdit(id: number) {
  const admin = await filterAdminAktif();
  if (!z.int32().positive().safeParse(id).success) return null;
  const [baris] = await db
    .select({ item: artikel })
    .from(users)
    .innerJoin(artikel, eq(artikel.id, id))
    .where(admin);
  return baris?.item ?? null;
}

export async function kelola(id: number | null, form: FormData) {
  await wajibAdmin();
  if (!z.int32().positive().nullable().safeParse(id).success)
    return "ID artikel tidak valid.";
  const hapus = form.get("aksi") === "hapus";
  const data = masukanArtikel.safeParse(Object.fromEntries(form));
  try {
    if (hapus && id !== null) {
      if (!(await hapusArtikel(id)).length) return "Artikel sudah dihapus.";
    } else {
      if (!data.success)
        return "Lengkapi judul, ringkasan, isi, dan status artikel.";
      if (!(await simpanArtikel(id, data.data)).length)
        return "Artikel tidak ditemukan.";
    }
  } catch {
    return "Perubahan belum tersimpan. Silakan coba lagi.";
  }
  revalidatePath("/");
  revalidatePath("/kelola-publikasi");
  revalidatePath("/publikasi", "layout");
  revalidatePath("/sitemap.xml");
  return null;
}
