#!/usr/bin/env node
/**
 * db:seed — Idempoten. Aman dijalankan ulang.
 * Mengisi: kecamatan, kelompok_armada, jenis_kendaraan, armada, users (admin), perangkat_timbang
 */
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { sql } from "drizzle-orm";
import * as bcrypt from "bcryptjs";
import * as fs from "fs";
import * as path from "path";
import * as schema from "../src/server/db/schema.js";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "") ? false : { rejectUnauthorized: false },
});
const db = drizzle(pool, { schema });

type SeedData = {
  kecamatan: string[];
  grup_armada: {
    kode: string;
    nama: string;
    keterangan: string;
    tipe: "KELURAHAN" | "INSTANSI" | "UMUM";
  }[];
  jenis_kendaraan: {
    kode: string;
    nama: string;
    berat_kosong_standar_kg: number | null;
  }[];
  armada: {
    grup_kode: string;
    kecamatan: string | null;
    jenis_kode: string | null;
    urutan: number;
    no_pol: string | null;
    nama_rute: string | null;
    kelurahan_asal: string | null;
    sopir: string | null;
    alamat_asal: string | null;
    berat_kosong_kg: number | null;
    keterangan: string | null;
    perlu_verifikasi: boolean;
    catatan_verifikasi: string[];
  }[];
};

function normalizeNoPol(noPol: string | null): string | null {
  if (!noPol) return null;
  return noPol.toUpperCase().replace(/[\s\-]/g, "");
}

async function seed() {
  console.log("🌱 Memulai seed database...");

  const seedPath = path.join(process.cwd(), "seed", "armada_seed.json");
  const data: SeedData = JSON.parse(fs.readFileSync(seedPath, "utf-8"));

  // 1. Kecamatan
  console.log("  → Kecamatan...");
  for (const nama of data.kecamatan) {
    await db
      .insert(schema.kecamatan)
      .values({ nama })
      .onConflictDoNothing({ target: schema.kecamatan.nama });
  }

  // 2. Kelompok Armada
  console.log("  → Kelompok Armada...");
  for (const g of data.grup_armada) {
    await db
      .insert(schema.kelompokArmada)
      .values({ kode: g.kode, nama: g.nama, keterangan: g.keterangan, tipe: g.tipe })
      .onConflictDoUpdate({
        target: schema.kelompokArmada.kode,
        set: { nama: g.nama, keterangan: g.keterangan, tipe: g.tipe },
      });
  }

  // 3. Jenis Kendaraan
  console.log("  → Jenis Kendaraan...");
  for (const j of data.jenis_kendaraan) {
    await db
      .insert(schema.jenisKendaraan)
      .values({ kode: j.kode, nama: j.nama, beratKosongStandarKg: j.berat_kosong_standar_kg })
      .onConflictDoUpdate({
        target: schema.jenisKendaraan.kode,
        set: { nama: j.nama, beratKosongStandarKg: j.berat_kosong_standar_kg },
      });
  }

  // 4. Armada
  console.log("  → Armada...");
  const kelompokRows = await db.select().from(schema.kelompokArmada);
  const kecamatanRows = await db.select().from(schema.kecamatan);
  const jenisRows = await db.select().from(schema.jenisKendaraan);

  const kelompokMap = new Map(kelompokRows.map((k) => [k.kode, k.id]));
  const kecamatanMap = new Map(kecamatanRows.map((k) => [k.nama, k.id]));
  const jenisMap = new Map(jenisRows.map((j) => [j.kode, j.id]));

  // Idempoten: kunci alami = (kelompok, kecamatan, urutan). Baris yang sudah ada TIDAK ditimpa
  // (agar perubahan manual di Data Kendaraan tidak hilang bila seed dijalankan ulang).
  const sudahAda = new Set(
    (await db.select().from(schema.armada)).map((a) => `${a.kelompokId}|${a.kecamatanId ?? 0}|${a.urutan}`)
  );
  let baru = 0;
  let dilewati = 0;
  for (const a of data.armada) {
    const kelompokId = kelompokMap.get(a.grup_kode);
    if (!kelompokId) {
      console.warn(`    ⚠ Kelompok ${a.grup_kode} tidak ditemukan, skip`);
      continue;
    }
    const kecamatanId = a.kecamatan ? (kecamatanMap.get(a.kecamatan) ?? null) : null;
    const jenisId = a.jenis_kode ? (jenisMap.get(a.jenis_kode) ?? null) : null;
    if (sudahAda.has(`${kelompokId}|${kecamatanId ?? 0}|${a.urutan}`)) {
      dilewati++;
      continue;
    }
    // Seed APA ADANYA (termasuk 18 armada perlu_verifikasi) — jangan "memperbaiki" data.
    await db.insert(schema.armada).values({
      kelompokId,
      kecamatanId,
      jenisId,
      urutan: a.urutan,
      noPol: a.no_pol,
      noPolNorm: normalizeNoPol(a.no_pol),
      namaRute: a.nama_rute,
      kelurahanAsal: a.kelurahan_asal,
      sopir: a.sopir,
      alamatAsal: a.alamat_asal,
      beratKosongKg: a.berat_kosong_kg,
      keterangan: a.keterangan,
      perluVerifikasi: a.perlu_verifikasi,
      catatanVerifikasi: a.catatan_verifikasi,
    });
    baru++;
  }
  console.log(`    ✓ ${baru} armada baru, ${dilewati} sudah ada`);

  // 5. Perangkat Timbang
  console.log("  → Perangkat Timbang...");
  await db
    .insert(schema.perangkatTimbang)
    .values({
      kode: "WB-PC-01",
      nama: "Jembatan Timbang Utama 01",
      protokol: null,
      status: "MENUNGGU_KONFIGURASI",
    })
    .onConflictDoNothing({ target: schema.perangkatTimbang.kode });

  // 6. Admin User
  console.log("  → Admin User...");
  const adminUsername = process.env.SEED_ADMIN_USERNAME ?? "admin.tpacempo";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ganti-saya";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await db
    .insert(schema.users)
    .values({
      username: adminUsername,
      passwordHash,
      nama: "Administrator TPA Putri Cempo",
      unitKerja: "UPTD TPA Putri Cempo",
      role: "ADMIN",
      aktif: true,
    })
    .onConflictDoNothing({ target: schema.users.username }); // jangan menimpa sandi yang sudah diganti

  const totalArmada = await db.select({ count: sql<number>`count(*)` }).from(schema.armada);
  const totalKelompok = await db.select({ count: sql<number>`count(*)` }).from(schema.kelompokArmada);
  const totalKecamatan = await db.select({ count: sql<number>`count(*)` }).from(schema.kecamatan);

  console.log("\n✅ Seed selesai!");
  console.log(`   Armada: ${totalArmada[0].count}`);
  console.log(`   Kelompok: ${totalKelompok[0].count}`);
  console.log(`   Kecamatan: ${totalKecamatan[0].count}`);

  await pool.end();
}

seed().catch((err) => {
  console.error("❌ Seed gagal:", err);
  process.exit(1);
});
