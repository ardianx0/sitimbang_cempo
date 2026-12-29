import { z } from "zod";
import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { AppError } from "@/server/errors";
import {
  armadaSchema,
  kelompokSchema,
  transaksiBuatSchema,
  koreksiSchema,
} from "@/server/validators";
import { tanggalWIB } from "@/lib/format";
import {
  buatArmada,
  getArmada,
  hapusArmada,
  ubahArmada,
  ubahStatusArmada,
} from "./armada";
import { buatKelompok, getKelompok, ubahKelompok } from "./kelompok";
import { daftarTujuan, kelolaTujuan, perubahanTujuan } from "./tujuan";
import {
  buatTransaksi,
  getDetail,
  koreksiNetto,
  type Pengguna,
} from "./transaksi";

export const perintah = z.object({
  id: z.uuid(),
  device: z.uuid(),
  waktu: z.iso.datetime(),
  urut: z.int().min(1).max(999999),
  path: z.string().max(140),
  method: z.enum(["POST", "PATCH", "DELETE"]),
  data: z.unknown(),
  awal: z.string().max(8000).optional(),
});
export type Perintah = z.infer<typeof perintah>;
export function tiket(device: string, waktu: Date, urut: number) {
  return [
    "TKT",
    tanggalWIB(waktu).replaceAll("-", ""),
    "L" + device.replaceAll("-", "").slice(0, 12).toUpperCase(),
    String(urut).padStart(4, "0"),
  ].join("-");
}

// Bandingkan nilai bisnis, tanpa nomor urut internal yang bisa berbeda antar loket.
export async function kondisiAwal(c: Perintah) {
  const [, , jenis, id] = c.path.split("/");
  if (jenis === "armada" && id) {
    const a = await getArmada(z.uuid().parse(id));
    return JSON.stringify(armadaSchema.parse(a));
  }
  if (jenis === "kelompok" && id)
    return JSON.stringify(
      kelompokSchema.parse(
        await getKelompok(z.coerce.number().int().parse(id)),
      ),
    );
  if (jenis === "tujuan-sampah") {
    const d = perubahanTujuan.parse(c.data);
    if (d.aksi !== "tambah") {
      const t = (await daftarTujuan(true)).find((t) => t.kode === d.kode);
      return JSON.stringify([t?.nama, t?.keterangan, t?.aktif]);
    }
  }
  if (jenis === "transaksi") {
    if (id) {
      const t = await getDetail(z.uuid().parse(id));
      return JSON.stringify([t.beratNettoKg, t.koreksi.length]);
    }
    const d = transaksiBuatSchema.parse(c.data);
    const a = await getArmada(d.armadaId);
    const tujuan = (await daftarTujuan()).find((t) => t.kode === d.tujuan);
    return JSON.stringify([
      a.noPol,
      a.beratKosongKg,
      a.kelompokId,
      a.sopir,
      a.kecamatanId,
      a.jenisId,
      a.kelurahanAsal,
      a.namaRute,
      tujuan?.nama,
    ]);
  }
  return "";
}

export async function jalankan(c: Perintah, user: Pengguna) {
  const aksi = c.method + " " + c.path;
  const waktu = new Date(c.waktu);
  if (waktu.getTime() > Date.now() + 300000)
    throw new AppError("JAM", "Periksa waktu komputer.", 409);
  if (aksi === "POST /api/transaksi")
    return buatTransaksi(transaksiBuatSchema.parse(c.data), user, {
      id: c.id,
      waktu,
      tiket: tiket(c.device, waktu, c.urut),
    });
  if (/^POST \/api\/transaksi\/[^/]+\/koreksi$/.test(aksi))
    return koreksiNetto(
      z.uuid().parse(c.path.split("/")[3]),
      koreksiSchema.parse(c.data),
      user,
      { id: c.id, waktu },
    );
  if (aksi === "POST /api/armada")
    return buatArmada(armadaSchema.parse(c.data), c.id);
  if (/^(PATCH|DELETE) \/api\/armada\/[^/]+$/.test(aksi)) {
    const id = z.uuid().parse(c.path.split("/")[3]);
    if (c.method === "DELETE") return hapusArmada(id);
    const status = z
      .object({ status: z.enum(["AKTIF", "PERAWATAN"]) })
      .strict()
      .safeParse(c.data);
    return status.success
      ? ubahStatusArmada(id, status.data.status)
      : ubahArmada(id, armadaSchema.parse(c.data));
  }
  // Ruang ID tinggi untuk kelompok yang dibuat offline, tetap dalam int4.
  if (aksi === "POST /api/kelompok")
    return buatKelompok(
      kelompokSchema.parse(c.data),
      1000000000 + (parseInt(c.id.slice(0, 8), 16) % 1000000000),
    );
  if (/^PATCH \/api\/kelompok\/\d+$/.test(aksi))
    return ubahKelompok(
      Number(c.path.split("/")[3]),
      kelompokSchema.parse(c.data),
    );
  if (aksi === "POST /api/tujuan-sampah")
    return kelolaTujuan(perubahanTujuan.parse(c.data), c.id);
  throw new AppError("AKSI", "Aksi desktop tidak dikenal.");
}

// Dipanggil di dalam transaksi yang sama dengan operasi domain.
export async function terima(c: Perintah, user: Pengguna) {
  const r = await db.execute(
    sql`insert into desktop_receipt(id,operator_id,device) values (${c.id},${user.userId},${c.device}) on conflict do nothing returning id`,
  );
  if (!r.rows.length) {
    const own = await db.execute(
      sql`select 1 from desktop_receipt where id=${c.id} and operator_id=${user.userId} and device=${c.device}`,
    );
    if (!own.rows.length)
      throw new AppError("ID", "ID operasi sudah dipakai.", 409);
    return { id: c.id };
  }
  // Kunci baris yang diperiksa sampai operasi selesai.
  const [, , jenis, id] = c.path.split("/");
  if (jenis === "armada" && id)
    await db.execute(
      sql`select id from armada where id=${z.uuid().parse(id)} for update`,
    );
  if (jenis === "kelompok" && id)
    await db.execute(
      sql`select id from kelompok_armada where id=${z.coerce.number().int().parse(id)} for update`,
    );
  if (jenis === "transaksi" && id)
    await db.execute(
      sql`select id from transaksi_timbang where id=${z.uuid().parse(id)} for update`,
    );
  if (jenis === "transaksi" && !id) {
    const d = transaksiBuatSchema.parse(c.data);
    await db.execute(
      sql`select id from armada where id=${d.armadaId} for update`,
    );
    await db.execute(
      sql`select kode from master_tujuan_sampah where kode=${d.tujuan} for share`,
    );
  }
  if (jenis === "tujuan-sampah")
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtext('master_tujuan_sampah'))`,
    );
  const pusat = await kondisiAwal(c);
  if (c.awal !== pusat)
    throw new AppError(
      "KONFLIK",
      "Data pusat berubah. Periksa sebelum melanjutkan.",
      409,
      { pusat },
    );
  await jalankan(c, user);
  return { id: c.id };
}
