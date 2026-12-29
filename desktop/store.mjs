import { DatabaseSync, backup } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { renameSync } from "node:fs";
import bcrypt from "bcryptjs";
import { restore, applyChanges } from "./projection.mjs";
import { read } from "./read.mjs";
import {
  perintah,
  kondisiAwal,
  jalankan,
  tiket,
} from "@/server/services/desktop";
import { AppError } from "@/server/errors";
import { tanggalWIB } from "@/lib/format";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/lib/constants";
import { loginSchema } from "@/server/validators";

const expired = () =>
  new AppError(
    "SESI",
    "Login online diperlukan untuk memperbarui akses loket.",
    401,
  );
export class Store {
  constructor(file, origin, secure, transport = fetch) {
    this.origin = origin;
    this.secure = secure;
    this.transport = transport;
    this.sql = new DatabaseSync(file);
    this.sql
      .exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
   CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS cache(tab TEXT,k TEXT,body TEXT NOT NULL,PRIMARY KEY(tab,k));
   CREATE TABLE IF NOT EXISTS queue(seq INTEGER PRIMARY KEY,id TEXT UNIQUE,body TEXT NOT NULL,ack INTEGER DEFAULT 0);
   CREATE TABLE IF NOT EXISTS archive(id TEXT PRIMARY KEY,body TEXT NOT NULL,why TEXT NOT NULL);`);
    if (this.sql.prepare("pragma quick_check").get().quick_check !== "ok")
      throw Error("Database lokal perlu pemulihan.");
    if (!this.get("device")) this.set("device", randomUUID());
    this.device = this.get("device");
    if (this.get("origin") && this.get("origin") !== origin)
      throw Error("Server berbeda dengan database lokal.");
    this.set("origin", origin);
    this.lock = Promise.resolve();
    this.online = false;
  }
  get(k) {
    const row = this.sql.prepare("select v from meta where k=?").get(k);
    return row ? JSON.parse(row.v) : null;
  }
  set(k, v) {
    this.sql
      .prepare("insert or replace into meta values(?,?)")
      .run(k, JSON.stringify(v));
  }
  exclusive(fn) {
    const task = this.lock.then(fn);
    this.lock = task.catch(() => {});
    return task;
  }
  async commit(fn) {
    this.sql.exec("BEGIN IMMEDIATE");
    try {
      const result = await fn();
      this.sql.exec("COMMIT");
      return result;
    } catch (e) {
      this.sql.exec("ROLLBACK");
      throw e;
    }
  }
  async backup(folder) {
    const hour = new Date().toISOString().slice(0, 13).replace("T", "-");
    const file = join(
      folder,
      "SiTimbang-" +
        hour +
        "-" +
        (new Date().getMinutes() < 30 ? "00" : "30") +
        ".sqlite",
    );
    await backup(this.sql, file + ".tmp");
    const copy = new DatabaseSync(file + ".tmp", { readOnly: true });
    try {
      if (copy.prepare("pragma quick_check").get().quick_check !== "ok")
        throw Error("Salinan rusak");
    } finally {
      copy.close();
    }
    renameSync(file + ".tmp", file);
    this.set("backup", Date.now());
  }
  user() {
    return { userId: this.account.id, nama: this.account.nama };
  }
  async hydrate() {
    this.ready = false;
    await restore(this.sql, this.account);
    for (const row of this.sql
      .prepare("select body from queue order by seq")
      .all()) {
      await jalankan(JSON.parse(row.body), this.user());
    }
    this.ready = true;
  }
  async remote(
    path,
    data,
    cookie = this.cookie,
    method = data ? "POST" : "GET",
  ) {
    let res;
    try {
      res = await this.transport(this.origin + path, {
        method,
        redirect: "error",
        headers: {
          ...(cookie ? { cookie } : {}),
          "content-type": "application/json",
        },
        body: data ? JSON.stringify(data) : undefined,
        signal: AbortSignal.timeout(12000),
      });
    } catch {
      this.online = false;
      throw new AppError("OFFLINE", "Server tidak terjangkau.", 503);
    }
    const body = await res.json().catch(() => null);
    this.online = true;
    if (!res.ok || !body)
      throw new AppError(
        body?.error?.code ?? "SERVER",
        body?.error?.message ?? "Periksa versi server SiTimbang.",
        res.ok ? 502 : res.status,
        body?.error?.details,
      );
    return { body, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  }
  async login(input) {
    const { username, password } = loginSchema.parse(input);
    const account = this.get("account");
    if (account && username !== account.username)
      throw new AppError(
        "AKUN",
        "Komputer ini terdaftar untuk akun " + account.username + ".",
      );
    let creds;
    try {
      const login = await this.remote(
        "/api/auth/login",
        { username, password, ingat: true },
        null,
      );
      if (!login.cookie?.startsWith(SESSION_COOKIE_NAME + "=")) throw expired();
      const { body } = await this.remote("/api/auth/me", null, login.cookie);
      if (
        !body.aktif ||
        body.role !== "ADMIN" ||
        (account && account.id !== body.id)
      )
        throw expired();
      await this.remote(
        "/api/desktop/perangkat",
        { id: this.device },
        login.cookie,
      );
      this.account = body;
      creds = {
        cookie: login.cookie,
        hash: await bcrypt.hash(password, 12),
        until: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
      };
    } catch (e) {
      if (e.status === 403) this.set("auth", null);
      if (e.code !== "OFFLINE") throw e;
      if (!account || !this.get("auth"))
        throw new AppError(
          "AKTIVASI",
          "Aktivasi pertama memerlukan internet.",
          401,
        );
      creds = JSON.parse(this.secure.open(this.get("auth")));
      if (Date.now() >= creds.until) throw expired();
      const gagal = this.get("gagal") ?? { count: 0, at: 0 };
      if (gagal.count >= 5 && Date.now() - gagal.at < 60000)
        throw new AppError(
          "TUNGGU",
          "Tunggu satu menit sebelum mencoba kembali.",
          429,
        );
      if (!(await bcrypt.compare(password, creds.hash))) {
        this.set("gagal", { count: gagal.count + 1, at: Date.now() });
        throw new AppError(
          "SANDI",
          "Nama pengguna atau kata sandi salah.",
          401,
        );
      }
      this.account = account;
    }
    this.cookie = creds.cookie;
    this.until = creds.until;
    if (!account) await this.pull();
    else await this.hydrate();
    this.set("auth", this.secure.seal(JSON.stringify(creds)));
    this.set("account", this.account);
    this.set("gagal", null);
    this.active = true;
    return { ok: true };
  }
  async write(path, method, data) {
    const waktu = new Date();
    const k = "counter-" + tanggalWIB(waktu);
    const c = perintah.parse({
      id: randomUUID(),
      device: this.device,
      waktu: waktu.toISOString(),
      urut: (this.get(k) ?? 0) + 1,
      path,
      method,
      data,
    });
    c.awal = await kondisiAwal(c);
    if (path === "/api/transaksi" && data.tinjauan) {
      const [plat, tara] = JSON.parse(c.awal);
      if (plat !== data.tinjauan.plat || tara !== data.tinjauan.tara)
        throw new AppError(
          "TINJAUAN",
          "Data kendaraan telah berubah. Pilih ulang kendaraan dan periksa berat.",
          409,
        );
    }
    const result = await jalankan(c, this.user());
    try {
      await this.commit(() => {
        this.sql
          .prepare("insert into queue (id,body) values (?,?)")
          .run(c.id, JSON.stringify(c));
        if (path === "/api/transaksi") {
          this.set(k, c.urut);
          this.set("draft", null);
        }
      });
    } catch (e) {
      await this.hydrate();
      throw e;
    }
    return result;
  }
  async pull() {
    let cursor = this.get("cursor") ?? 0,
      account;
    const rows = [];
    for (;;) {
      const { body } = await this.remote(
        "/api/desktop?device=" + this.device + "&sejak=" + cursor,
      );
      if (body.akun?.id !== this.account.id || !Array.isArray(body.rows))
        throw expired();
      account = body.akun;
      for (const row of body.rows) {
        if (!(Number(row.cursor) > cursor))
          throw Error("Urutan sinkronisasi tidak valid");
        cursor = Number(row.cursor);
        rows.push(row);
      }
      if (body.rows.length < 300) break;
    }
    await this.exclusive(async () => {
      if (!this.cookie || this.next()) return;
      const old = this.account;
      try {
        await this.commit(async () => {
          this.account = account;
          const save = this.sql.prepare(
            "insert or replace into cache values(?,?,?)",
          );
          const del = this.sql.prepare("delete from cache where tab=? and k=?");
          for (const { sumber, kunci, isi } of rows) {
            if (isi) save.run(sumber, kunci, JSON.stringify(isi));
            else del.run(sumber, kunci);
          }
          this.sql.exec("delete from queue where ack=1");
          this.set("cursor", cursor);
          this.set("sync", Date.now());
          this.set("account", account);
          if (!this.ready || rows.length > 100) await this.hydrate();
          else if (rows.length) {
            // Versi terbaru induk bisa datang sesudah anak. Pulihkan menurut urutan relasi bila perlu.
            try {
              await applyChanges(rows, account);
            } catch {
              await this.hydrate();
            }
          }
        });
      } catch (e) {
        this.account = old;
        await this.hydrate();
        throw e;
      }
    });
  }
  next() {
    return this.sql
      .prepare("select * from queue where ack=0 order by seq limit 1")
      .get();
  }
  async sync() {
    if (
      !this.active ||
      this.syncing ||
      this.logging ||
      Date.now() >= this.until
    )
      return;
    this.syncing = true;
    const cookie = this.cookie;
    try {
      for (let i = 0; i < 100; i++) {
        if (!this.active || this.cookie !== cookie) return;
        const row = this.next();
        if (!row) break;
        const { body } = await this.remote(
          "/api/desktop",
          JSON.parse(row.body),
        );
        if (body.id !== row.id) throw Error("Tanda terima tidak sesuai");
        this.sql.prepare("update queue set ack=1 where id=?").run(row.id);
        this.set("conflict", null);
      }
      if (!this.next() && this.active) await this.pull();
      this.message = "";
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        this.active = false;
        this.set("auth", null);
      }
      if (e.status === 409 || e.status === 400 || e.status === 404)
        this.set("conflict", {
          id: this.next()?.id,
          pesan: e.message,
          pusat: e.details?.pusat,
        });
      this.message = e.message;
    } finally {
      this.syncing = false;
      if (this.cookie !== cookie) this.message = "";
    }
  }
  check() {
    if (!this.active || Date.now() >= this.until) throw expired();
  }
  status() {
    this.check();
    return {
      cursor: this.get("cursor"),
      device: this.device,
      online: this.online,
      syncing: this.syncing,
      until: this.until,
      message: this.message,
      pending: this.sql
        .prepare("select count(*) n from queue where ack=0")
        .get().n,
      tickets: this.sql
        .prepare("select count(*) n from cache where tab='transaksi_timbang'")
        .get().n,
      last: this.get("sync"),
      backup: this.get("backup"),
      conflict: this.get("conflict"),
      first: this.next() && JSON.parse(this.next().body),
    };
  }
  async resolve(id, keep) {
    const problem = this.get("conflict"),
      row = this.next();
    if (this.syncing || !row || problem?.id !== id || row.id !== id)
      throw Error("Periksa ulang antrean.");
    const c = JSON.parse(row.body);
    if (c.path.startsWith("/api/transaksi"))
      throw Error(
        "Transaksi dan koreksi tidak boleh ditimpa. Cocokkan master di pusat lalu sinkronkan ulang.",
      );
    // Simpan salinan audit sebelum mengambil keputusan operator.
    await this.commit(async () => {
      this.sql
        .prepare("insert or replace into archive values(?,?,?)")
        .run(id, row.body, JSON.stringify(problem));
      if (keep && problem.pusat !== undefined) {
        c.awal = problem.pusat;
        this.sql
          .prepare("update queue set body=? where id=?")
          .run(JSON.stringify(c), id);
      } else if (!keep && this.status().pending === 1) {
        this.sql.prepare("delete from queue where id=?").run(id);
      } else
        throw Error(
          "Ada operasi lanjutan. Periksa data pusat sebelum mencoba kembali.",
        );
      this.set("conflict", null);
    });
    if (!keep) await this.hydrate();
  }
  async api(path, method, data, q = {}) {
    if (path === "/api/auth/login") {
      if (this.syncing || this.logging)
        throw new AppError("SIBUK", "Tunggu sinkronisasi selesai.");
      this.logging = true;
      try {
        return await this.login(data);
      } finally {
        this.logging = false;
      }
    }
    this.check();
    if (path === "/api/auth/logout") {
      this.active = false;
      this.cookie = null;
      return { ok: true };
    }
    if (path === "/api/akun" && method === "GET") return this.account;
    if (
      (path === "/api/akun" && method === "PATCH") ||
      (path === "/api/akun/password" && method === "POST")
    ) {
      const { body } = await this.remote(path, data, this.cookie, method);
      if (method === "PATCH") {
        this.account = body;
        this.set("account", body);
      } else {
        this.set("auth", null);
        this.active = false;
      }
      return body;
    }
    return this.exclusive(async () => {
      this.check();
      if (!this.ready)
        throw new AppError(
          "LOKAL",
          "Buka ulang aplikasi untuk memulihkan data lokal.",
          503,
        );
      if (method === "GET") {
        const now = new Date();
        return read(
          path,
          q,
          tiket(
            this.device,
            now,
            (this.get("counter-" + tanggalWIB(now)) ?? 0) + 1,
          ),
        );
      }
      return this.write(path, method, data);
    });
  }
}
