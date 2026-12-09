import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
const pakaiSsl = !!url && !/localhost|127\.0\.0\.1/.test(url) && !/sslmode=disable/.test(url);

// Pool dipakai ulang antar hot-reload di dev.
const g = globalThis as unknown as { __sitimbangPool?: Pool };
const pool =
  g.__sitimbangPool ??
  new Pool({
    connectionString: url,
    ssl: pakaiSsl ? { rejectUnauthorized: false } : false,
    max: 10,
  });
if (process.env.NODE_ENV !== "production") g.__sitimbangPool = pool;

export const db = drizzle(pool, { schema });
export const dbPool = pool;
export type DB = typeof db;
