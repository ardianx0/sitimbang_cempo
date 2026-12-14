"use client";
import { useState } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Field, Input, Select } from "./Field";
import { Icon } from "./Icon";
import { StatusBadge } from "./StatusBadge";
import { useTimbangan } from "./TimbanganProvider";
import { BAUD_RATES, parseTimbangan, type PengaturanTimbangan } from "@/lib/timbangan";
import { formatBerat } from "@/lib/format";

const LABEL_STATUS = { tidak_didukung: "Browser tidak didukung", terputus: "Belum terhubung", menghubungkan: "Menghubungkan…", terhubung: "Terhubung", galat: "Galat" } as const;

/** Pengaturan + cek koneksi timbangan RS232 (Web Serial). Pengaturan tersimpan per komputer/browser. */
export function PanelTimbangan() {
  const tb = useTimbangan();
  const p = tb.pengaturan;
  const [hasilUji, setHasilUji] = useState<{ ok: boolean; pesan: string } | null>(null);
  const [menguji, setMenguji] = useState(false);
  const [contoh, setContoh] = useState("ST,GS,+0012340kg");
  const u = <K extends keyof PengaturanTimbangan>(k: K, v: PengaturanTimbangan[K]) => tb.ubahPengaturan({ [k]: v } as Partial<PengaturanTimbangan>);
  const terhubung = tb.status === "terhubung";
  const uraian = parseTimbangan(contoh, p.polaKustom);

  async function uji() { setMenguji(true); setHasilUji(null); setHasilUji(await tb.uji()); setMenguji(false); }

  return (
    <section id="timbangan" className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-5 scroll-mt-20">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-title text-title-md text-light-on-surface">Koneksi Timbangan (RS232)</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">Berlaku untuk komputer/browser ini. Data dari timbangan dianggap <b>berat kotor</b>; netto = kotor − berat kosong kendaraan.</p>
        </div>
        <StatusBadge nada={terhubung ? "success" : tb.status === "galat" ? "error" : "warning"} titikStatus>{LABEL_STATUS[tb.status]}</StatusBadge>
      </header>

      {!tb.didukung && p.mode === "serial" && (
        <Alert nada="warning">Browser ini tidak mendukung Web Serial API. Gunakan <b>Google Chrome</b> atau <b>Microsoft Edge</b> (desktop) lewat <span className="font-mono">https</span> atau <span className="font-mono">localhost</span>. Untuk mencoba tanpa perangkat, pakai mode Simulasi.</Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Field label="Sumber Data" htmlFor="t-mode">
          <Select id="t-mode" value={p.mode} onChange={(e) => { u("mode", e.target.value as PengaturanTimbangan["mode"]); void tb.putuskan(); }}>
            <option value="serial">Timbangan RS232 (port COM)</option>
            <option value="simulasi">Simulasi (demo tanpa perangkat)</option>
          </Select>
        </Field>
        <Field label="Baud Rate" htmlFor="t-baud"><Select id="t-baud" value={p.baudRate} disabled={p.mode === "simulasi" || terhubung} onChange={(e) => u("baudRate", Number(e.target.value))}>{BAUD_RATES.map((b) => <option key={b} value={b}>{b}</option>)}</Select></Field>
        <Field label="Data Bits" htmlFor="t-db"><Select id="t-db" value={p.dataBits} disabled={p.mode === "simulasi" || terhubung} onChange={(e) => u("dataBits", Number(e.target.value) as 7 | 8)}><option value={8}>8</option><option value={7}>7</option></Select></Field>
        <Field label="Parity" htmlFor="t-par"><Select id="t-par" value={p.parity} disabled={p.mode === "simulasi" || terhubung} onChange={(e) => u("parity", e.target.value as PengaturanTimbangan["parity"])}><option value="none">None</option><option value="even">Even</option><option value="odd">Odd</option></Select></Field>
        <Field label="Stop Bits" htmlFor="t-sb"><Select id="t-sb" value={p.stopBits} disabled={p.mode === "simulasi" || terhubung} onChange={(e) => u("stopBits", Number(e.target.value) as 1 | 2)}><option value={1}>1</option><option value={2}>2</option></Select></Field>
        <Field label="Flow Control" htmlFor="t-fc"><Select id="t-fc" value={p.flowControl} disabled={p.mode === "simulasi" || terhubung} onChange={(e) => u("flowControl", e.target.value as "none" | "hardware")}><option value="none">None</option><option value="hardware">Hardware (RTS/CTS)</option></Select></Field>
        <div className="md:col-span-2">
          <Field label="Pola Pembacaan (opsional)" htmlFor="t-pola" bantuan="Regex dengan satu grup angka, mis. WT:(\d+). Kosongkan untuk deteksi otomatis.">
            <Input id="t-pola" value={p.polaKustom} onChange={(e) => u("polaKustom", e.target.value)} className="font-mono text-mono-md" placeholder="(kosong = otomatis)" />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {!terhubung
          ? <Button icon="usb" onClick={() => tb.hubungkan(true)} loading={tb.status === "menghubungkan"}>{p.mode === "simulasi" ? "Aktifkan Simulasi" : "Pilih Port & Hubungkan"}</Button>
          : <Button variant="secondary" icon="link_off" onClick={() => tb.putuskan()}>Putuskan</Button>}
        <Button variant="secondary" icon="network_check" onClick={uji} loading={menguji}>Tes Koneksi</Button>
        <label className="flex items-center gap-2 cursor-pointer ml-1">
          <input type="checkbox" checked={p.autoConnect} onChange={(e) => u("autoConnect", e.target.checked)} className="w-4 h-4 accent-light-secondary" />
          <span className="font-body text-body-sm">Hubungkan otomatis saat aplikasi dibuka</span>
        </label>
      </div>
      <p className="font-body text-body-sm text-light-on-surface-variant -mt-2">Daftar port (mis. COM3) muncul pada jendela pilihan browser saat menekan “Pilih Port & Hubungkan”. {tb.infoPort && <>Port aktif: <b>{tb.infoPort}</b>.</>}</p>

      {tb.galat && <Alert nada="error">{tb.galat}</Alert>}
      {hasilUji && <Alert nada={hasilUji.ok ? "success" : "error"}>{hasilUji.pesan}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-light-outline-variant overflow-hidden">
          <div className="px-4 py-2.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between">
            <span className="font-label text-label-md">Bacaan Langsung</span>
            {tb.bacaan && <StatusBadge nada={tb.segar ? (tb.bacaan.stabil ? "success" : "info") : "warning"}>{!tb.segar ? "Basi" : tb.bacaan.stabil ? "Stabil" : "Belum stabil"}</StatusBadge>}
          </div>
          <div className="p-4 flex flex-col gap-3">
            <p className="font-display text-display-lg text-deep-forest tabular-nums">{tb.bacaan ? formatBerat(tb.bacaan.kg) : "— kg"}</p>
            <div className="bg-text-primary text-pure-white rounded p-3 font-mono text-mono-md min-h-[120px] max-h-40 overflow-auto" aria-label="Data mentah dari port">
              {tb.log.length ? tb.log.map((l, i) => <div key={i} className={i === 0 ? "" : "opacity-60"}>{l}</div>) : <span className="opacity-60">Belum ada data masuk.</span>}
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-light-outline-variant overflow-hidden">
          <div className="px-4 py-2.5 bg-light-surface-container-low border-b border-light-outline-variant"><span className="font-label text-label-md">Uji Format Data</span></div>
          <div className="p-4 flex flex-col gap-3">
            <Field label="Contoh satu baris dari indikator" htmlFor="t-contoh"><Input id="t-contoh" value={contoh} onChange={(e) => setContoh(e.target.value)} className="font-mono text-mono-md" /></Field>
            {uraian ? <Alert nada="success">Terbaca <b>{formatBerat(uraian.kg)}</b> · {uraian.stabil ? "stabil" : "belum stabil"}</Alert> : <Alert nada="warning">Angka tidak ditemukan pada baris ini. Atur pola pembacaan.</Alert>}
            <p className="font-body text-body-sm text-light-on-surface-variant">Salin salah satu baris dari kotak hitam di samping untuk memastikan format pembacaan sudah cocok.</p>
          </div>
        </div>
      </div>

      <div className="border-t border-light-outline-variant pt-4 max-w-xl">
        <Field label="Keterangan Bawaan Input Manual" htmlFor="t-ket" bantuan="Terisi otomatis di Loket saat timbangan belum terhubung; operator tetap bisa mengubahnya per transaksi.">
          <div className="relative"><Icon name="edit_note" className="text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input id="t-ket" value={p.keteranganManual} onChange={(e) => u("keteranganManual", e.target.value)} className="pl-9" /></div>
        </Field>
      </div>
    </section>
  );
}
