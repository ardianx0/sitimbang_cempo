import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Hanya berkas publik ini yang boleh diteruskan dari bucket.
const aset = new Map([
  ["logo-dlh.png", "logo-dlh.png"],
  ["lambang-surakarta.png", "lambang-surakarta.png"],
  ["icon.png", "putri-cempo/icon.png"],
  ["jelajah.webp", "putri-cempo/jelajah.webp"],
  ["kawasan.jpg", "putri-cempo/kawasan.jpg"],
  ["kunjungan.jpg", "putri-cempo/kunjungan.jpg"],
  ["peninjauan.jpg", "putri-cempo/peninjauan.jpg"],
  ["cempo-diagram.pdf", null],
  ["cempo-kajian.pdf", null],
]);

export async function GET(req: Request, { params }: RouteContext<"/aset/[nama]">) {
  const { nama } = await params;
  const lokal = aset.get(nama);
  if (lokal === undefined) return new Response(null, { status: 404 });

  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.replace(/\/$/, "");
  const tipe = nama.endsWith(".pdf") ? "application/pdf" : nama.endsWith(".png") ? "image/png" : nama.endsWith(".webp") ? "image/webp" : "image/jpeg";
  const headers = new Headers({
    "Content-Type": tipe,
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `inline; filename="${nama}"`,
  });
  if (endpoint) {
    const range = req.headers.get("range");
    try {
      const res = await fetch(`${endpoint}/sitimbang-publik/v1/${nama}`, {
        headers: range ? { Range: range } : {},
        redirect: "error",
        signal: AbortSignal.timeout(lokal ? 6000 : 20000),
      });
      if (res.status === 416) return new Response(null, { status: 416 });
      if (!res.ok || res.headers.get("content-type")?.split(";")[0] !== tipe) {
        throw new Error(`Respons bucket tidak sesuai (${res.status})`);
      }
      const body = lokal ? await res.arrayBuffer() : res.body;
      for (const key of ["content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
        const value = res.headers.get(key);
        if (value) headers.set(key, value);
      }
      headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
      headers.set("X-Asset-Source", "neon");
      return new Response(body, { status: res.status, headers });
    } catch (error) {
      console.error("Gagal memuat aset Neon", nama, error);
    }
  }
  // Logo dan foto tetap tersedia untuk penggunaan lokal tanpa jaringan.
  if (!lokal) return new Response("Dokumen sementara tidak tersedia.", { status: 503 });
  headers.set("Cache-Control", "no-store");
  headers.set("X-Asset-Source", "local");
  return new Response(new Uint8Array(await readFile(join(process.cwd(), "public", lokal))), { headers });
}
