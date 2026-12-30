import { randomBytes, createHash } from "node:crypto";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { readFile, rename, writeFile } from "node:fs/promises";

const dir = new URL("../.credentials/", import.meta.url);
const cache = new URL("gsc-token.json", dir);
const scope = "https://www.googleapis.com/auth/webmasters.readonly";
const random = () => randomBytes(32).toString("base64url");

async function authorize(clientId) {
  const state = random(),
    verifier = random();
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  const redirect = "http://127.0.0.1:" + port + "/callback";
  const params = new URLSearchParams({
    client_id: clientId,
    scope,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    redirect_uri: redirect,
    state,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  });
  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + params;
  let timer;
  try {
    const code = await new Promise((resolve, reject) => {
      timer = setTimeout(
        () =>
          reject(Error("Waktu login habis. Jalankan npm run gsc:login lagi.")),
        300000,
      );
      server.on("request", (req, res) => {
        const u = new URL(req.url, redirect);
        if (
          req.method !== "GET" ||
          req.headers.host !== "127.0.0.1:" + port ||
          u.pathname !== "/callback" ||
          u.searchParams.get("state") !== state
        ) {
          res.writeHead(400).end();
          return;
        }
        const code = u.searchParams.get("code");
        res.writeHead(200, {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          Connection: "close",
        });
        if (!code) {
          res.end("Akses dibatalkan.");
          reject(Error("Akses Google dibatalkan."));
          return;
        }
        res.end(
          "Persetujuan diterima. Tutup tab ini dan lihat hasil verifikasi di Codex.",
        );
        resolve(code);
      });
      console.log(
        "Menunggu persetujuan baca Search Console di browser (5 menit).",
      );
      const [cmd, args] =
        process.platform === "darwin"
          ? ["open", [url]]
          : process.platform === "win32"
            ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
            : ["xdg-open", [url]];
      execFile(cmd, args, (err) => {
        if (err) reject(Error("Tidak dapat membuka browser lokal."));
      });
    });
    return {
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      redirect_uri: redirect,
    };
  } finally {
    clearTimeout(timer);
    server.close();
  }
}

export async function token(login = false) {
  const { installed: client } = JSON.parse(
    await readFile(new URL("google-search-console.json", dir), "utf8"),
  );
  const old = login
    ? null
    : await readFile(cache, "utf8")
        .then(JSON.parse)
        .catch(() => null);
  if (!login && (!old?.refresh_token || old.client_id !== client.client_id))
    throw Error("Jalankan npm run gsc:login terlebih dahulu.");
  const grant = login
    ? await authorize(client.client_id)
    : { grant_type: "refresh_token", refresh_token: old.refresh_token };
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    body: new URLSearchParams({
      ...grant,
      client_id: client.client_id,
      client_secret: client.client_secret,
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.access_token)
    throw Error(
      "Otorisasi Google gagal (" +
        res.status +
        "). Jalankan npm run gsc:login.",
    );
  if (body.refresh_token) {
    const tmp = new URL("gsc-" + random() + ".tmp", dir);
    await writeFile(
      tmp,
      JSON.stringify({
        client_id: client.client_id,
        refresh_token: body.refresh_token,
      }),
      { flag: "wx", mode: 0o600 },
    );
    await rename(tmp, cache);
  } else if (login) throw Error("Google tidak mengembalikan refresh token.");
  return body.access_token;
}
