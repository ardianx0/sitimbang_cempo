import { readFile } from "node:fs/promises";
import pg from "pg";

if (!process.env.DATABASE_URL_UNPOOLED) throw new Error("DATABASE_URL_UNPOOLED belum diatur");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
const pins = await readFile(new URL("../seed/pin-kawasan.json", import.meta.url), "utf8");
await client.connect();
try {
  await client.query("begin");
  await client.query(`create table if not exists public.sitimbang_pin_kawasan (
    id smallint primary key check (id between 1 and 6),
    x real not null check (x between 0 and 100),
    y real not null check (y between 0 and 100),
    nama text not null, ikon text not null, isi text not null, hasil text not null
  )`);
  await client.query(`insert into public.sitimbang_pin_kawasan
    select * from json_populate_recordset(null::public.sitimbang_pin_kawasan, $1::json)
    on conflict (id) do nothing`, [pins]);
  const result = await client.query("select count(*) from public.sitimbang_pin_kawasan");
  console.log("Jumlah pin", result.rows[0].count);
  await client.query("commit");
} finally {
  await client.end();
}
