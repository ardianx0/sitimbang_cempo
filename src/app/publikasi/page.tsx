import { SITE } from "@/lib/site";
import { DataTerstruktur } from "@/components/DataTerstruktur";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { daftarTerbit } from "@/server/services/publikasi";

export const metadata = {
  title: "Publikasi | TPA Putri Cempo Surakarta",
  description:
    "Artikel, kegiatan, dan informasi pengelolaan sampah dari TPA Putri Cempo Surakarta.",
  alternates: { canonical: "/publikasi" },
};

export default async function Publikasi() {
  const daftar = await daftarTerbit();
  return (
    <>
      <DataTerstruktur
        data={{
          "@type": "CollectionPage",
          name: metadata.title,
          description: metadata.description,
          url: SITE.url + "/publikasi",
          inLanguage: "id-ID",
          mainEntity: {
            "@type": "ItemList",
            itemListElement: daftar.map((a, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: a.judul,
              url: SITE.url + "/publikasi/" + a.id,
            })),
          },
        }}
      />
      <div className="bg-gradient-to-br from-deep-forest to-light-secondary text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-14">
          <p className="text-xs uppercase tracking-widest font-semibold text-light-green">
            TPA Putri Cempo · Surakarta
          </p>
          <h1 className="mt-3 text-4xl font-bold">Publikasi</h1>
          <p className="mt-3">
            Kabar kegiatan dan artikel pengelolaan sampah di Putri Cempo.
          </p>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {!daftar.length && (
          <div className="col-span-full rounded-2xl bg-white p-10 text-center">
            <Icon name="article" className="text-4xl text-light-secondary" />
            <p className="mt-3">Belum ada artikel yang diterbitkan.</p>
            <Link
              href="/"
              className="mt-5 inline-block underline text-light-secondary"
            >
              Kembali ke beranda
            </Link>
          </div>
        )}
        {daftar.map((a) => (
          <Link
            key={a.id}
            prefetch={false}
            href={`/publikasi/${a.id}`}
            className="group flex flex-col gap-3 bg-white rounded-2xl p-6 border border-light-outline-variant hover:shadow-md"
          >
            <time
              dateTime={a.terbitPada?.toISOString()}
              className="text-sm text-light-on-surface-variant"
            >
              {a.terbitPada?.toLocaleDateString("id-ID", {
                dateStyle: "long",
                timeZone: "Asia/Jakarta",
              })}
            </time>
            {a.lampiran && (
              <span className="text-xs font-semibold text-light-secondary">
                Lampiran PDF
              </span>
            )}
            <h2 className="text-xl font-bold text-deep-forest group-hover:underline">
              {a.judul}
            </h2>
            <p className="leading-relaxed">{a.ringkasan}</p>
            <span className="mt-auto pt-3 flex items-center gap-2 font-semibold text-light-secondary">
              Baca artikel <Icon name="arrow_forward" />
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
