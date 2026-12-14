import { describe, expect, it } from "vitest";
import { parseTimbangan } from "@/lib/timbangan";

describe("parseTimbangan (RS232)", () => {
  it("format umum indikator", () => {
    expect(parseTimbangan("ST,GS,+0012340kg")).toEqual({ kg: 12340, stabil: true });
    expect(parseTimbangan("WT:001234 kg\r\n")).toEqual({ kg: 1234, stabil: true });
    expect(parseTimbangan("   5.680 kg")).toMatchObject({ kg: 6 }); // desimal → dibulatkan; truk umumnya bilangan bulat
    expect(parseTimbangan("  4280 kg")).toEqual({ kg: 4280, stabil: true });
  });
  it("mendeteksi belum stabil", () => {
    expect(parseTimbangan("US,GS,+0004100kg")?.stabil).toBe(false);
    expect(parseTimbangan("4100 kg M")?.stabil).toBe(false);
    expect(parseTimbangan("ST,GS,+0004100kg")?.stabil).toBe(true);
  });
  it("satuan gram dikonversi ke kg", () => {
    expect(parseTimbangan("4280000 g")).toEqual({ kg: 4280, stabil: true });
  });
  it("baris tanpa angka / kosong → null", () => {
    expect(parseTimbangan("")).toBeNull();
    expect(parseTimbangan("ERR OVERLOAD")).toBeNull();
  });
  it("pola kustom memakai grup tangkap pertama; pola rusak jatuh ke otomatis", () => {
    expect(parseTimbangan("A12 B=3400 C9", "B=(\\d+)")).toEqual({ kg: 3400, stabil: true });
    expect(parseTimbangan("1500 kg", "([")).toEqual({ kg: 1500, stabil: true });
  });
});
