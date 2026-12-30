import { LampiranArtikel } from "@/components/LampiranArtikel";
import { SITE } from "@/lib/site";
import { DataTerstruktur } from "@/components/DataTerstruktur";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { bacaTerbit, daftarTerbit } from "@/server/services/publikasi";

// Artikel baru tetap dapat dibuka tanpa deploy ulang.
export const dynamic = "force-static";

export async function generateStaticParams() {
  const terbaru = await daftarTerbit().limit(20);
  return terbaru.map(({ id }) => ({ id: String(id) }));
}

type Props = { params: Promise<{ id: string }> };
const baca = cache(async (id: string) => {
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) notFound();
  const artikel = await bacaTerbit(Number(id));
  if (!artikel) notFound();
  return artikel;
});

export async function generateMetadata({ params }: Props) {
  const a = await baca((await params).id);
  return {
    title: a.judul + " | TPA Putri Cempo",
    description: a.ringkasan,
    openGraph: {
      type: "article",
      title: a.judul,
      description: a.ringkasan,
      url: `/publikasi/${a.id}`,
      publishedTime: a.terbitPada?.toISOString(),
      modifiedTime: a.diperbarui.toISOString(),
    },
    alternates: { canonical: `/publikasi/${a.id}` },
  };
}

export default async function Detail({ params }: Props) {
  const a = await baca((await params).id);
  return (
    <article className="max-w-3xl mx-auto px-5 py-12">
      <DataTerstruktur
        data={{
          "@type": "Article",
          headline: a.judul,
          description: a.ringkasan,
          mainEntityOfPage: SITE.url + "/publikasi/" + a.id,
          inLanguage: "id-ID",
          datePublished: a.terbitPada?.toISOString(),
          dateModified: a.diperbarui.toISOString(),
          author: { "@type": "Organization", name: SITE.nama, url: SITE.url },
          publisher: {
            "@type": "Organization",
            name: SITE.nama,
            url: SITE.url,
          },
        }}
      />
      <Link href="/publikasi" className="text-light-secondary hover:underline">
        ← Semua publikasi
      </Link>
      <h1 className="text-3xl sm:text-4xl font-bold text-deep-forest mt-7">
        {a.judul}
      </h1>
      <p className="mt-4 text-sm text-light-on-surface-variant">
        TPA Putri Cempo ·{" "}
        <time dateTime={a.terbitPada?.toISOString()}>
          {a.terbitPada?.toLocaleDateString("id-ID", {
            dateStyle: "long",
            timeZone: "Asia/Jakarta",
          })}
        </time>
      </p>
      <p className="text-xl leading-relaxed mt-8">{a.ringkasan}</p>
      <div className="mt-6 border-t border-light-outline-variant pt-6 whitespace-pre-wrap leading-8">
        {a.isi}
      </div>
      {a.lampiran && (
        <div className="mt-8">
          <LampiranArtikel file={a.lampiran} />
        </div>
      )}
    </article>
  );
}
