import { defineConfig } from "@playwright/test";

/** E2E butuh aplikasi sudah di-build (`npm run build`) dan TEST_DATABASE_URL (database yang boleh diubah). */
const port = 3101;
const database = process.env.TEST_DATABASE_URL;
if (!database) throw new Error("Siapkan TEST_DATABASE_URL khusus pengujian sebelum menjalankan E2E.");
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: `http://localhost:${port}`, locale: "id-ID", timezoneId: "Asia/Jakarta",
    // Opsional: pakai Chromium yang sudah terpasang (PW_CHROMIUM=/path/ke/chrome) bila `playwright install` tidak tersedia.
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM, args: ["--no-sandbox"] } : {} },
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}/login`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      DATABASE_URL: database,
      AUTH_SECRET: process.env.AUTH_SECRET ?? "tes-secret-tes-secret-tes-secret-123456",
    },
  },
});
