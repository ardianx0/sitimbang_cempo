"use client";
import { PER_PAGE_OPTIONS } from "@/lib/constants";
import { formatAngka } from "@/lib/format";

export function Pagination({ page, perPage, total, onPage, onPerPage, label = "data" }: { page: number; perPage: number; total: number; onPage: (p: number) => void; onPerPage?: (n: number) => void; label?: string }) {
  const jumlah = Math.max(1, Math.ceil(total / perPage));
  const dari = total === 0 ? 0 : (page - 1) * perPage + 1;
  const sampai = Math.min(total, page * perPage);
  const awal = Math.max(1, Math.min(page - 2, jumlah - 4));
  const nomor = Array.from({ length: Math.min(5, jumlah) }, (_, i) => awal + i);
  const btn = "px-3 py-1 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low disabled:bg-light-surface-container disabled:cursor-not-allowed";
  return (
    <div className="px-4 py-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3 bg-light-surface-container-low no-print">
      <div className="flex flex-wrap items-center gap-2">
        {onPerPage && (
          <>
            <span className="font-body text-body-sm text-light-on-surface-variant">Baris per halaman:</span>
            <select aria-label="Jumlah baris per halaman" value={perPage} onChange={(e) => onPerPage(Number(e.target.value))} className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm">
              {PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </>
        )}
        <span className="font-body text-body-sm text-light-on-surface-variant ml-2">Menampilkan {formatAngka(dari)}–{formatAngka(sampai)} dari {formatAngka(total)} {label}</span>
      </div>
      <nav aria-label="Paginasi" className="flex items-center gap-1.5">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
        {nomor.map((n) => (
          <button key={n} type="button" aria-current={n === page ? "page" : undefined} onClick={() => onPage(n)} className={n === page ? "px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm" : btn}>{n}</button>
        ))}
        <button type="button" className={btn} disabled={page >= jumlah} onClick={() => onPage(page + 1)}>Berikutnya</button>
      </nav>
    </div>
  );
}
