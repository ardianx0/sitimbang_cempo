"use client";
import { useEffect, useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Field, Input } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { ApiError, apiFetch } from "@/lib/api";
import { PerangkatDesktop } from "@/components/PerangkatDesktop";
import { PanelTimbangan } from "@/components/PanelTimbangan";
import { useApi } from "@/lib/use-api";

type Akun = { username: string; nama: string; email: string | null; telepon: string | null; unitKerja: string | null; role: string };

export default function PengaturanPage() {
  const { data, loading, error } = useApi<Akun>("/api/akun");
  const [p, setP] = useState({ nama: "", email: "", telepon: "", unitKerja: "" });
  const [pesanP, setPesanP] = useState<{ nada: "success" | "error"; t: string } | null>(null);
  const [fgP, setFgP] = useState<Record<string, string>>({});
  const [sp, setSp] = useState(false);
  const [s, setS] = useState({ sandiLama: "", sandiBaru: "", konfirmasi: "" });
  const [pesanS, setPesanS] = useState<{ nada: "success" | "error"; t: string } | null>(null);
  const [fgS, setFgS] = useState<Record<string, string>>({});
  const [ss, setSs] = useState(false);

  // Mengisi formulir dari data server yang baru dimuat.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (data) setP({ nama: data.nama, email: data.email ?? "", telepon: data.telepon ?? "", unitKerja: data.unitKerja ?? "" }); }, [data]);

  async function simpanProfil() {
    setSp(true); setPesanP(null); setFgP({});
    try { await apiFetch("/api/akun", { method: "PATCH", json: p }); setPesanP({ nada: "success", t: "Profil berhasil disimpan." }); }
    catch (e) { if (e instanceof ApiError) { setFgP(e.details?.fields ?? {}); setPesanP({ nada: "error", t: e.message }); } }
    finally { setSp(false); }
  }
  async function gantiSandi() {
    setSs(true); setPesanS(null); setFgS({});
    try { await apiFetch("/api/akun/password", { method: "POST", json: s }); setS({ sandiLama: "", sandiBaru: "", konfirmasi: "" }); setPesanS({ nada: "success", t: "Kata sandi berhasil diubah." }); }
    catch (e) { if (e instanceof ApiError) { setFgS(e.details?.fields ?? (e.details?.field ? { [e.details.field]: e.message } : {})); setPesanS({ nada: "error", t: e.message }); } }
    finally { setSs(false); }
  }

  return (
    <>
      <PageHeader judul="Pengaturan Akun" deskripsi="Kelola profil dan keamanan akun Anda." />
      {error && <Alert nada="error">{error.message}</Alert>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <h2 className="font-title text-title-md">Profil</h2>
          <fieldset disabled={!data} aria-busy={loading} className="min-w-0 flex flex-col gap-4 disabled:opacity-60">
              <Field label="Nama Pengguna" htmlFor="pu" bantuan="Nama pengguna tidak dapat diubah."><Input id="pu" value={data?.username ?? ""} readOnly className="bg-light-surface-container" /></Field>
              <Field label="Nama Lengkap" wajib htmlFor="pn" galat={fgP.nama}><Input id="pn" value={p.nama} onChange={(e) => setP({ ...p, nama: e.target.value })} /></Field>
              <Field label="Email" htmlFor="pe" galat={fgP.email}><Input id="pe" type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></Field>
              <Field label="Telepon" htmlFor="pt"><Input id="pt" value={p.telepon} onChange={(e) => setP({ ...p, telepon: e.target.value })} /></Field>
              <Field label="Unit Kerja" htmlFor="pk"><Input id="pk" value={p.unitKerja} onChange={(e) => setP({ ...p, unitKerja: e.target.value })} /></Field>
              {pesanP && <Alert nada={pesanP.nada}>{pesanP.t}</Alert>}
              <div><Button icon="save" loading={sp} onClick={simpanProfil}>Simpan Profil</Button></div>
          </fieldset>
        </section>
        <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <h2 className="font-title text-title-md">Ubah Kata Sandi</h2>
          <Field label="Kata Sandi Saat Ini" wajib htmlFor="s1" galat={fgS.sandiLama}><Input id="s1" type="password" autoComplete="current-password" value={s.sandiLama} onChange={(e) => setS({ ...s, sandiLama: e.target.value })} /></Field>
          <Field label="Kata Sandi Baru" wajib htmlFor="s2" galat={fgS.sandiBaru} bantuan="Minimal 8 karakter."><Input id="s2" type="password" autoComplete="new-password" value={s.sandiBaru} onChange={(e) => setS({ ...s, sandiBaru: e.target.value })} /></Field>
          <Field label="Konfirmasi Kata Sandi Baru" wajib htmlFor="s3" galat={fgS.konfirmasi}><Input id="s3" type="password" autoComplete="new-password" value={s.konfirmasi} onChange={(e) => setS({ ...s, konfirmasi: e.target.value })} /></Field>
          {pesanS && <Alert nada={pesanS.nada}>{pesanS.t}</Alert>}
          <div><Button icon="lock_reset" loading={ss} disabled={!s.sandiLama || !s.sandiBaru} onClick={gantiSandi}>Ubah Kata Sandi</Button></div>
        </section>
      </div>
      <PanelTimbangan />
      {process.env.SITIMBANG_DESKTOP !== "true" && <PerangkatDesktop />}
    </>
  );
}
