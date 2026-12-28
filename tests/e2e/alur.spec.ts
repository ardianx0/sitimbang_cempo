import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";

const USER = process.env.E2E_USER ?? "admin.tes";
const PASS = process.env.E2E_PASS ?? "Sandi-Tes-123";
const DB = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL ?? "";

async function platUnik(tanpaTara = false): Promise<string> {
  const c = new Client({ connectionString: DB });
  await c.connect();
  const cari = () => c.query(`select no_pol from armada where no_pol is not null and ${tanpaTara ? "berat_kosong_kg is null" : "berat_kosong_kg is not null"} group by no_pol having count(*)=1 order by no_pol ${tanpaTara ? "desc" : ""} limit 1`);
  let r = await cari();
  if (!r.rows[0] && tanpaTara) {
    // Tes ini menyimpan berat kosong ke master; kosongkan satu armada agar tes dapat diulang.
    await c.query("update armada set berat_kosong_kg = null where id = (select id from armada where no_pol is not null group by no_pol, id having true order by no_pol desc limit 1)");
    r = await cari();
  }
  await c.end();
  return r.rows[0].no_pol as string;
}

async function masuk(page: Page, mode: "simulasi" | "manual") {
  await page.addInitScript((m) => {
    window.localStorage.setItem("sitimbang.timbangan.v1", JSON.stringify(m === "simulasi" ? { mode: "simulasi", autoConnect: true } : { mode: "serial", autoConnect: false }));
  }, mode);
  await page.goto("/login");
  await page.getByLabel(/Nama Pengguna/).fill(USER);
  await page.getByLabel(/Kata Sandi/).fill(PASS);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test("landing page publik tampil dan mengarah ke login", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Penimbangan Sampah");
  await page.screenshot({ path: "test-results/landing.png", fullPage: true });
  await page.getByRole("link", { name: "Masuk Petugas" }).first().click();
  await expect(page).toHaveURL(/\/login/);
});

test("login gagal menampilkan pesan generik; halaman terproteksi diarahkan ke login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel(/Nama Pengguna/).fill(USER);
  await page.getByLabel(/Kata Sandi/).fill("salah-sekali");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByText(/Nama pengguna atau kata sandi tidak sesuai/)).toBeVisible();
});

test("Loket (timbangan terhubung/simulasi): plat → data kendaraan → berat otomatis → simpan → kembali ke input plat", async ({ page }) => {
  const plat = await platUnik();
  await masuk(page, "simulasi");
  await page.getByRole("link", { name: "Loket Penimbangan" }).click();
  await page.getByLabel("Ketik nomor polisi").fill(plat.toLowerCase().replace(/ /g, ""));
  await page.getByLabel("Ketik nomor polisi").press("Enter");
  await expect(page.getByRole("heading", { name: "Data Kendaraan" })).toBeVisible();
  for (const l of ["Asal", "Waktu Masuk", "Nama Sopir", "Berat Kosong (tara)"]) await expect(page.getByText(l, { exact: true })).toBeVisible();
  await expect(page.getByText("Stabil", { exact: true })).toBeVisible({ timeout: 10_000 }); // simulator: belum stabil → stabil
  await expect(page.getByText("= Berat Netto")).toBeVisible();
  await page.screenshot({ path: "test-results/loket.png", fullPage: true });
  await expect(page.getByRole("button", { name: "Simpan Transaksi" })).toBeDisabled();
  await page.getByRole("radio", { name: /Waste Processing/ }).check();
  await page.getByRole("button", { name: "Simpan Transaksi" }).click();
  const sukses = page.getByRole("status").filter({ hasText: "Transaksi berhasil disimpan" });
  await expect(sukses).toContainText("Waste Processing");
  await expect(sukses).toContainText(/TKT-\d{8}-0001/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Ketik nomor polisi")).toHaveValue("");
  await expect(page.getByLabel("Ketik nomor polisi")).toBeFocused();
});

test("Loket (timbangan belum terhubung): input manual, keterangan bawaan 'Perangkat bermasalah', koreksi & riwayat", async ({ page }) => {
  const plat = await platUnik();
  await masuk(page, "manual");
  await page.getByRole("link", { name: "Loket Penimbangan" }).click();
  await expect(page.getByText(/Timbangan Belum Terhubung/)).toBeVisible();
  await page.getByLabel("Ketik nomor polisi").fill(plat);
  await expect(page.getByRole("heading", { name: "Data Kendaraan" })).toBeVisible();
  await expect(page.getByLabel("Keterangan", { exact: false }).first()).toHaveValue("Perangkat bermasalah");
  const tara = Number((await page.getByText("Berat Kosong (tara)").locator("xpath=following-sibling::dd").innerText()).replace(/\D/g, ""));
  await page.getByLabel("Berat kotor (kg)").fill(String(tara + 1500));
  await expect(page.getByText("1.500 kg").first()).toBeVisible(); // netto = kotor − kosong
  await expect(page.getByRole("button", { name: "Simpan Transaksi" })).toBeDisabled();
  await page.getByRole("radio", { name: /Landfill/ }).check();
  await page.getByRole("button", { name: "Simpan Transaksi" }).click();
  await page.getByRole("link", { name: /Detail & Cetak/ }).click();
  await expect(page.getByText("Terarsip").first()).toBeVisible();
  await expect(page.getByText("Dicatat manual. Keterangan: Perangkat bermasalah")).toBeVisible();
  await page.getByRole("button", { name: "Koreksi Netto" }).click();
  await page.getByLabel(/Berat Netto Baru/).fill("1234");
  await page.getByLabel(/Alasan Koreksi/).fill("Salah baca indikator");
  await page.getByRole("button", { name: "Simpan Koreksi" }).click();
  await expect(page.getByText("Terkoreksi").first()).toBeVisible();
  await page.screenshot({ path: "test-results/detail.png", fullPage: true });
  await page.getByRole("link", { name: "Riwayat Penimbangan" }).click();
  await expect(page.getByRole("table")).toContainText("TKT-");
});

test("Loket: kendaraan tanpa berat kosong memunculkan popup; setelah diisi, tersimpan", async ({ page }) => {
  const plat = await platUnik(true);
  await masuk(page, "manual");
  await page.getByRole("link", { name: "Loket Penimbangan" }).click();
  await page.getByLabel("Ketik nomor polisi").fill(plat);
  await expect(page.getByText(/belum terdata/).first()).toBeVisible();
  await page.getByLabel("Berat kotor (kg)").fill("4000");
  await expect(page.getByRole("button", { name: "Simpan Transaksi" })).toBeDisabled();
  await page.getByRole("radio", { name: /Waste Processing/ }).check();
  await page.getByRole("button", { name: "Simpan Transaksi" }).click();
  const dlg = page.getByRole("dialog", { name: "Berat kosong belum terdata" });
  await expect(dlg).toBeVisible();
  await dlg.getByLabel(/Berat Kosong/).fill("2500");
  await dlg.getByRole("button", { name: "Lanjutkan Simpan" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Transaksi berhasil disimpan" })).toContainText("1.500 kg");
});

test("Pengaturan Akun: panel koneksi timbangan tersedia; plat tidak ditemukan memberi pesan jelas", async ({ page }) => {
  await masuk(page, "simulasi");
  await page.getByRole("link", { name: "Pengaturan Akun" }).click();
  await expect(page.getByRole("heading", { name: "Koneksi Timbangan (RS232)" })).toBeVisible();
  await page.getByRole("button", { name: "Tes Koneksi" }).click();
  await expect(page.getByText(/Terhubung dan menerima data/)).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: "test-results/pengaturan.png", fullPage: true });
  await page.getByRole("link", { name: "Loket Penimbangan" }).click();
  await page.getByLabel("Ketik nomor polisi").fill("ZZ 0000 ZZ");
  await expect(page.getByText(/tidak ditemukan/)).toBeVisible();
});

test("login sebelum JavaScript siap tetap membuka dashboard dengan sesi aktif", async ({ page }) => {
  await page.route("**/*.js*", (route) => route.request().resourceType() === "script" ? route.abort() : route.continue());
  await page.goto("/login");
  await page.unroute("**/*.js*");
  await page.fill("#username", USER);
  await page.fill("#password", PASS);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard(\?|$)/);
  await expect(page.getByText("Total Armada Terdaftar")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Total Armada Terdaftar")).toBeVisible();
});

test("grafik tujuan ditampilkan di dashboard dan analitik publik", async ({ page }) => {
  await masuk(page, "manual");
  for (const url of ["/dashboard", "/analitik?periode=7hari"]) {
    await page.goto(url);
    const grafik = page.locator("section").filter({ has: page.getByRole("heading", { name: "Tujuan sampah" }) }).last();
    await expect(grafik).toContainText("Waste Processing");
    await expect(grafik).toContainText("Landfill");
    await expect(grafik).toContainText("ritase");
  }
});

test("admin menambah tujuan yang langsung tersedia di loket dan kedua grafik", async ({page}) => {
  await masuk(page,"manual");
  await page.getByRole("link",{name:"Tujuan Sampah"}).click();
  await page.getByRole("button",{name:"Tambah tujuan"}).click();
  const nama = "Pengomposan " + Date.now();
  await page.getByLabel(/Nama tujuan/).fill(nama);
  await page.getByRole("button",{name:"Simpan tujuan"}).click();
  await expect(page.getByText(nama)).toBeVisible();
  await page.goto("/loket");
  const plat=await platUnik();
  await page.getByLabel("Ketik nomor polisi").fill(plat);
  const tara=Number((await page.getByText("Berat Kosong (tara)").locator("xpath=following-sibling::dd").innerText()).replace(/\D/g,""));
  await page.getByLabel("Berat kotor (kg)").fill(String(tara+1000));
  await page.getByRole("radio",{name:nama}).check();
  await page.getByRole("button",{name:"Simpan Transaksi"}).click();
  await expect(page.getByRole("status").filter({hasText:"Transaksi berhasil disimpan"})).toContainText(nama);
  for(const url of ["/dashboard","/analitik"]){
    await page.goto(url);
    const baris=page.getByRole("listitem").filter({hasText:nama});
    await expect(baris).toContainText("1.000 kg");
    await expect(baris).toContainText("1 ritase");
  }
});


test("Loket mencari otomatis dan mendaftarkan pelat baru tanpa pindah halaman", async ({ page }) => {
  await masuk(page, "manual");
  await page.goto("/loket");
  await expect(page.getByRole("button", { name: /Cari Kendaraan|Rute atau sopir/ })).toHaveCount(0);
  const input = page.getByLabel("Ketik nomor polisi");
  const nomor = "ZZ " + String(Date.now()).slice(-4) + " TP";
  await input.fill(nomor.toLowerCase());
  await page.getByRole("button", { name: "Tambah Kendaraan" }).click();
  const form = page.getByRole("dialog", { name: "Tambah Kendaraan" });
  await expect(form.getByLabel("Nomor Polisi")).toHaveValue(nomor);
  await expect(form.locator("#f-klp option").nth(1)).toBeAttached();
  await form.locator("#f-klp").selectOption({ index: 1 });
  await form.getByLabel("Sopir").fill("Petugas uji");
  await page.waitForTimeout(1100);
  await expect(form.getByLabel("Sopir")).toBeFocused();
  await form.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("region", { name: "Data kendaraan" })).toContainText(nomor);
  await input.clear();
  await expect(page.getByRole("heading", { name: "Data Kendaraan" })).toHaveCount(0);
});

test("Loket mengabaikan hasil pencarian lama dan meminta pilihan untuk pelat ganda", async ({ page }) => {
  await masuk(page, "manual");
  await page.goto("/loket");
  await page.route("**/api/armada/cari?*", async route => {
    const plat = new URL(route.request().url()).searchParams.get("plat");
    if (plat === "AD1") await new Promise(resolve => setTimeout(resolve, 1200));
    await route.fulfill({json: {hasil: plat === "AD1" ? [] : [
      {id:"a", noPol:plat, sopir:"Sopir pertama"}, {id:"b", noPol:plat, sopir:"Sopir kedua"},
    ]}});
  });
  const input = page.getByLabel("Ketik nomor polisi");
  await input.fill("AD1");
  await input.press("Enter");
  await expect(page.getByText("Mencari kendaraan…")).toBeVisible();
  await input.fill("AD12");
  await expect(page.getByText("Sopir kedua")).toBeVisible();
  await page.waitForTimeout(1300);
  await expect(page.getByText("Sopir pertama")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Data Kendaraan" })).toHaveCount(0);
});
