import { DatabaseSync } from "node:sqlite";
// Hanya untuk server uji sementara. Proxy lokal menyimulasikan internet terputus.
import http from "node:http";
import { once } from "node:events";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { strict as assert } from "node:assert";
import { _electron as electron } from "playwright";
import executablePath from "electron";
const target = process.env.DESKTOP_TEST_SERVER;
assert.match(target ?? "", /^http:\/\/127\.0\.0\.1:\d+$/);
const home = mkdtempSync(join(tmpdir(), "loket-power-"));
let online = true;
const proxy = http.createServer((req, res) => {
  if (!online) return req.socket.destroy();
  const r = http.request(
    target + req.url,
    { headers: req.headers, method: req.method },
    (x) => {
      res.writeHead(x.statusCode, x.headers);
      x.pipe(res);
    },
  );
  r.on("error", () => res.destroy());
  req.pipe(r);
});
proxy.listen(0, "127.0.0.1");
await once(proxy, "listening");
delete process.env.ELECTRON_RUN_AS_NODE;
let app;
async function launch() {
  app = await electron.launch({
    executablePath,
    args: [
      resolve(
        process.env.DESKTOP_TEST_ASAR === "1"
          ? "release/win-unpacked/resources/app.asar"
          : ".",
      ),
    ],
    env: {
      ...process.env,
      DESKTOP_TEST_HOME: home,
      DESKTOP_TEST_SERVER: "http://127.0.0.1:" + proxy.address().port,
    },
  });
  const page = await app.firstWindow();
  page.setDefaultTimeout(12000);

  page.on("pageerror", (e) => console.error(e.message));
  await page.locator("[name=username]").fill("admin.tes");
  await page.locator("[name=password]").fill("Sandi-Tes-123");
  await page.locator("button").first().click();
  await page.waitForURL("**/dashboard");
  console.log(
    "sebelum loket",
    await page.evaluate(() => window.loket.command("draft")),
  );
  await page.locator('a[href="/loket"]').first().click();
  return page;
}
try {
  let page = await launch();
  const a = await page.evaluate(async () => {
    const r = await fetch("/api/armada?perPage=50");
    const { items } = await r.json();
    for (const x of items)
      if (x.noPol && x.beratKosongKg > 0) {
        const r = await fetch(
          "/api/armada/cari?plat=" + encodeURIComponent(x.noPol),
        );
        if ((await r.json()).hasil.length === 1) return x;
      }
  });
  assert.ok(a);
  online = false;
  await page.locator("#plat").fill(a.noPol);
  await page.locator("#bruto").fill(String(a.beratKosongKg + 500));
  await page.locator("#ket").fill("Uji pemadaman");
  await page.locator('input[value="LANDFILL"]').check();
  await page.getByRole("button", { name: "Simpan Transaksi" }).click();
  const ticket = (
    await page.getByText(/Transaksi berhasil disimpan/).innerText()
  ).match(/TKT-[A-Z0-9-]+/)[0];
  console.log("Tiket lokal", ticket);
  await page.locator("#plat").fill("AD 7777 QA");
  for (let i = 0; i < 40; i++) {
    if (
      (await page.evaluate(() => window.loket.command("draft")))?.plat ===
      "AD 7777 QA"
    )
      break;
    await page.waitForTimeout(50);
  }
  assert.equal(
    (await page.evaluate(() => window.loket.command("draft")))?.plat,
    "AD 7777 QA",
  );

  const stopped = once(app.process(), "exit");
  app.process().kill("SIGKILL");
  await stopped;
  const db = new DatabaseSync(join(home, "loket.sqlite"));
  assert.equal(
    JSON.parse(db.prepare("select v from meta where k='draft'").get().v).plat,
    "AD 7777 QA",
  );
  db.close();
  app = null;
  page = await launch();
  await page.getByRole("button", { name: "Lanjutkan penimbangan" }).click();
  await page.getByText(ticket).first().waitFor();
  await page.waitForFunction(
    () => document.querySelector("#plat")?.value === "AD 7777 QA",
  );
  assert.equal(
    await page.evaluate(
      async () => (await window.loket.command("status")).pending,
    ),
    1,
  );
  online = true;
  await page.evaluate(() => window.loket.command("sync"));
  for (let i = 0; i < 40; i++) {
    if (
      (await page.evaluate(() => window.loket.command("status"))).pending === 0
    )
      break;
    await page.waitForTimeout(50);
  }
  assert.equal(
    (await page.evaluate(() => window.loket.command("status"))).pending,
    0,
  );
  await page.getByText(ticket).first().click();
  await page.emulateMedia({ media: "print" });
  await page.locator(".thermal-ticket").waitFor({ state: "visible" });
  assert.ok(
    (await page.locator(".thermal-ticket").innerText()).includes(ticket),
  );
  console.log("Lulus • pemulihan tiket, draf, login offline dan sinkronisasi");
} finally {
  await app?.close();
  proxy.closeAllConnections();
  proxy.close();
}
