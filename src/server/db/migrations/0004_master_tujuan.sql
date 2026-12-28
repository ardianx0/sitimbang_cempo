CREATE TABLE "master_tujuan_sampah" (
	"kode" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"keterangan" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" serial NOT NULL
);
--> statement-breakpoint
ALTER TABLE "transaksi_timbang" ALTER COLUMN "tujuan" SET DATA TYPE text USING "tujuan"::text;--> statement-breakpoint
ALTER TABLE "transaksi_timbang" ADD COLUMN "tujuan_nama" text;--> statement-breakpoint
CREATE UNIQUE INDEX "tujuan_nama_unik" ON "master_tujuan_sampah" USING btree (lower("nama"));--> statement-breakpoint
INSERT INTO "master_tujuan_sampah" ("kode", "nama", "keterangan") VALUES
  ('WASTE_PROCESSING', 'Waste Processing', 'Pengolahan sampah'),
  ('LANDFILL', 'Landfill', 'Penimbunan sampah');
--> statement-breakpoint
UPDATE "transaksi_timbang" AS t SET "tujuan_nama" = m."nama"
FROM "master_tujuan_sampah" AS m WHERE t."tujuan" = m."kode";
--> statement-breakpoint
ALTER TABLE "transaksi_timbang" ADD CONSTRAINT "transaksi_timbang_tujuan_master_tujuan_sampah_kode_fk" FOREIGN KEY ("tujuan") REFERENCES "public"."master_tujuan_sampah"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
DROP TYPE "public"."tujuan_sampah";