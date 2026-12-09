CREATE TYPE "public"."role_user" AS ENUM('ADMIN');--> statement-breakpoint
CREATE TYPE "public"."status_armada" AS ENUM('AKTIF', 'PERAWATAN');--> statement-breakpoint
CREATE TYPE "public"."status_perangkat" AS ENUM('TERHUBUNG', 'TERPUTUS', 'MENUNGGU_KONFIGURASI');--> statement-breakpoint
CREATE TYPE "public"."status_transaksi" AS ENUM('TERSIMPAN', 'MENUNGGU_VALIDASI');--> statement-breakpoint
CREATE TYPE "public"."sumber_transaksi" AS ENUM('TIMBANGAN', 'MANUAL', 'IMPOR');--> statement-breakpoint
CREATE TYPE "public"."tipe_kelompok" AS ENUM('KELURAHAN', 'INSTANSI', 'UMUM');--> statement-breakpoint
CREATE TABLE "armada" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kelompok_id" integer NOT NULL,
	"kecamatan_id" integer,
	"jenis_id" integer,
	"urutan" integer NOT NULL,
	"no_pol" text,
	"no_pol_norm" text,
	"nama_rute" text,
	"kelurahan_asal" text,
	"sopir" text,
	"alamat_asal" text,
	"berat_kosong_kg" integer,
	"status" "status_armada" DEFAULT 'AKTIF' NOT NULL,
	"keterangan" text,
	"perlu_verifikasi" boolean DEFAULT false NOT NULL,
	"catatan_verifikasi" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jenis_kendaraan" (
	"id" serial PRIMARY KEY NOT NULL,
	"kode" text NOT NULL,
	"nama" text NOT NULL,
	"berat_kosong_standar_kg" integer,
	CONSTRAINT "jenis_kendaraan_kode_unique" UNIQUE("kode")
);
--> statement-breakpoint
CREATE TABLE "kecamatan" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	CONSTRAINT "kecamatan_nama_unique" UNIQUE("nama")
);
--> statement-breakpoint
CREATE TABLE "kelompok_armada" (
	"id" serial PRIMARY KEY NOT NULL,
	"kode" text NOT NULL,
	"nama" text NOT NULL,
	"keterangan" text,
	"tipe" "tipe_kelompok" NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "kelompok_armada_kode_unique" UNIQUE("kode")
);
--> statement-breakpoint
CREATE TABLE "koreksi_transaksi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaksi_id" uuid NOT NULL,
	"berat_lama_kg" integer NOT NULL,
	"berat_baru_kg" integer NOT NULL,
	"alasan" text NOT NULL,
	"dikoreksi_oleh" text NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "perangkat_timbang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kode" text NOT NULL,
	"nama" text NOT NULL,
	"protokol" text,
	"status" "status_perangkat" DEFAULT 'MENUNGGU_KONFIGURASI' NOT NULL,
	CONSTRAINT "perangkat_timbang_kode_unique" UNIQUE("kode")
);
--> statement-breakpoint
CREATE TABLE "tiket_counter" (
	"tanggal" date PRIMARY KEY NOT NULL,
	"terakhir" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaksi_timbang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"no_tiket" text NOT NULL,
	"tanggal" date NOT NULL,
	"ritase_ke" integer NOT NULL,
	"armada_id" uuid NOT NULL,
	"no_pol" text,
	"sopir" text,
	"kelompok_nama" text,
	"kecamatan_nama" text,
	"kelurahan_asal" text,
	"jenis_nama" text,
	"berat_netto_kg" integer NOT NULL,
	"berat_bruto_kg" integer,
	"berat_tara_kg" integer,
	"berat_kosong_ref_kg" integer,
	"sumber" "sumber_transaksi" NOT NULL,
	"alasan_manual" text,
	"status" "status_transaksi" DEFAULT 'TERSIMPAN' NOT NULL,
	"waktu_perangkat" timestamp with time zone,
	"waktu_server" timestamp with time zone DEFAULT now() NOT NULL,
	"perangkat_id" uuid,
	"operator_nama" text NOT NULL,
	"audit_id" text NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "transaksi_timbang_no_tiket_unique" UNIQUE("no_tiket"),
	CONSTRAINT "transaksi_timbang_audit_id_unique" UNIQUE("audit_id"),
	CONSTRAINT "berat_netto_positif" CHECK ("transaksi_timbang"."berat_netto_kg" > 0),
	CONSTRAINT "alasan_manual_wajib" CHECK (("transaksi_timbang"."sumber" != 'MANUAL') OR ("transaksi_timbang"."alasan_manual" IS NOT NULL AND "transaksi_timbang"."alasan_manual" != ''))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"nama" text NOT NULL,
	"email" text,
	"telepon" text,
	"unit_kerja" text,
	"role" "role_user" DEFAULT 'ADMIN' NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "armada" ADD CONSTRAINT "armada_kelompok_id_kelompok_armada_id_fk" FOREIGN KEY ("kelompok_id") REFERENCES "public"."kelompok_armada"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "armada" ADD CONSTRAINT "armada_kecamatan_id_kecamatan_id_fk" FOREIGN KEY ("kecamatan_id") REFERENCES "public"."kecamatan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "armada" ADD CONSTRAINT "armada_jenis_id_jenis_kendaraan_id_fk" FOREIGN KEY ("jenis_id") REFERENCES "public"."jenis_kendaraan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "koreksi_transaksi" ADD CONSTRAINT "koreksi_transaksi_transaksi_id_transaksi_timbang_id_fk" FOREIGN KEY ("transaksi_id") REFERENCES "public"."transaksi_timbang"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_timbang" ADD CONSTRAINT "transaksi_timbang_armada_id_armada_id_fk" FOREIGN KEY ("armada_id") REFERENCES "public"."armada"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_timbang" ADD CONSTRAINT "transaksi_timbang_perangkat_id_perangkat_timbang_id_fk" FOREIGN KEY ("perangkat_id") REFERENCES "public"."perangkat_timbang"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_timbang" ADD CONSTRAINT "transaksi_timbang_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "armada_no_pol_norm_idx" ON "armada" USING btree ("no_pol_norm");--> statement-breakpoint
CREATE UNIQUE INDEX "armada_posisi_uq" ON "armada" USING btree ("kelompok_id",coalesce("kecamatan_id", 0),"urutan");--> statement-breakpoint
CREATE INDEX "transaksi_tanggal_idx" ON "transaksi_timbang" USING btree ("tanggal");--> statement-breakpoint
CREATE INDEX "transaksi_armada_tanggal_idx" ON "transaksi_timbang" USING btree ("armada_id","tanggal");--> statement-breakpoint
CREATE INDEX "transaksi_no_pol_idx" ON "transaksi_timbang" USING btree ("no_pol");--> statement-breakpoint
CREATE UNIQUE INDEX "transaksi_ritase_uq" ON "transaksi_timbang" USING btree ("armada_id","tanggal","ritase_ke");