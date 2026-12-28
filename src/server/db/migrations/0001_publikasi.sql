CREATE TABLE "sitimbang_artikel" (
	"id" serial PRIMARY KEY NOT NULL,
	"judul" text NOT NULL,
	"ringkasan" text NOT NULL,
	"isi" text NOT NULL,
	"terbit_pada" timestamp with time zone,
	"diperbarui" timestamp with time zone DEFAULT now() NOT NULL
);
