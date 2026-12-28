import { expect, it } from "vitest";
import {
  bacaTerbit,
  daftarTerbit,
  hapusArtikel,
  masukanArtikel,
  simpanArtikel,
} from "@/server/services/publikasi";

const artikel = {
  judul: "Kegiatan Putri Cempo",
  ringkasan: "Kunjungan",
  isi: "Catatan kegiatan",
  status: "draf",
} as const;

it("menolak isi kosong", () => {
  expect(masukanArtikel.safeParse({ ...artikel, isi: "  " }).success).toBe(
    false,
  );
});

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "draf, penerbitan, perubahan, penarikan, dan penghapusan",
  async () => {
    const [{ id }] = await simpanArtikel(null, artikel);
    expect(await bacaTerbit(id)).toBeUndefined();
    expect((await daftarTerbit()).some((a) => a.id === id)).toBe(false);
    await simpanArtikel(id, { ...artikel, status: "terbit" });
    const terbit = await bacaTerbit(id);
    expect(terbit.terbitPada).toBeInstanceOf(Date);
    await simpanArtikel(id, { ...artikel, status: "terbit", judul: "Koreksi" });
    expect(await daftarTerbit()).toContainEqual(
      expect.objectContaining({
        id,
        judul: "Koreksi",
        terbitPada: terbit.terbitPada,
      }),
    );
    await simpanArtikel(id, artikel);
    expect(await bacaTerbit(id)).toBeUndefined();
    expect(await hapusArtikel(id)).toEqual([{ id }]);
    expect(await simpanArtikel(id, artikel)).toEqual([]);
  },
);
