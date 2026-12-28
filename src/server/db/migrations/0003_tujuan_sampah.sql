CREATE TYPE "public"."tujuan_sampah" AS ENUM('WASTE_PROCESSING', 'LANDFILL');--> statement-breakpoint
ALTER TABLE "transaksi_timbang" ADD COLUMN "tujuan" "tujuan_sampah";