const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Store } = require("../dist/store.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const secure = { open: (x) => x, seal: (x) => x };
const origin = process.env.DESKTOP_TEST_SERVER;
const auth = { username: "admin.tes", password: "Sandi-Tes-123" };
test("database lokal menggunakan WAL dan FULL", () => {
  const file = path.join(
    fs.mkdtempSync(path.join(os.tmpdir(), "loket-")),
    "local.sqlite",
  );
  const s = new Store(file, "http://localhost", secure);
  assert.equal(s.sql.prepare("pragma synchronous").get().synchronous, 2);
  assert.equal(s.sql.prepare("pragma journal_mode").get().journal_mode, "wal");
  s.sql.close();
});
test(
  "aktivasi, transaksi offline, mulai ulang, pengiriman ulang, koreksi, unduhan dan perubahan master",
  { skip: !origin },
  async () => {
    assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
    const file = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "cempo-")),
      "loket.sqlite",
    );
    let online = true,
      putus = false;
    const transport = async (url, options) => {
      if (!online) throw Error("offline");
      const res = await fetch(url, options);
      if (
        putus &&
        options.method === "POST" &&
        url.endsWith("/desktop") &&
        res.ok
      ) {
        putus = false;
        throw Error("putus");
      }
      return res;
    };
    let s = new Store(file, origin, secure, transport);
    const login = () => s.api("/api/auth/login", "POST", auth);
    await login();
    const get = (path, q) => s.api("/api/" + path, "GET", null, q);
    const post = (path, data) => s.api("/api/" + path, "POST", data);
    const nama = "uji " + crypto.randomUUID().slice(0, 8);
    online = false;
    const group = await post("kelompok", { nama });
    const vehicle = await post("armada", {
      kelompokId: group.id,
      noPol: "AD 9876 FF",
      beratKosongKg: 2000,
    });
    const tujuan = await post("tujuan-sampah", {
      aksi: "tambah",
      nama,
      keterangan: "",
    });
    const input = {
      sumber: "MANUAL",
      keterangan: "Uji lokal",
      armadaId: vehicle.id,
      tujuan: tujuan.kode,
      beratKotorKg: 3500,
    };
    const t = await post("transaksi", input);
    assert.equal(t.beratNettoKg, 1500);
    await assert.rejects(post("transaksi", { ...input, beratKotorKg: 1000 }));
    assert.equal(s.status().pending, 4);
    s.sql.close();
    s = new Store(file, origin, secure, transport);
    await login();
    assert.equal((await get("transaksi/" + t.id)).noTiket, t.noTiket);
    assert.ok((await get("dashboard")).kartu);
    await post("transaksi/" + t.id + "/koreksi", {
      beratBaruKg: 1450,
      alasan: "Verifikasi ulang",
    });
    online = true;
    putus = true;
    await s.sync();
    assert.equal(s.status().pending, 5);
    await s.sync();
    assert.equal(s.status().pending, 0, s.message);
    assert.equal((await get("transaksi/" + t.id)).beratNettoKg, 1450);
    assert.equal((await get("transaksi/" + t.id)).koreksi.length, 1);
    assert.ok((await get("transaksi/export")).length > 100);
    assert.equal(
      (await get("armada/cari", { plat: vehicle.noPol })).hasil.filter(
        (x) => x.id === vehicle.id,
      ).length,
      1,
    );
    const armadaPath = "/api/armada/" + vehicle.id;
    const perubahan = {
      kelompokId: group.id,
      noPol: "AD 9211 W",
      beratKosongKg: 2450,
    };
    await s.api(armadaPath, "PATCH", perubahan);
    await s.remote(
      armadaPath,
      { ...perubahan, beratKosongKg: 2200 },
      s.cookie,
      "PATCH",
    );
    await s.sync();
    assert.equal(s.status().pending, 1);
    assert.ok(s.status().conflict?.pusat);
    await s.resolve(s.status().first.id, true);
    await s.sync();
    assert.equal(s.status().pending, 0, s.message);
    assert.equal((await get("armada/" + vehicle.id)).beratKosongKg, 2450);
    await s.remote(
      armadaPath,
      { ...perubahan, noPol: "AD 3333 FF" },
      s.cookie,
      "PATCH",
    );
    await s.sync();
    assert.equal((await get("armada/" + vehicle.id)).noPol, "AD 3333 FF");
    assert.equal((await get("transaksi/" + t.id)).noPol, vehicle.noPol);
    await s.backup(path.dirname(file));
    await s.remote(
      "/api/desktop/perangkat",
      { id: s.device, aktif: false },
      s.cookie,
      "PATCH",
    );
    await s.sync();
    assert.equal(s.active, false);
    online = false;
    await assert.rejects(login());

    s.sql.close();
  },
);
