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

export const db = drizzle(dbPool, { schema });
export type DB = typeof db;
