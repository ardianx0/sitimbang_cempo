import Link from "next/link";
import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import { Grafik, Ringkasan, PERIODE } from "@/components/Analitik";
import { HeaderPublik } from "@/components/HeaderPublik";
import { formatTanggalStr, hariIniWIB } from "@/lib/format";
import { getRingkasan, getDistribusi, getGrafik, rentang, type Periode } from "@/server/services/dashboard";

export const metadata = {
  title: "Analitik Penimbangan Sampah | TPA Putri Cempo Surakarta",
  description: "Pantau berat sampah, ritase kendaraan, tren bulanan, dan volume per kecamatan di TPA Putri Cempo Surakarta.",
  alternates: { canonical: "/analitik" },
};

const ringkasan = unstable_cache(getRingkasan, ["ringkasan-tujuan-v3"], { revalidate: 60, tags: ["analitik-timbang"] });
const tren = unstable_cache(getGrafik, ["tren-v1"], { revalidate: 60, tags: ["analitik-timbang"] });
const distribusi = unstable_cache(getDistribusi, ["distribusi-v1"], { revalidate: 60, tags: ["analitik-timbang"] });

async function muatGrafik(periode: Periode, hari: string) {
  const [grafik, rincian] = await Promise.all([tren(hari), distribusi(periode, hari)]);
  return { ...grafik, ...rincian };
}

function gagal(error: unknown) {
  console.error("Gagal memuat analitik", error);
  return null;
}

function Gagal({ periode }: { periode: Periode }) {
  return <p role="alert">Data belum dapat dimuat. <a className="underline" href={`/analitik?periode=${periode}`}>Coba lagi</a></p>;
}

async function GrafikPublik({ hasil, periode }: {
  hasil: Promise<Awaited<ReturnType<typeof muatGrafik>> | null>;
  periode: Periode;
}) {
  const data = await hasil;
  return data ? <Grafik data={data} periode={periode} /> : <Gagal periode={periode} />;
}

export default async function HalamanAnalitik({ searchParams }: PageProps<"/analitik">) {
  const { periode } = await searchParams;
  const pilihan = PERIODE.find((p) => p.v === periode) ?? PERIODE[0];
  const hari = hariIniWIB();
  const dari = rentang(pilihan.v, hari).dari;
  const kartu = ringkasan(pilihan.v, hari).catch(gagal);
  const grafik = muatGrafik(pilihan.v, hari).catch(gagal);
  const data = await kartu;
  return (
    <>
      <HeaderPublik />
      <main className="halaman-publik max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
          <div>
            <h1 className="font-headline text-headline-lg text-deep-forest">Analitik Penimbangan</h1>
            {data && <p className="text-body-md text-light-on-surface-variant mt-2">
              TPA Putri Cempo · {formatTanggalStr(dari)}
              {dari !== hari && ` – ${formatTanggalStr(hari)}`} · WIB
            </p>}
          </div>
          <nav aria-label="Periode" className="flex rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface">
            {PERIODE.map(({ v, l }) => (
              <Link key={v} href={`/analitik?periode=${v}`} scroll={false}
                aria-current={pilihan.v === v ? "page" : undefined}
                className={`px-3 py-2 text-label-md ${pilihan.v === v ? "bg-light-primary text-light-on-primary" : "hover:bg-pale-green"}`}>
                {l}
              </Link>
            ))}
          </nav>
        </div>
        {data ? <Ringkasan data={data} periode={pilihan.v} /> : <Gagal periode={pilihan.v} />}
        <Suspense key={pilihan.v} fallback={<Grafik periode={pilihan.v} />}>
          <GrafikPublik hasil={grafik} periode={pilihan.v} />
        </Suspense>
      </main>
    </>
  );
}
