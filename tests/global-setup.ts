import * as dotenv from "dotenv";
import { execSync } from "node:child_process";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

/** Menyiapkan database uji: migrasi + seed master (316 armada). Dilewati bila TEST_DATABASE_URL kosong. */
export default async function setup() {
  dotenv.config({ path: ".env.local" });
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    console.warn("[tes] TEST_DATABASE_URL kosong → tes berbasis database dilewati.");
    return;
  }
  const pool = new Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  await migrate(drizzle(pool), { migrationsFolder: "src/server/db/migrations" });
  await pool.end();
  execSync("npx tsx scripts/seed.ts", {
    stdio: "ignore",
    env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url, SEED_ADMIN_USERNAME: "admin.tes", SEED_ADMIN_PASSWORD: "Sandi-Tes-123" },
  });
}
