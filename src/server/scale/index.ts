/**
 * Abstraksi perangkat timbangan.
 * Web hanya memakai SimulatedAdapter / DisabledAdapter. Nanti, aplikasi desktop (Tauri/Electron)
 * dapat menyuntikkan adapter serial/TCP yang mengimplementasikan interface yang sama
 * (browser tidak bisa membuka port serial/TCP mentah).
 */
export type ScaleStatus = "TERHUBUNG" | "TERPUTUS" | "MENUNGGU_KONFIGURASI";

export type ScaleReading = {
  beratNettoKg: number;
  beratBrutoKg?: number | null;
  beratTaraKg?: number | null;
  waktu: Date;
  stabil: boolean;
};

export interface ScaleAdapter {
  readonly mode: "simulated" | "disabled" | "device";
  readonly protokol: string | null;
  connect(): Promise<void>;
  onReading(cb: (reading: ScaleReading) => void): () => void;
  disconnect(): Promise<void>;
  status(): ScaleStatus;
}

/** Hash string deterministik (FNV-1a 32 bit). */
export function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export class SimulatedAdapter implements ScaleAdapter {
  readonly mode = "simulated" as const;
  readonly protokol = "TCP/IP (Simulasi)";
  private state: ScaleStatus = "TERPUTUS";
  private listeners = new Set<(r: ScaleReading) => void>();

  async connect() {
    this.state = "TERHUBUNG";
  }
  async disconnect() {
    this.state = "TERPUTUS";
  }
  status(): ScaleStatus {
    return "TERHUBUNG"; // mode simulasi selalu dianggap tersambung
  }
  onReading(cb: (r: ScaleReading) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  /**
   * Bacaan netto simulasi yang STABIL: ditentukan oleh seed (armada + tanggal + ritase),
   * sehingga pembacaan ulang untuk kendaraan/ritase yang sama memberi angka yang sama.
   * Besaran disesuaikan dengan berat kosong acuan (muatan ≈ 0,6–1,6 × berat kosong).
   */
  sampleReading(seed: string, beratKosongRefKg: number | null): ScaleReading {
    const base = beratKosongRefKg && beratKosongRefKg > 0 ? beratKosongRefKg : 1500;
    const r = (hashSeed(seed) % 1000) / 1000; // 0..0.999
    const faktor = 0.6 + r * 1.0;
    const netto = Math.max(10, Math.round((base * faktor) / 10) * 10);
    const reading: ScaleReading = { beratNettoKg: netto, waktu: new Date(), stabil: true };
    this.listeners.forEach((cb) => cb(reading));
    return reading;
  }
}

export class DisabledAdapter implements ScaleAdapter {
  readonly mode = "disabled" as const;
  readonly protokol = null;
  async connect() {}
  async disconnect() {}
  status(): ScaleStatus {
    return "MENUNGGU_KONFIGURASI";
  }
  onReading() {
    return () => {};
  }
}

let cached: ScaleAdapter | null = null;
export function getScaleAdapter(): ScaleAdapter {
  if (!cached) {
    cached = (process.env.SCALE_MODE ?? "simulated") === "disabled" ? new DisabledAdapter() : new SimulatedAdapter();
  }
  return cached;
}
export function resetScaleAdapterForTests() {
  cached = null;
}
