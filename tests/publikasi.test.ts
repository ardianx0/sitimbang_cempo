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

it("hanya menerima dokumen dari daftar PDF publik", () => {
  expect(
    masukanArtikel.safeParse({
      ...artikel,
      lampiran: "https://example.org/file.pdf",
    }).success,
  ).toBe(false);
  expect(
    masukanArtikel.parse({ ...artikel, lampiran: "" }).lampiran,
  ).toBeNull();
});

it.skipIf(!process.env.TEST_DATABASE_URL)(
  "menyimpan dan melepas PDF tanpa menghapus artikel",
  async () => {
    const data = masukanArtikel.parse({
      ...artikel,
      status: "terbit",
      lampiran: "cempo-kajian.pdf",
    });
    const [{ id }] = await simpanArtikel(null, data);
    try {
      expect((await bacaTerbit(id)).lampiran).toBe("cempo-kajian.pdf");
      await simpanArtikel(id, { ...data, lampiran: null });
      expect((await bacaTerbit(id)).lampiran).toBeNull();
    } finally {
      await hapusArtikel(id);
    }
  },
);
