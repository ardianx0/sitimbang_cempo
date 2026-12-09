import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
// Tes DB memakai TEST_DATABASE_URL (database yang BOLEH dikosongkan) — bukan DATABASE_URL aplikasi.
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.AUTH_SECRET = "tes-secret-tes-secret-tes-secret-123456";
process.env.SCALE_MODE = "simulated";
