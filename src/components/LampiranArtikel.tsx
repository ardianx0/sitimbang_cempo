import { dokumenPublik } from "@/lib/dokumen-publik";
import { Icon } from "./Icon";

export function LampiranArtikel({ file }: { file: string | null }) {
  const pdf = dokumenPublik.find((d) => d.file === file);
  if (!pdf) return null;
  return (
    <a
      href={`/aset/${pdf.file}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg bg-pale-green px-3 py-2 text-sm font-medium text-deep-forest hover:underline"
    >
      <Icon name="picture_as_pdf" />
      Buka PDF · {pdf.nama}
      <Icon name="open_in_new" />
    </a>
  );
}
