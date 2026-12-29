import {
  pgTable, bigserial, jsonb, unique,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  date,
  uuid,
  pgEnum,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const tipeKelompokEnum = pgEnum("tipe_kelompok", [
  "KELURAHAN",
  "INSTANSI",
  "UMUM",
]);

export const statusArmadaEnum = pgEnum("status_armada", [
  "AKTIF",
  "PERAWATAN",
]);

export const statusPerangkatEnum = pgEnum("status_perangkat", [
  "TERHUBUNG",
  "TERPUTUS",
  "MENUNGGU_KONFIGURASI",
]);

export const roleUserEnum = pgEnum("role_user", ["ADMIN"]);

export const sumberTransaksiEnum = pgEnum("sumber_transaksi", [
  "TIMBANGAN",
  "MANUAL",
  "IMPOR",
]);

export const statusTransaksiEnum = pgEnum("status_transaksi", [
  "TERSIMPAN",
  "MENUNGGU_VALIDASI",
]);

// ─── Tables ───────────────────────────────────────────────────────────────────

export const kecamatan = pgTable("kecamatan", {
  id: serial("id").primaryKey(),
  nama: text("nama").notNull().unique(),
});

export const kelompokArmada = pgTable("kelompok_armada", {
  id: serial("id").primaryKey(),
  kode: text("kode").notNull().unique(),
  nama: text("nama").notNull(),
  keterangan: text("keterangan"),
  tipe: tipeKelompokEnum("tipe").notNull(),
  aktif: boolean("aktif").notNull().default(true),
});

export const jenisKendaraan = pgTable("jenis_kendaraan", {
  id: serial("id").primaryKey(),
  kode: text("kode").notNull().unique(),
  nama: text("nama").notNull(),
  beratKosongStandarKg: integer("berat_kosong_standar_kg"),
});

export const armada = pgTable(
  "armada",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    kelompokId: integer("kelompok_id")
      .notNull()
      .references(() => kelompokArmada.id),
    kecamatanId: integer("kecamatan_id").references(() => kecamatan.id),
    jenisId: integer("jenis_id").references(() => jenisKendaraan.id),
    urutan: integer("urutan").notNull(),
    noPol: text("no_pol"),
    noPolNorm: text("no_pol_norm"),
    namaRute: text("nama_rute"),
    kelurahanAsal: text("kelurahan_asal"),
    sopir: text("sopir"),
    alamatAsal: text("alamat_asal"),
    beratKosongKg: integer("berat_kosong_kg"),
    status: statusArmadaEnum("status").notNull().default("AKTIF"),
    keterangan: text("keterangan"),
    perluVerifikasi: boolean("perlu_verifikasi").notNull().default(false),
    catatanVerifikasi: text("catatan_verifikasi")
      .array()
      .notNull()
      .default(sql`'{}'`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("armada_no_pol_norm_idx").on(t.noPolNorm),
    // Kunci alami baris formulir asli: kelompok + kecamatan + nomor urut (dipakai seed idempoten)
    uniqueIndex("armada_posisi_uq").on(
      t.kelompokId,
      sql`coalesce(${t.kecamatanId}, 0)`,
      t.urutan
    ),
  ]
);

export const perangkatTimbang = pgTable("perangkat_timbang", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  kode: text("kode").notNull().unique(),
  nama: text("nama").notNull(),
  protokol: text("protokol"),
  status: statusPerangkatEnum("status")
    .notNull()
    .default("MENUNGGU_KONFIGURASI"),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  nama: text("nama").notNull(),
  email: text("email"),
  telepon: text("telepon"),
  unitKerja: text("unit_kerja"),
  role: roleUserEnum("role").notNull().default("ADMIN"),
  aktif: boolean("aktif").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const tujuanSampah = pgTable("master_tujuan_sampah", {
  kode: text("kode").primaryKey(),
  nama: text("nama").notNull(),
  keterangan: text("keterangan"),
  aktif: boolean("aktif").notNull().default(true),
  urutan: serial("urutan").notNull(),
}, (t) => [
  uniqueIndex("tujuan_nama_unik").on(sql`lower(${t.nama})`),
]);

export const transaksiTimbang = pgTable(
  "transaksi_timbang",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    noTiket: text("no_tiket").notNull().unique(),
    tanggal: date("tanggal").notNull(),
    ritaseKe: integer("ritase_ke").notNull(),
    armadaId: uuid("armada_id")
      .notNull()
      .references(() => armada.id),
    // Snapshot saat transaksi
    noPol: text("no_pol"),
    sopir: text("sopir"),
    kelompokNama: text("kelompok_nama"),
    kecamatanNama: text("kecamatan_nama"),
    kelurahanAsal: text("kelurahan_asal"),
    jenisNama: text("jenis_nama"),
    // Berat
    // Netto = bruto (kotor, mentah dari timbangan/operator) − tara (berat kosong kendaraan)
    beratNettoKg: integer("berat_netto_kg").notNull(),
    beratBrutoKg: integer("berat_bruto_kg"),
    beratTaraKg: integer("berat_tara_kg"),
    /** Snapshot berat kosong dari data kendaraan saat transaksi (sama dengan tara yang dipakai). */
    beratKosongRefKg: integer("berat_kosong_ref_kg"),
    // Metadata
    tujuan: text("tujuan").references(() => tujuanSampah.kode),
    tujuanNama: text("tujuan_nama"),
    sumber: sumberTransaksiEnum("sumber").notNull(),
    alasanManual: text("alasan_manual"),
    status: statusTransaksiEnum("status").notNull().default("TERSIMPAN"),
    waktuPerangkat: timestamp("waktu_perangkat", { withTimezone: true }),
    waktuServer: timestamp("waktu_server", { withTimezone: true })
      .notNull()
      .defaultNow(),
    perangkatId: uuid("perangkat_id").references(() => perangkatTimbang.id),
    operatorNama: text("operator_nama").notNull(),
    auditId: text("audit_id").notNull().unique(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
  },
  (t) => [
    index("transaksi_tanggal_idx").on(t.tanggal),
    index("transaksi_armada_tanggal_idx").on(t.armadaId, t.tanggal),
    index("transaksi_no_pol_idx").on(t.noPol),
    uniqueIndex("transaksi_ritase_uq").on(t.armadaId, t.tanggal, t.ritaseKe),
    check(
      "berat_netto_positif",
      sql`${t.beratNettoKg} > 0`
    ),
    check(
      "alasan_manual_wajib",
      sql`(${t.sumber} != 'MANUAL') OR (${t.alasanManual} IS NOT NULL AND ${t.alasanManual} != '')`
    ),
  ]
);

export const koreksiTransaksi = pgTable("koreksi_transaksi", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  transaksiId: uuid("transaksi_id")
    .notNull()
    .references(() => transaksiTimbang.id),
  beratLamaKg: integer("berat_lama_kg").notNull(),
  beratBaruKg: integer("berat_baru_kg").notNull(),
  alasan: text("alasan").notNull(),
  dikoreksiOleh: text("dikoreksi_oleh").notNull(),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
});

export const tiketCounter = pgTable("tiket_counter", {
  tanggal: date("tanggal").primaryKey(),
  terakhir: integer("terakhir").notNull().default(0),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type Kecamatan = typeof kecamatan.$inferSelect;
export type KelompokArmada = typeof kelompokArmada.$inferSelect;
export type JenisKendaraan = typeof jenisKendaraan.$inferSelect;
export type Armada = typeof armada.$inferSelect;
export type PerangkatTimbang = typeof perangkatTimbang.$inferSelect;
export type User = typeof users.$inferSelect;
export type TransaksiTimbang = typeof transaksiTimbang.$inferSelect;
export type KoreksiTransaksi = typeof koreksiTransaksi.$inferSelect;
export type TiketCounter = typeof tiketCounter.$inferSelect;

export const artikel = pgTable("sitimbang_artikel", {
  lampiran: text("lampiran"),
  id: serial("id").primaryKey(),
  judul: text("judul").notNull(),
  ringkasan: text("ringkasan").notNull(),
  isi: text("isi").notNull(),
  terbitPada: timestamp("terbit_pada", { withTimezone: true }),
  diperbarui: timestamp("diperbarui", { withTimezone: true }).notNull().defaultNow(),
});

// Data perubahan untuk loket. Trigger PostgreSQL didefinisikan di migrasi 0005.
export const desktopReceipt = pgTable("desktop_receipt", {
  id: uuid("id").primaryKey(),
  operatorId: uuid("operator_id").notNull(),
  device: uuid("device").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});
export const desktopFeed = pgTable("desktop_feed", {
  rev: bigserial("rev", { mode: "number" }).primaryKey(),
  sumber: text("sumber").notNull(),
  kunci: text("kunci").notNull(),
  isi: jsonb("isi"),
}, t => [unique("desktop_feed_sumber_kunci_key").on(t.sumber, t.kunci)]);
export const desktopDevice = pgTable("desktop_device", {
  id: uuid("id").primaryKey(),
  operatorId: uuid("operator_id").notNull(),
  lastSeen: timestamp("last_seen", {withTimezone:true}).notNull().defaultNow(),
  aktif: boolean("aktif").notNull().default(true),
});
