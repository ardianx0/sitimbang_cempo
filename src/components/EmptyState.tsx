import type { ReactNode } from "react";
import { Icon } from "./Icon";

export function EmptyState({ icon = "inbox", judul, deskripsi, aksi }: { icon?: string; judul: string; deskripsi?: string; aksi?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container text-light-on-surface-variant">
        <Icon name={icon} className="text-[24px]" />
      </span>
      <p className="font-title text-title-md text-light-on-surface">{judul}</p>
      {deskripsi && <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">{deskripsi}</p>}
      {aksi && <div className="mt-2">{aksi}</div>}
    </div>
  );
}
