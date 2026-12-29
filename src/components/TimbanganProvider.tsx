"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BACAAN_BASI_MS, muatPengaturan, parseTimbangan, PENGATURAN_BAWAAN, simpanPengaturan, type Bacaan, type PengaturanTimbangan } from "@/lib/timbangan";

/** Tipe minimal Web Serial API (belum ada di lib.dom). */
type SerialPortLike = {
  open(o: { baudRate: number; dataBits: number; stopBits: number; parity: string; flowControl: string }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  getInfo?: () => { usbVendorId?: number; usbProductId?: number };
};
type SerialLike = {
  requestPort(): Promise<SerialPortLike>;
  getPorts(): Promise<SerialPortLike[]>;
  addEventListener(t: "connect" | "disconnect", cb: () => void): void;
  removeEventListener(t: "connect" | "disconnect", cb: () => void): void;
};

export type StatusKoneksi = "tidak_didukung" | "terputus" | "menghubungkan" | "terhubung" | "galat";

type Ctx = {
  status: StatusKoneksi;
  didukung: boolean;
  pengaturan: PengaturanTimbangan;
  ubahPengaturan: (p: Partial<PengaturanTimbangan>) => void;
  /** Bacaan terakhir (mentah = berat KOTOR dari timbangan). null bila belum ada. */
  bacaan: Bacaan | null;
  /** true bila bacaan datang dalam beberapa detik terakhir. */
  segar: boolean;
  /** Berat kotor siap dipakai: terhubung + data segar. (Kestabilan dicek terpisah lewat bacaan.stabil.) */
  siap: boolean;
  log: string[];
  galat: string | null;
  infoPort: string | null;
  hubungkan: (pilihPort?: boolean) => Promise<void>;
  putuskan: () => Promise<void>;
  /** Uji sambungan: menunggu data hingga timeout. */
  uji: () => Promise<{ ok: boolean; pesan: string }>;
  /** Hanya untuk mode simulasi: tetapkan berat kotor target agar simulator meniru truk di jembatan timbang. */
  setTargetSimulasi: (kg: number | null) => void;
};

const KonteksTimbangan = createContext<Ctx | null>(null);
export const useTimbangan = () => {
  const c = useContext(KonteksTimbangan);
  if (!c) throw new Error("useTimbangan harus di dalam TimbanganProvider");
  return c;
};

export function TimbanganProvider({ children }: { children: ReactNode }) {
  const [pengaturan, setPengaturan] = useState<PengaturanTimbangan>(PENGATURAN_BAWAAN);
  const [status, setStatus] = useState<StatusKoneksi>("terputus");
  const [bacaan, setBacaan] = useState<Bacaan | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [infoPort, setInfoPort] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [didukung, setDidukung] = useState(true);

  const portRef = useRef<SerialPortLike | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const tutupRef = useRef<Promise<void> | null>(null);
  const pengRef = useRef(pengaturan);
  const bacaanRef = useRef<Bacaan | null>(null);
  const simTarget = useRef<number | null>(null);
  const simFase = useRef(0);
  const simTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { pengRef.current = pengaturan; }, [pengaturan]);

  const serial = (): SerialLike | null => (typeof navigator !== "undefined" && "serial" in navigator ? ((navigator as unknown as { serial: SerialLike }).serial) : null);

  const catat = useCallback((mentah: string, kg: { kg: number; stabil: boolean } | null) => {
    setLog((l) => [`${new Date().toLocaleTimeString("id-ID", { hour12: false })}  ${mentah.trim() || "(kosong)"}`, ...l].slice(0, 12));
    if (kg) { const b = { ...kg, at: Date.now(), mentah }; bacaanRef.current = b; setBacaan(b); }
  }, []);

  const hentikanSim = () => { if (simTimer.current) clearInterval(simTimer.current); simTimer.current = null; };

  const putuskan = useCallback(async () => {
    hentikanSim();
    try { await readerRef.current?.cancel(); } catch { /* sudah tertutup */ }
    try { await tutupRef.current; } catch { /* abaikan */ }
    try { await portRef.current?.close(); } catch { /* sudah tertutup */ }
    readerRef.current = null; portRef.current = null; tutupRef.current = null;
    setStatus(serial() || pengRef.current.mode === "simulasi" ? "terputus" : "tidak_didukung");
    setBacaan(null); bacaanRef.current = null;
  }, []);

  const mulaiSimulasi = useCallback(() => {
    hentikanSim();
    simFase.current = 0;
    setStatus("terhubung"); setGalat(null); setInfoPort("Simulator (data contoh)");
    simTimer.current = setInterval(() => {
      const t = simTarget.current ?? 0;
      simFase.current += 1;
      const stabil = simFase.current > 3;
      const kg = t > 0 ? (stabil ? t : Math.round(t * ([0.4, 0.8, 0.95][simFase.current - 1] ?? 1))) : 0;
      const mentah = `${stabil ? "ST" : "US"},GS,${String(kg).padStart(7, "0")}kg`;
      catat(mentah, { kg, stabil });
    }, 500);
  }, [catat]);

  const bukaPort = useCallback(async (port: SerialPortLike) => {
    const p = pengRef.current;
    await port.open({ baudRate: p.baudRate, dataBits: p.dataBits, stopBits: p.stopBits, parity: p.parity, flowControl: p.flowControl });
    portRef.current = port;
    const info = port.getInfo?.();
    setInfoPort(info?.usbVendorId ? `USB-Serial ${info.usbVendorId.toString(16).toUpperCase()}:${(info.usbProductId ?? 0).toString(16).toUpperCase()}` : "Port serial");
    setStatus("terhubung"); setGalat(null);
    const dec = new TextDecoderStream();
    tutupRef.current = port.readable!.pipeTo(dec.writable as unknown as WritableStream<Uint8Array>).catch(() => undefined);
    const reader = dec.readable.getReader();
    readerRef.current = reader;
    void (async () => {
      let buf = "";
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += value;
          const bagian = buf.split(/[\r\n\x02\x03]+/);
          buf = bagian.pop() ?? "";
          if (buf.length > 200) buf = buf.slice(-200);
          for (const b of bagian) if (b.trim()) catat(b, parseTimbangan(b, pengRef.current.polaKustom));
        }
      } catch (e) {
        setGalat(e instanceof Error ? e.message : "Koneksi terputus.");
      } finally {
        if (portRef.current === port) { setStatus("terputus"); }
      }
    })();
  }, [catat]);

  const hubungkan = useCallback(async (pilihPort = true) => {
    setGalat(null);
    if (pengRef.current.mode === "simulasi") { mulaiSimulasi(); return; }
    const s = serial();
    if (!s) { setStatus("tidak_didukung"); setGalat("Browser ini tidak mendukung Web Serial. Gunakan Chrome atau Edge (versi desktop)."); return; }
    setStatus("menghubungkan");
    try {
      await putuskan();
      setStatus("menghubungkan");
      let port: SerialPortLike | undefined;
      if (!pilihPort) port = (await s.getPorts())[0];
      if (!port) port = await s.requestPort();
      await bukaPort(port);
    } catch (e) {
      const nama = e instanceof Error ? e.name : "";
      setStatus(nama === "NotFoundError" ? "terputus" : "galat");
      setGalat(
        nama === "NotFoundError" ? "Tidak ada port yang dipilih."
        : nama === "InvalidStateError" || /already open|Failed to open/i.test(e instanceof Error ? e.message : "") ? "Port tidak dapat dibuka. Pastikan tidak dipakai aplikasi/tab lain, lalu coba lagi."
        : e instanceof Error ? e.message : "Gagal menghubungkan.");
    }
  }, [bukaPort, mulaiSimulasi, putuskan]);

  // Inisialisasi: muat pengaturan lokal, deteksi dukungan, sambung otomatis bila diizinkan.
  useEffect(() => {
    const p = muatPengaturan();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- membaca localStorage setelah mount (hindari mismatch hidrasi)
    setPengaturan(p); pengRef.current = p;
    const s = serial();
    setDidukung(!!s);
    if (!s && p.mode === "serial") { setStatus("tidak_didukung"); return; }
    if (p.autoConnect) { void hubungkan(false); }
    const saatLepas = () => { setStatus("terputus"); setGalat("Perangkat serial dilepas."); };
    s?.addEventListener("disconnect", saatLepas);
    const sambungUlang = () => {
      if (pengRef.current.autoConnect && pengRef.current.mode === "serial") void hubungkan(false);
    };
    if (process.env.SITIMBANG_DESKTOP === "true") s?.addEventListener("connect", sambungUlang);
    return () => {
      s?.removeEventListener("disconnect", saatLepas);
      s?.removeEventListener("connect", sambungUlang);
      hentikanSim();
      if (process.env.SITIMBANG_DESKTOP === "true") void putuskan();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya saat mount
  }, []);

  useEffect(() => {
    if (status !== "terhubung") return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  const ubahPengaturan = useCallback((u: Partial<PengaturanTimbangan>) => {
    setPengaturan((lama) => { const baru = { ...lama, ...u }; simpanPengaturan(baru); pengRef.current = baru; return baru; });
  }, []);

  const uji = useCallback(async () => {
    if (status !== "terhubung") await hubungkan(true);
    const mulai = Date.now();
    setBacaan(null); bacaanRef.current = null;
    while (Date.now() - mulai < 5000) {
      await new Promise((r) => setTimeout(r, 250));
      if (portRef.current || simTimer.current) {
        const tersedia = bacaanRef.current as Bacaan | null;
        if (tersedia) return { ok: true, pesan: `Terhubung dan menerima data: ${tersedia.kg.toLocaleString("id-ID")} kg (${tersedia.stabil ? "stabil" : "belum stabil"}).` };
      }
    }
    if (!portRef.current && !simTimer.current) return { ok: false, pesan: "Port tidak terbuka. Pilih port lalu hubungkan." };
    return { ok: false, pesan: "Port terbuka tetapi tidak ada data masuk dalam 5 detik. Periksa kabel, baud rate/parity, atau pastikan indikator mengirim data kontinu." };
  }, [hubungkan, status]);

  const setTargetSimulasi = useCallback((kg: number | null) => { simTarget.current = kg; simFase.current = 0; }, []);

  const segar = !!bacaan && Date.now() - bacaan.at < BACAAN_BASI_MS && tick >= 0;
  const nilai = useMemo<Ctx>(() => ({ status, didukung, pengaturan, ubahPengaturan, bacaan, segar, siap: status === "terhubung" && segar, log, galat, infoPort, hubungkan, putuskan, uji, setTargetSimulasi }),
    [status, didukung, pengaturan, ubahPengaturan, bacaan, segar, log, galat, infoPort, hubungkan, putuskan, uji, setTargetSimulasi]);
  return <KonteksTimbangan.Provider value={nilai}>{children}</KonteksTimbangan.Provider>;
}
