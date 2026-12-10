"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";
import { Button } from "./Button";

export function Modal({ buka, onTutup, judul, deskripsi, children, lebar = "max-w-lg" }: { buka: boolean; onTutup: () => void; judul: string; deskripsi?: string; children: ReactNode; lebar?: string }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!buka) return;
    const prev = document.activeElement as HTMLElement | null;
    const f = ref.current?.querySelector<HTMLElement>("input:not([readonly]),select,textarea,button");
    f?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onTutup();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [buka, onTutup]);
  if (!buka) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div className="absolute inset-0 bg-text-primary/50" onClick={onTutup} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} className={`relative w-full ${lebar} max-h-[90vh] overflow-y-auto bg-light-surface rounded-xl border border-light-outline-variant shadow-xl`}>
        <header className="flex items-start justify-between gap-3 p-5 border-b border-light-outline-variant">
          <div>
            <h2 id={id} className="font-headline text-headline-md text-light-on-surface">{judul}</h2>
            {deskripsi && <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">{deskripsi}</p>}
          </div>
          <button type="button" aria-label="Tutup" onClick={onTutup} className="p-1 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"><Icon name="close" className="text-[20px]" /></button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ buka, onTutup, onKonfirmasi, judul, pesan, labelKonfirmasi = "Lanjutkan", bahaya, loading }: { buka: boolean; onTutup: () => void; onKonfirmasi: () => void; judul: string; pesan: ReactNode; labelKonfirmasi?: string; bahaya?: boolean; loading?: boolean }) {
  return (
    <Modal buka={buka} onTutup={onTutup} judul={judul} lebar="max-w-md">
      <div className="flex flex-col gap-5">
        <div className="font-body text-body-md text-light-on-surface">{pesan}</div>
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onTutup}>Batal</Button>
          <Button variant={bahaya ? "danger" : "primary"} loading={loading} onClick={onKonfirmasi}>{labelKonfirmasi}</Button>
        </div>
      </div>
    </Modal>
  );
}
