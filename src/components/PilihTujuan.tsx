import { useApi } from "@/lib/use-api";
import type { DataTujuan, Tujuan } from "@/lib/tujuan";

export function PilihTujuan({
  nilai,
  pilih,
  sibuk,
}: {
  nilai: Tujuan | null;
  pilih: (nilai: Tujuan) => void;
  sibuk: boolean;
}) {
  const { data, error, reload } = useApi<DataTujuan[]>("/api/tujuan-sampah");
  if (error)
    return (
      <p role="alert">
        Daftar tujuan tidak dapat dimuat.{" "}
        <button type="button" onClick={reload} className="underline">
          Coba lagi
        </button>
      </p>
    );
  if (!data) return <p role="status">Memuat tujuan…</p>;
  return (
    <fieldset disabled={sibuk} className="min-w-0">
      <legend className="mb-2 text-label-md">
        Ke mana sampah dibawa setelah ditimbang?
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {data.map(({ kode, nama, keterangan }) => (
          <label
            key={kode}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-light-outline-variant p-3 has-checked:border-light-secondary has-checked:bg-pale-green"
          >
            <input
              type="radio"
              name="tujuan"
              value={kode}
              required
              checked={nilai === kode}
              onChange={() => pilih(kode)}
              className="size-4 shrink-0 accent-light-secondary"
            />
            <span className="min-w-0 wrap-anywhere text-sm font-semibold text-deep-forest">
              {nama}
              <span className="block text-xs font-normal text-light-on-surface-variant">
                {keterangan}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
