import { SITE } from "@/lib/site";
import type { MetadataRoute } from "next";
import { isNotNull } from "drizzle-orm";
import { db } from "@/server/db/client";
import { artikel } from "@/server/db/schema";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const situs = SITE.url;
  const terbit = await db
    .select({ id: artikel.id, diperbarui: artikel.diperbarui })
    .from(artikel)
    .where(isNotNull(artikel.terbitPada))
    .orderBy(artikel.id);

  return [
    { url: situs + "/" },
    { url: situs + "/analitik" },
    { url: situs + "/publikasi" },
    ...terbit.map(({ id, diperbarui }) => ({
      url: `${situs}/publikasi/${id}`,
      lastModified: diperbarui,
    })),
  ];
}
