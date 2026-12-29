CREATE TABLE desktop_receipt (id uuid PRIMARY KEY, operator_id uuid NOT NULL, device uuid NOT NULL, received_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE desktop_feed (rev bigserial PRIMARY KEY, sumber text NOT NULL, kunci text NOT NULL, isi jsonb, UNIQUE(sumber,kunci));
--> statement-breakpoint
CREATE FUNCTION desktop_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Pastikan urutan revisi sama dengan urutan commit. Simpan hanya versi terakhir.
  PERFORM pg_advisory_xact_lock(187229, 1);
  INSERT INTO desktop_feed (sumber,kunci,isi) VALUES
    (TG_TABLE_NAME, coalesce(to_jsonb(NEW),to_jsonb(OLD))->>TG_ARGV[0], to_jsonb(NEW))
    ON CONFLICT(sumber,kunci) DO UPDATE SET rev=excluded.rev, isi=excluded.isi;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON kecamatan FOR EACH ROW EXECUTE FUNCTION desktop_change('id');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'kecamatan',id::text,to_jsonb(t) FROM kecamatan t;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON kelompok_armada FOR EACH ROW EXECUTE FUNCTION desktop_change('id');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'kelompok_armada',id::text,to_jsonb(t) FROM kelompok_armada t;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON jenis_kendaraan FOR EACH ROW EXECUTE FUNCTION desktop_change('id');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'jenis_kendaraan',id::text,to_jsonb(t) FROM jenis_kendaraan t;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON master_tujuan_sampah FOR EACH ROW EXECUTE FUNCTION desktop_change('kode');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'master_tujuan_sampah',kode::text,to_jsonb(t) FROM master_tujuan_sampah t;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON perangkat_timbang FOR EACH ROW EXECUTE FUNCTION desktop_change('id');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'perangkat_timbang',id::text,to_jsonb(t) FROM perangkat_timbang t;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON armada FOR EACH ROW EXECUTE FUNCTION desktop_change('id');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'armada',id::text,to_jsonb(t) FROM armada t;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON transaksi_timbang FOR EACH ROW EXECUTE FUNCTION desktop_change('id');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'transaksi_timbang',id::text,to_jsonb(t) FROM transaksi_timbang t;
--> statement-breakpoint
CREATE TRIGGER desktop_change AFTER INSERT OR UPDATE OR DELETE ON koreksi_transaksi FOR EACH ROW EXECUTE FUNCTION desktop_change('id');
--> statement-breakpoint
INSERT INTO desktop_feed (sumber,kunci,isi) SELECT 'koreksi_transaksi',id::text,to_jsonb(t) FROM koreksi_transaksi t;
--> statement-breakpoint
CREATE TABLE desktop_device (id uuid PRIMARY KEY, operator_id uuid NOT NULL, last_seen timestamptz NOT NULL DEFAULT now(), aktif boolean NOT NULL DEFAULT true);
