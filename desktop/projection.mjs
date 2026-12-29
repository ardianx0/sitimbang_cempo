// Proyeksi SQL untuk baca dan validasi. SQLite menyimpan data permanen.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
export let db;
let pg;
const tables = [
  "kecamatan",
  "kelompok_armada",
  "jenis_kendaraan",
  "master_tujuan_sampah",
  "perangkat_timbang",
  "armada",
  "transaksi_timbang",
  "koreksi_transaksi",
];
export async function restore(store, account) {
  if (!pg) {
    pg = new PGlite();
    await pg.exec(readFileSync(join(__dirname, "schema.sql"), "utf8"));
    db = drizzle(pg);
  }
  await pg.transaction(async (tx) => {
    await tx.exec("truncate " + tables.join(",") + ",users restart identity");
    await tx.query(
      "insert into users(id,username,nama,password_hash) values ($1,$2,$3,'-')",
      [account.id, account.username, account.nama],
    );
    for (const name of tables) {
      const rows = store
        .prepare("select body from cache where tab=?")
        .iterate(name);
      let batch = [];
      const flush = async () => {
        await tx.query(
          "insert into " +
            name +
            " select * from jsonb_populate_recordset(null::" +
            name +
            ",$1::jsonb)",
          [JSON.stringify(batch)],
        );
        batch = [];
      };
      for (const { body } of rows) {
        const r = JSON.parse(body);
        // Akun lain tidak diunduh. Nama operator asli tetap berasal dari tiket.
        if (name === "transaksi_timbang") r.created_by = account.id;
        batch.push(r);
        if (batch.length === 500) await flush();
      }
      if (batch.length) await flush();
    }
    await tx.exec(
      "select setval('master_tujuan_sampah_urutan_seq',coalesce(max(urutan),0)+1,false) from master_tujuan_sampah",
    );
  });
}

// Terapkan delta kecil tanpa membaca ulang seluruh riwayat tiap kali satu tiket terkirim.
const columns = new Map();
export async function applyChanges(rows, account) {
  await pg.transaction(async (tx) => {
    for (const { sumber: name, kunci, isi } of rows) {
      if (!tables.includes(name))
        throw Error("Versi data pusat belum didukung.");
      const key = name === "master_tujuan_sampah" ? "kode" : "id";
      if (!isi) {
        await tx.query("delete from " + name + " where " + key + "=$1", [
          kunci,
        ]);
        continue;
      }
      if (!columns.has(name)) {
        const r = await tx.query(
          "select quote_ident(column_name) as col from information_schema.columns where table_schema='public' and table_name=$1",
          [name],
        );
        columns.set(
          name,
          r.rows
            .map((x) => x.col)
            .filter((c) => c !== key)
            .map((c) => c + "=excluded." + c)
            .join(","),
        );
      }
      const body =
        name === "transaksi_timbang" ? { ...isi, created_by: account.id } : isi;
      await tx.query(
        "insert into " +
          name +
          " select * from jsonb_populate_record(null::" +
          name +
          ",$1::jsonb) on conflict (" +
          key +
          ") do update set " +
          columns.get(name),
        [JSON.stringify(body)],
      );
    }
    if (rows.some((r) => r.sumber === "master_tujuan_sampah"))
      await tx.exec(
        "select setval('master_tujuan_sampah_urutan_seq',coalesce(max(urutan),0)+1,false) from master_tujuan_sampah",
      );
  });
}
