import { describe, expect, it } from "vitest";
import { formatAuditId, formatBerat, formatNoTiket, geserHari, normalizeNoPol, tanggalWIB } from "@/lib/format";
import { validasiNetto } from "@/server/services/netto";
import { nettoSchema } from "@/server/validators";
import { hashSeed, SimulatedAdapter } from "@/server/scale";

describe("normalisasi nomor polisi", () => {
  it("huruf besar, abaikan spasi dan strip", () => {
    expect(normalizeNoPol("ad 8421 xa")).toBe("AD8421XA");
    expect(normalizeNoPol(" AD-8421-XA ")).toBe("AD8421XA");
    expect(normalizeNoPol("AD  8421\tXA")).toBe("AD8421XA");
  });
  it("kosong → null", () => {
    expect(normalizeNoPol(null)).toBeNull();
    expect(normalizeNoPol("")).toBeNull();
    expect(normalizeNoPol(undefined)).toBeNull();
  });
});

describe("format id-ID & penomoran", () => {
  it("format tiket dan audit", () => {
    expect(formatNoTiket("2026-11-30", 39)).toBe("TKT-20261130-0039");
    expect(formatAuditId("2026-11-30", 1)).toBe("AUD-20261130-0001");
  });
  it("format berat memakai titik ribuan", () => {
    expect(formatBerat(4280)).toBe("4.280 kg");
    expect(formatBerat(null)).toBe("—");
  });
  it("tanggal 'hari ini' dihitung di Asia/Jakarta, bukan UTC", () => {
    expect(tanggalWIB(new Date("2026-11-30T17:30:00Z"))).toBe("2026-12-01"); // 00:30 WIB
    expect(tanggalWIB(new Date("2026-11-30T16:59:59Z"))).toBe("2026-11-30"); // 23:59 WIB
    expect(geserHari("2026-12-01", -1)).toBe("2026-11-30");
  });
});

describe("validasi netto", () => {
  it("menolak nol, negatif, desimal, dan di atas batas", () => {
    expect(validasiNetto(0, 1000).ok).toBe(false);
    expect(validasiNetto(-5, 1000).ok).toBe(false);
    expect(validasiNetto(10.5, 1000).ok).toBe(false);
    expect(validasiNetto(60_001, 1000).ok).toBe(false);
  });
  it("menerima nilai wajar tanpa peringatan", () => {
    expect(validasiNetto(1200, 1000)).toEqual({ ok: true, peringatan: null });
  });
  it("memberi peringatan (bukan blokir) bila jauh di luar kewajaran jenis kendaraan", () => {
    const r = validasiNetto(9000, 1000);
    expect(r.ok).toBe(true);
    expect(r.ok && r.peringatan).toBeTruthy();
    const kecil = validasiNetto(10, 1000);
    expect(kecil.ok && kecil.peringatan).toBeTruthy();
  });
  it("skema Zod: menerima '4.280' dan menolak teks / nol", () => {
    expect(nettoSchema.parse("4.280")).toBe(4280);
    expect(nettoSchema.parse(4280)).toBe(4280);
    expect(() => nettoSchema.parse("abc")).toThrow();
    expect(() => nettoSchema.parse(0)).toThrow();
    expect(() => nettoSchema.parse(60001)).toThrow();
  });
});

describe("ScaleAdapter simulasi", () => {
  it("bacaan stabil untuk seed yang sama dan berbeda untuk seed lain", () => {
    const s = new SimulatedAdapter();
    expect(s.sampleReading("a|2026-11-30|1", 1000).beratNettoKg).toBe(s.sampleReading("a|2026-11-30|1", 1000).beratNettoKg);
    expect(hashSeed("x")).not.toBe(hashSeed("y"));
    expect(s.status()).toBe("TERHUBUNG");
  });
});
