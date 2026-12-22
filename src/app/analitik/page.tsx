import Link from "next/link";
import { Analitik, PERIODE } from "@/components/Analitik";
import { HeaderPublik } from "@/components/HeaderPublik";
import { formatTanggalStr } from "@/lib/format";
import { getAnalitik } from "@/server/services/dashboard";

export const metadata = { title: "Analitik Penimbangan | TPA Putri Cempo" };

export default async function HalamanAnalitik({ searchParams }: PageProps<"/analitik">) {
  const { periode } = await searchParams;
  const pilihan = PERIODE.find((p) => p.v === periode) ?? PERIODE[0];
  const data = await getAnalitik(pilihan.v).catch((error) => {
    console.error("Gagal memuat analitik", error);
    return null;
  });
  return (
    <>
      <HeaderPublik />
      <main className="halaman-publik max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
          <div>
            <h1 className="font-headline text-headline-lg text-deep-forest">Analitik Penimbangan</h1>
            {data && <p className="text-body-md text-light-on-surface-variant mt-2">
              TPA Putri Cempo · {formatTanggalStr(data.rentang.dari)}
              {data.rentang.dari !== data.hari && ` – ${formatTanggalStr(data.hari)}`} · WIB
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
        {data ? <Analitik data={data} periode={pilihan.v} /> : (
          <p role="alert">Data belum dapat dimuat. <a className="underline" href={`/analitik?periode=${pilihan.v}`}>Coba lagi</a></p>
        )}
      </main>
    </>
  );
}
