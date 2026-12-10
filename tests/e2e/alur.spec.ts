import { expect, test } from "@playwright/test";

const USER = process.env.E2E_USER ?? "admin.tes";
const PASS = process.env.E2E_PASS ?? "Sandi-Tes-123";

test("login gagal menampilkan pesan generik", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/Nama Pengguna/).fill(USER);
  await page.getByLabel(/Kata Sandi/).fill("salah-sekali");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByText(/Nama pengguna atau kata sandi tidak sesuai/)).toBeVisible();
});

test("alur utama: login → loket → timbang → data diterima → detail → koreksi → riwayat", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/); // belum login → diarahkan ke login

  await page.getByLabel(/Nama Pengguna/).fill(USER);
  await page.getByLabel(/Kata Sandi/).fill(PASS);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "Dashboard Operasional" })).toBeVisible();
  await page.screenshot({ path: "test-results/dashboard.png", fullPage: true });

  await page.getByRole("link", { name: "Loket Penimbangan" }).click();
  await page.getByLabel("Nomor Polisi").fill("AA 1945 YF".toLowerCase().replace(/ /g, ""));
  await page.getByRole("button", { name: "Muat Data Kendaraan" }).click();
  await expect(page.getByRole("heading", { name: "Data Kendaraan" })).toBeVisible();
  await page.getByRole("button", { name: /Baca Timbangan/ }).click();
  await expect(page.getByText(/Ritase ke-1 hari ini/)).toBeVisible();
  await page.screenshot({ path: "test-results/loket.png", fullPage: true });
  await page.getByRole("button", { name: "Simpan Transaksi" }).click();
  await expect(page.getByRole("heading", { name: "Data Diterima" })).toBeVisible();
  await expect(page.getByText(/TKT-\d{8}-0001/).first()).toBeVisible();

  await page.getByRole("link", { name: /Lihat Detail/ }).click();
  await expect(page.getByText("Terarsip").first()).toBeVisible();
  await page.getByRole("button", { name: "Koreksi Netto" }).click();
  await page.getByLabel(/Berat Netto Baru/).fill("1234");
  await page.getByLabel(/Alasan Koreksi/).fill("Salah baca indikator");
  await page.getByRole("button", { name: "Simpan Koreksi" }).click();
  await expect(page.getByText("Terkoreksi").first()).toBeVisible();
  await expect(page.getByText("Salah baca indikator")).toBeVisible();
  await page.screenshot({ path: "test-results/detail.png", fullPage: true });

  await page.getByRole("link", { name: "Riwayat Penimbangan" }).click();
  await expect(page.getByRole("heading", { name: "Riwayat Penimbangan" })).toBeVisible();
  await expect(page.getByRole("table")).toContainText("TKT-");
  await page.getByRole("link", { name: "Data Kendaraan" }).click();
  await expect(page.getByText("Total Kendaraan Terdaftar")).toBeVisible();
  await page.screenshot({ path: "test-results/kendaraan.png", fullPage: true });
});

test("plat tidak ditemukan menampilkan pesan jelas + pencarian alternatif", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/Nama Pengguna/).fill(USER);
  await page.getByLabel(/Kata Sandi/).fill(PASS);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.getByRole("link", { name: "Loket Penimbangan" }).click();
  await page.getByLabel("Nomor Polisi").fill("ZZ 0000 ZZ");
  await page.getByRole("button", { name: "Muat Data Kendaraan" }).click();
  await expect(page.getByText(/tidak ditemukan di data kendaraan/)).toBeVisible();
});
