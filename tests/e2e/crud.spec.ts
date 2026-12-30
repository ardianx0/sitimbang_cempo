import { expect, test, type APIRequestContext } from "@playwright/test";
import ExcelJS from "exceljs";
import { randomUUID } from "node:crypto";

const username = process.env.E2E_USER ?? "admin.tes";
const sandi = process.env.E2E_PASS ?? "Sandi-Tes-123";
const masuk = (api: APIRequestContext, password = sandi) =>
  api.post("/api/auth/login", { data: { username, password } });

test.beforeEach(async ({ page }) => {
  expect(await masuk(page.request)).toBeOK();
});

test("kelompok dan armada dapat dikelola hingga dinonaktifkan atau dihapus", async ({ page }) => {
  const api = page.request;
  const nama = "Kelompok " + randomUUID();
  const grup = await api.post("/api/kelompok", { data: { nama } });
  expect(grup.status()).toBe(201);
  const { id: kelompokId } = await grup.json();
  const data = { kelompokId, noPol: "AD 9012 QA", beratKosongKg: 3200 };
  const baru = await api.post("/api/armada", { data });
  expect(baru.status()).toBe(201);
  const { id } = await baru.json();
  const url = "/api/armada/" + id;
  const ubah = { ...data, noPol: "AD 9013 QA", beratKosongKg: 3300 };
  expect(await api.patch(url, { data: ubah })).toBeOK();
  expect(await (await api.get(url)).json()).toMatchObject(ubah);
  const cari = async (plat: string) => (await (await api.get("/api/armada/cari?plat=" + plat)).json()).hasil;
  expect(await cari("AD9012QA")).not.toContainEqual(expect.objectContaining({ id }));
  expect(await cari("ad9013qa")).toContainEqual(expect.objectContaining({ id }));
  expect(await api.patch(url, { data: { status: "PERAWATAN" } })).toBeOK();
  expect(await (await api.get(url)).json()).toMatchObject({ status: "PERAWATAN" });
  expect(await api.delete(url)).toBeOK();
  expect((await api.get(url)).status()).toBe(404);
  const edit = { nama: nama + " revisi", aktif: false };
  expect(await api.patch("/api/kelompok/" + kelompokId, { data: edit })).toBeOK();
  expect((await (await api.get("/api/kelompok")).json()).items)
    .toContainEqual(expect.objectContaining({ ...edit, id: kelompokId, jumlahArmada: 0 }));
});

test("penambahan kelompok bersamaan mendapat kode berbeda", async ({ page }) => {
  const hasil = await Promise.all(Array.from({ length: 6 }, () =>
    page.request.post("/api/kelompok", { data: { nama: "Uji " + randomUUID(), aktif: false } })));
  for (const r of hasil) expect(r.status()).toBe(201);
  const kode = await Promise.all(hasil.map(async r => (await r.json()).kode));
  expect(new Set(kode).size).toBe(hasil.length);
});

test("penambahan dan pemindahan armada bersamaan mendapat urutan berbeda", async ({ page }) => {
  const api = page.request;
  const grup = await api.post("/api/kelompok", { data: { nama: "Uji " + randomUUID() } });
  const { id: kelompokId } = await grup.json();
  const hasil = await Promise.all(Array.from({ length: 6 }, (_, i) =>
    api.post("/api/armada", { data: { kelompokId, noPol: "AD 830" + i + " QA" } })));
  for (const r of hasil) expect(r.status()).toBe(201);
  const rows = await Promise.all(hasil.map(r => r.json()));
  try {
    expect(new Set(rows.map(r => r.urutan)).size).toBe(rows.length);
    const tujuan = await api.post("/api/kelompok", { data: { nama: "Tujuan " + randomUUID() } });
    expect(tujuan.status()).toBe(201);
    const { id } = await tujuan.json();
    const pindah = await Promise.all(rows.map(r => api.patch("/api/armada/" + r.id, {
      data: { kelompokId: id, noPol: r.noPol },
    })));
    for (const r of pindah) expect(r).toBeOK();
    const baru = await Promise.all(pindah.map(r => r.json()));
    expect(baru.every(r => r.kelompokId === id)).toBe(true);
    expect(new Set(baru.map(r => r.urutan)).size).toBe(rows.length);
  } finally {
    for (const row of rows) expect(await api.delete("/api/armada/" + row.id)).toBeOK();
  }
});

test("profil dan sandi akun uji dapat diganti dan dipulihkan", async ({ page, request }) => {
  test.skip(username !== "admin.tes" || !!process.env.E2E_PASS, "Khusus akun seed tes");
  const api = page.request;
  const awal = await (await api.get("/api/akun")).json();
  expect(awal).not.toHaveProperty("passwordHash");
  const baru = randomUUID();
  const ganti = (sandiLama: string, sandiBaru: string) =>
    api.post("/api/akun/password", { data: { sandiLama, sandiBaru, konfirmasi: sandiBaru } });
  try {
    expect(await api.patch("/api/akun", { data: { ...awal, nama: "Admin Uji" } })).toBeOK();
    expect((await (await api.get("/api/akun")).json()).nama).toBe("Admin Uji");
    expect(await ganti(sandi, baru)).toBeOK();
    try {
      expect(await masuk(request, baru)).toBeOK();
    } finally {
      expect(await ganti(baru, sandi)).toBeOK();
    }
  } finally {
    expect(await api.patch("/api/akun", { data: awal })).toBeOK();
  }
  expect(await masuk(api)).toBeOK();
  expect(await api.post("/api/auth/logout")).toBeOK();
  expect((await api.get("/api/akun")).status()).toBe(401);
});

for (const [url, sheet] of [
  ["armada/export", "Data Kendaraan"],
  ["transaksi/export", "Penimbangan"],
  ["dashboard/export?periode=bulan", "Ringkasan"],
  ["laporan/form-harian?tanggal=2026-01-01", "Form Harian"],
]) {
  test("ekspor Excel " + sheet, async ({ page, request }) => {
    const path = "/api/" + url;
    expect((await request.get(path)).status()).toBe(401);
    const res = await page.request.get(path);
    expect(res).toBeOK();
    expect(res.headers()["content-disposition"]).toContain(".xlsx");
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Uint8Array.from(await res.body()).buffer);
    expect(wb.getWorksheet(sheet)?.actualRowCount).toBeGreaterThan(1);
  });
}

test("publikasi dari draf sampai dihapus, termasuk sitemap", async ({ page, request }) => {
  const judul = "Artikel " + randomUUID();
  await page.goto("/kelola-publikasi");
  await page.getByRole("button", { name: /Tambah artikel/ }).click();
  await page.locator('[name="judul"]').fill(judul);
  await page.locator('[name="ringkasan"]').fill("Ringkasan pengolahan sampah");
  await page.locator('[name="isi"]').fill("Isi informasi untuk pengunjung.");
  const cari = page.getByLabel("Cari artikel");
  const simpan = async (status: string) => {
    await page.locator('[name="status"]').selectOption(status);
    await page.getByRole("button", { name: "Simpan artikel" }).click();
    await cari.fill(judul);
    await expect(page.getByRole("heading", { name: judul })).toBeVisible();
  };
  const publik = async () => (await request.get("/publikasi")).text();
  const sitemap = async () => (await request.get("/sitemap.xml")).text();
  await simpan("draf");
  expect(await publik()).not.toContain(judul);
  const admin = await (await page.request.get("/kelola-publikasi")).text();
  expect(admin).toContain(judul);
  expect(admin).not.toContain("Isi informasi untuk pengunjung.");
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(page.locator('[name="isi"]')).toHaveValue("Isi informasi untuk pengunjung.");
  await simpan("terbit");
  const daftar = await publik();
  expect(daftar).toContain(judul);
  const path = await page.getByRole("link", { name: "Lihat artikel" }).getAttribute("href");
  if (!path) throw new Error("Tautan publik tidak tersedia");
  expect(daftar).toContain(path);
  expect(await sitemap()).toContain(path);
  expect(await (await request.get("/")).text()).toContain(path);
  const detail = await (await request.get(path)).text();
  expect(detail).toContain("Isi informasi untuk pengunjung.");
  const schema = detail.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
  expect(JSON.parse(schema ?? "{}")).toMatchObject({ "@type": "Article", headline: judul });
  await page.getByRole("button", { name: "Edit" }).click();
  await simpan("draf");
  expect(await publik()).not.toContain(judul);
  expect(await sitemap()).not.toContain(path);
  expect(await (await request.get("/")).text()).not.toContain(judul);
  expect((await request.get(path)).status()).toBe(404);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByRole("heading", { name: judul })).toHaveCount(0);
});
