import { AsyncLocalStorage } from "node:async_hooks";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url || (process.env.NODE_ENV !== "test" && !new URL(url).hostname.endsWith(".neon.tech"))) {
  throw new Error("DATABASE_URL wajib menggunakan endpoint PostgreSQL Neon.");
}

// Jangan pakai ulang koneksi lama jika endpoint berubah saat hot reload.
const g = globalThis as unknown as { __sitimbangNeon?: { url: string; pool: Pool } };
const cached = g.__sitimbangNeon;
export const dbPool = cached?.url === url
  ? cached.pool
  : new Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 12000 });

if (process.env.NODE_ENV !== "production") {
  if (cached && cached.pool !== dbPool) void cached.pool.end();
  g.__sitimbangNeon = { url, pool: dbPool };
}

const poolDb = drizzle(dbPool, { schema });
export type DB = typeof poolDb;

// Satu transaksi untuk tanda terima dan seluruh operasi layanan saat sinkronisasi.
const scope = new AsyncLocalStorage<DB>();
export const db = new Proxy(poolDb, {
  get(target, key) {
    const source = scope.getStore() ?? target;
    const value = Reflect.get(source, key);
    return typeof value === "function" ? value.bind(source) : value;
  },
});
export function atomic<T>(fn: () => Promise<T>) {
  return poolDb.transaction(tx => scope.run(tx as unknown as DB, fn));
}
