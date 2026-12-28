import { z } from "zod";
import { BERAT_NETTO_MAX_KG } from "@/lib/constants";

const teksOpsional = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .optional()
    .nullable()
    .transform((v) => (v == null || v === "" ? null : v));

const intOpsional = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "") return null;
    const n = typeof v === "number" ? v : Number(String(v).replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: "Harus bilangan bulat ≥ 0" });
      return z.NEVER;
    }
    return n;
  });

/** Netto: bilangan bulat > 0 dan ≤ batas wajar. Menerima angka atau string "4.280". */
export const beratSchema = (label = "Berat netto") =>
  z
  .union([z.number(), z.string()])
  .transform((v, ctx) => {
    const n = typeof v === "number" ? v : Number(String(v).trim().replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(n) || !Number.isInteger(n)) {
      ctx.addIssue({ code: "custom", message: `${label} harus berupa bilangan bulat (kg)` });
      return z.NEVER;
    }
    if (n <= 0) {
      ctx.addIssue({ code: "custom", message: `${label} harus lebih dari 0 kg` });
      return z.NEVER;
    }
    if (n > BERAT_NETTO_MAX_KG) {
      ctx.addIssue({
        code: "custom",
        message: `${label} melebihi batas wajar (${BERAT_NETTO_MAX_KG.toLocaleString("id-ID")} kg)`,
      });
      return z.NEVER;
    }
    return n;
  });
export const nettoSchema = beratSchema();

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Nama pengguna wajib diisi").max(100),
  password: z.string().min(1, "Kata sandi wajib diisi").max(200),
  ingat: z.boolean().optional().default(false),
});

export const profilSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Format email tidak valid"),
  telepon: teksOpsional(40),
  unitKerja: teksOpsional(160),
});

export const gantiSandiSchema = z
  .object({
    sandiLama: z.string().min(1, "Kata sandi saat ini wajib diisi"),
    sandiBaru: z.string().min(8, "Kata sandi baru minimal 8 karakter").max(100),
    konfirmasi: z.string(),
  })
  .refine((d) => d.sandiBaru === d.konfirmasi, { path: ["konfirmasi"], message: "Konfirmasi kata sandi tidak cocok" });

export const armadaSchema = z.object({
  kelompokId: z.coerce.number().int().positive("Kelompok armada wajib dipilih"),
  kecamatanId: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === undefined || v === "" ? null : Number(v))),
  jenisId: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === undefined || v === "" ? null : Number(v))),
  noPol: teksOpsional(20), // boleh kosong (armada tanpa plat)
  namaRute: teksOpsional(120),
  kelurahanAsal: teksOpsional(120),
  sopir: teksOpsional(120),
  alamatAsal: teksOpsional(200),
  beratKosongKg: intOpsional, // boleh kosong
  status: z.enum(["AKTIF", "PERAWATAN"]).default("AKTIF"),
  keterangan: teksOpsional(300),
});
export type ArmadaInput = z.infer<typeof armadaSchema>;

export const kelompokSchema = z.object({
  nama: z.string().trim().min(2, "Nama kelompok minimal 2 karakter").max(120),
  keterangan: teksOpsional(300),
  tipe: z.enum(["KELURAHAN", "INSTANSI", "UMUM"]).default("INSTANSI"),
  aktif: z.boolean().optional().default(true),
});

export const KETERANGAN_MANUAL_DEFAULT = "Perangkat bermasalah";

/**
 * Simpan transaksi. `beratKotorKg` = angka MENTAH dari timbangan (bruto) atau yang dibaca operator dari indikator.
 * Netto dihitung server: bruto − berat kosong (data kendaraan). Bila kendaraan belum punya berat kosong,
 * operator mengisi `beratKosongKg` (dan boleh menyimpannya ke data kendaraan lewat `simpanBeratKosong`).
 */
export const transaksiBuatSchema = z
  .object({
    armadaId: z.uuid("Armada tidak valid"),
    tujuan: z.string().trim().min(1, "Pilih tujuan sampah.").max(64),
    sumber: z.enum(["TIMBANGAN", "MANUAL"]),
    beratKotorKg: beratSchema("Berat kotor"),
    keterangan: z.string().trim().max(300).optional().nullable(),
    beratKosongKg: beratSchema("Berat kosong").optional(),
    simpanBeratKosong: z.boolean().optional().default(true),
    konfirmasiPeringatan: z.boolean().optional().default(false),
  })
  .superRefine((d, ctx) => {
    if (d.sumber === "MANUAL" && (!d.keterangan || d.keterangan.length < 3))
      ctx.addIssue({ code: "custom", path: ["keterangan"], message: "Keterangan input manual wajib diisi" });
  });

export const koreksiSchema = z.object({
  beratBaruKg: nettoSchema,
  alasan: z.string().trim().min(3, "Alasan koreksi wajib diisi").max(300),
  konfirmasiPeringatan: z.boolean().optional().default(false),
});

const tanggalStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");
const halaman = z.coerce.number().int().min(1).default(1);
const perHalaman = z.coerce.number().int().refine((n) => [10, 25, 50].includes(n), "perPage harus 10, 25, atau 50").default(10);

export const transaksiQuerySchema = z.object({
  q: z.string().trim().optional(),
  tanggal: tanggalStr.optional(),
  dari: tanggalStr.optional(),
  sampai: tanggalStr.optional(),
  kecamatan: z.string().trim().optional(),
  kelompokId: z.coerce.number().int().optional(),
  status: z.enum(["TERSIMPAN", "MENUNGGU_VALIDASI"]).optional(),
  sumber: z.enum(["TIMBANGAN", "MANUAL", "IMPOR"]).optional(),
  catatan: z.enum(["ASLI", "KOREKSI"]).optional(),
  page: halaman,
  perPage: perHalaman,
});
export type TransaksiQuery = z.infer<typeof transaksiQuerySchema>;

export const armadaQuerySchema = z.object({
  q: z.string().trim().optional(),
  kelompokId: z.coerce.number().int().optional(),
  kecamatanId: z.coerce.number().int().optional(),
  status: z.enum(["AKTIF", "PERAWATAN"]).optional(),
  verifikasi: z.enum(["1"]).optional(),
  page: halaman,
  perPage: perHalaman,
});
export type ArmadaQuery = z.infer<typeof armadaQuerySchema>;

export const dashboardQuerySchema = z.object({
  periode: z.enum(["hari", "7hari", "bulan"]).default("hari"),
});
export const formHarianQuerySchema = z.object({ tanggal: tanggalStr });
