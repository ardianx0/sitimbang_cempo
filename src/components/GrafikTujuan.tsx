import { formatAngka, formatBerat, formatPersen } from "@/lib/format";
import type { getRingkasan } from "@/server/services/dashboard";

type Distribusi = Awaited<ReturnType<typeof getRingkasan>>["perTujuan"];

const warna = [
  "bg-brand-green",
  "bg-amber-500",
  "bg-blue-600",
  "bg-violet-500",
  "bg-cyan-600",
  "bg-rose-500",
  "bg-lime-600",
  "bg-orange-500",
];
export function GrafikTujuan({ data }: { data: Distribusi }) {
  const total = data.reduce((jumlah, x) => jumlah + x.kg, 0);
  const bagian = data
    .filter((x) => x.tujuan || x.ritase > 0)
    .map((x) => ({
      ...x,
      warna: x.urutan ? warna[(x.urutan - 1) % warna.length] : "bg-slate-400",
      persen: total ? (x.kg * 100) / total : 0,
    }));

  return (
    <>
      <div
        aria-hidden="true"
        className="flex h-5 overflow-hidden rounded-full bg-light-surface-container"
      >
        {bagian.map((x) => (
          <div
            key={x.tujuan ?? "kosong"}
            className={x.warna}
            style={{ width: x.persen + "%" }}
          />
        ))}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {bagian.map((x) => (
          <li key={x.tujuan ?? "kosong"}>
            <div className="flex items-center gap-2 wrap-anywhere text-sm font-semibold">
              <span
                aria-hidden="true"
                className={`size-3 rounded-full ${x.warna}`}
              />
              {x.nama}
            </div>
            <div className="mt-1 text-lg font-semibold tabular-nums">
              {formatBerat(x.kg)}
            </div>
            <p className="text-sm text-light-on-surface-variant">
              {formatAngka(x.ritase)} ritase
              {total > 0 && ` · ${formatPersen(x.persen)} dari berat total`}
            </p>
          </li>
        ))}
      </ul>
      {!total && (
        <p className="text-sm text-light-on-surface-variant">
          Belum ada penimbangan pada periode ini.
        </p>
      )}
      {data.some((x) => !x.tujuan && x.ritase) && (
        <p className="text-sm text-light-on-surface-variant">
          Transaksi tanpa tujuan tetap masuk dalam berat total.
        </p>
      )}
    </>
  );
}
