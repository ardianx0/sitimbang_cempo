import type { ReactNode } from "react";

export function PageHeader({ judul, deskripsi, lencana, aksi }: { judul: string; deskripsi?: string; lencana?: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-headline text-headline-lg text-light-on-surface">{judul}</h1>
          {lencana}
        </div>
        {deskripsi && <p className="font-body text-body-md text-light-on-surface-variant">{deskripsi}</p>}
      </div>
      {aksi && <div className="flex flex-wrap items-center gap-2.5 no-print">{aksi}</div>}
    </div>
  );
}

export const LencanaHijau = ({ children }: { children: ReactNode }) => (
  <span className="px-2.5 py-0.5 rounded-full bg-pale-green border border-light-green text-deep-forest font-label text-label-sm">{children}</span>
);

/** Kop yang hanya tampil saat dicetak (Export PDF = halaman cetak dengan print-CSS). */
export function KopCetak({ judul, keterangan }: { judul: string; keterangan?: string }) {
  return (
    <div className="hidden print:block border-b border-light-outline pb-3 mb-3">
      <p className="font-label text-label-sm text-light-on-surface-variant">UPTD TPA Putri Cempo · Dinas Lingkungan Hidup Kota Surakarta</p>
      <h1 className="font-headline text-headline-md text-deep-forest">{judul}</h1>
      {keterangan && <p className="font-body text-body-sm text-light-on-surface-variant">{keterangan}</p>}
    </div>
  );
}
