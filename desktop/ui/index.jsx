import "@fontsource-variable/inter";
import "@fontsource/source-code-pro/500.css";
import "@fontsource/source-code-pro/600.css";
import "@fontsource/material-symbols-outlined/400.css";
import "./style.css";
import { useState, useEffect, useMemo, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { AppShell } from "@/components/AppShell";
import { TimbanganProvider } from "@/components/TimbanganProvider";
import { apiFetch } from "@/lib/api";
import Dashboard from "@/app/(app)/dashboard/page";
import Loket from "@/app/(app)/loket/page";
import Kendaraan from "@/app/(app)/kendaraan/page";
import Kelompok from "@/app/(app)/kelompok-armada/page";
import Tujuan from "@/app/(app)/tujuan-sampah/page";
import Akun from "@/app/(app)/pengaturan-akun/page";
import Data from "@/app/(app)/data-penimbangan/page";
import Detail from "@/app/(app)/data-penimbangan/[id]/page";
import Riwayat from "@/app/(app)/riwayat/page";
import { navigate } from "./navigation.mjs";

const command = window.loket.command;
const pages = {
  "/dashboard": Dashboard,
  "/loket": Loket,
  "/kendaraan": Kendaraan,
  "/kelompok-armada": Kelompok,
  "/tujuan-sampah": Tujuan,
  "/pengaturan-akun": Akun,
  "/data-penimbangan": Data,
  "/riwayat": Riwayat,
};
const time = (n) =>
  n
    ? new Date(n).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB"
    : "Belum ada";
function Login() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        json: Object.fromEntries(new FormData(e.currentTarget)),
      });
      navigate("/dashboard", true);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="signin">
      <form onSubmit={submit}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img width="46" src="/logo-dlh.png" alt="DLH" />
          <img width="38" src="/lambang-surakarta.png" alt="Surakarta" />
          <b>SiTimbang</b>
        </div>
        <h1>Masuk ke loket</h1>
        <p>TPA Putri Cempo · Kota Surakarta</p>
        <label>
          Nama pengguna
          <input name="username" autoFocus required autoComplete="username" />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
          />
        </label>
        {error && (
          <p role="alert" style={{ color: "#9f241c" }}>
            {error}
          </p>
        )}
        <button className="action" style={{ width: "100%" }} disabled={busy}>
          {busy ? "Menyiapkan database lokal…" : "Masuk"}
        </button>
        <p>
          Aktivasi pertama memerlukan internet. Setelah aktivasi, akses offline
          berlaku hingga tujuh hari sejak login online terakhir.
        </p>
      </form>
    </main>
  );
}
function Sync({ s, refresh }) {
  const [msg, set] = useState("");
  async function action(name, value) {
    set("Memproses…");
    try {
      await command(name, value);
      set("");
      await refresh();
    } catch (e) {
      set(e.message);
    }
  }
  const c = s.conflict;
  return (
    <div className="sync">
      <h1>Pusat Sinkronisasi</h1>
      <p>
        Loket L{s.device.replaceAll("-", "").slice(0, 12).toUpperCase()} ·
        SiTimbang {s.version}
      </p>
      <section>
        <h2>
          {s.online ? "Server terhubung" : "Mode offline"} · {s.pending} operasi
          menunggu
        </h2>
        <p>
          {s.tickets} transaksi dari pusat · Sinkronisasi terakhir{" "}
          {time(s.last)}
          <br />
          Akses offline hingga {time(s.until)}
        </p>
        <button
          className="action"
          disabled={s.syncing}
          onClick={() => action("sync")}
        >
          {s.syncing ? "Menyinkronkan…" : "Sinkronkan sekarang"}
        </button>
        {s.message && <p role="alert">{s.message}</p>}
        {s.first && (
          <details open={!!c}>
            <summary>Operasi pertama dalam antrean</summary>
            <pre>{JSON.stringify(s.first, null, 2)}</pre>
          </details>
        )}
        {c && (
          <>
            <h2>Konflik perlu diperiksa</h2>
            <p>{c.pesan}</p>
            <pre>{c.pusat}</pre>
            {s.first?.path.startsWith("/api/transaksi") ? (
              <p>
                Periksa data kendaraan dan tujuan di pusat. Tiket tetap
                tersimpan. Cocokkan data lalu coba kembali.
              </p>
            ) : (
              <>
                {c.pusat !== undefined && (
                  <button
                    className="action"
                    onClick={() =>
                      confirm("Terapkan perubahan lokal ke data pusat?") &&
                      action("resolve", { id: c.id, keep: true })
                    }
                  >
                    Gunakan perubahan lokal
                  </button>
                )}
                {s.pending === 1 && (
                  <button
                    className="action warn"
                    onClick={() =>
                      confirm(
                        "Arsipkan perubahan lokal dan ambil data pusat?",
                      ) && action("resolve", { id: c.id, keep: false })
                    }
                  >
                    Pakai data pusat
                  </button>
                )}
              </>
            )}
          </>
        )}
      </section>
      <section>
        <h2>Cadangan database</h2>
        <p>
          {s.folder ||
            "Pilih folder di media terpisah untuk memulai backup otomatis setiap 30 menit. Pastikan media terlindungi dan tersedia ruang."}
          <br />
          Backup terakhir {time(s.backup)}
        </p>
        <button className="action" onClick={() => action("backup", true)}>
          Pilih folder
        </button>
        {s.folder && (
          <button className="action" onClick={() => action("backup")}>
            Backup sekarang
          </button>
        )}
        {s.backupError && <p role="alert">{s.backupError}</p>}
      </section>
      <section>
        <h2>Perangkat</h2>
        <p>
          F2 membuka loket. F8 membuka sinkronisasi. F11 mengubah layar penuh.
          Tombol tutup menyembunyikan aplikasi ke tray.
        </p>
        <label>
          <input
            type="checkbox"
            checked={s.start}
            onChange={(e) => action("startup", e.target.checked)}
          />{" "}
          Buka saat masuk Windows
        </label>
      </section>
      <p role="status">{msg}</p>
    </div>
  );
}
function Inside({ path }) {
  const [s, set] = useState(null);
  const params = useMemo(
    () => Promise.resolve({ id: path.split("/")[2] }),
    [path],
  );
  const refresh = async () => {
    try {
      set(await command("status"));
    } catch {
      navigate("/login", true);
    }
  };
  useEffect(() => {
    queueMicrotask(refresh);
    const id = setInterval(refresh, 2000);
    function shortcut(e) {
      if (e.key === "F2" || e.key === "F8") {
        e.preventDefault();
        navigate(e.key === "F2" ? "/loket" : "/sinkronisasi");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => {
      clearInterval(id);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  useEffect(() => {
    if (s?.cursor) window.dispatchEvent(new Event("loket-synced"));
  }, [s?.cursor]);
  const Page = pages[path];
  if (!s) return null;
  const status = (
    <button
      className={"pill " + (!s.online || s.pending || s.message ? "warn" : "")}
      onClick={() => navigate("/sinkronisasi")}
    >
      {s.online ? "Online" : "Offline"} ·{" "}
      {s.conflict
        ? "Konflik"
        : s.syncing
          ? "Sinkronisasi…"
          : s.pending
            ? s.pending + " tertunda"
            : s.message
              ? "Periksa koneksi"
              : "Tersimpan"}
    </button>
  );
  return (
    <TimbanganProvider>
      <AppShell desktop={status}>
        {!s.online && (
          <p className="pill warn no-print">
            Mode offline. Data disimpan di komputer ini. Data pusat terakhir
            diperbarui {time(s.last)}.
          </p>
        )}
        {path === "/pengaturan-akun" && (
          <p className="pill no-print">
            Perubahan profil dan kata sandi memerlukan internet. Masuk kembali
            setelah mengganti sandi.
          </p>
        )}
        <Suspense fallback="Memuat…">
          {Page ? (
            <Page />
          ) : path.startsWith("/data-penimbangan/") ? (
            <Detail params={params} />
          ) : (
            <Sync s={s} refresh={refresh} />
          )}
        </Suspense>
      </AppShell>
    </TimbanganProvider>
  );
}
function App() {
  const [page, set] = useState(location.href);
  useEffect(() => {
    function update() {
      set(location.href);
    }
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  const path = new URL(page).pathname;
  return path === "/login" ? <Login /> : <Inside path={path} />;
}
window.addEventListener(
  "loket-draft",
  (e) =>
    void command("saveDraft", e.detail).catch(() =>
      alert("Draf gagal disimpan. Periksa penyimpanan."),
    ),
);
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='/api/']");
  if (a) {
    e.preventDefault();
    fetch(a.href)
      .then((r) => {
        if (!r.ok) alert("Ekspor gagal. Periksa data lokal.");
      })
      .catch(() => alert("Ekspor gagal."));
  }
});
createRoot(document.getElementById("app")).render(<App />);
