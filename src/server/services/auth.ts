import { SignJWT, jwtVerify } from "jose";
import * as bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { users } from "@/server/db/schema";
import { AppError } from "@/server/errors";
import { SESSION_MAX_AGE_SECONDS, SESSION_SHORT_SECONDS } from "@/lib/constants";
import { cekRateLimit, catatGagal, resetRateLimit } from "./ratelimit";

/** Service murni TS: tidak mengimpor apa pun dari next/*. Cookie ditangani di src/lib/session.ts. */
export type SessionPayload = { userId: string; username: string; nama: string; role: string };

export function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET harus diisi minimal 32 karakter di .env");
  return new TextEncoder().encode(secret);
}

export async function buatToken(payload: SessionPayload, ingat = false): Promise<{ token: string; maxAge: number }> {
  const maxAge = ingat ? SESSION_MAX_AGE_SECONDS : SESSION_SHORT_SECONDS;
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(getSecret());
  return { token, maxAge };
}

export async function verifikasiToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

const PESAN_GAGAL = "Nama pengguna atau kata sandi tidak sesuai.";

export async function login(username: string, password: string, ip: string, ingat: boolean) {
  const key = `${ip}|${username.toLowerCase()}`;
  const rl = cekRateLimit(key);
  if (rl.diblokir) {
    throw new AppError("TERLALU_BANYAK_PERCOBAAN", "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.", 429);
  }
  const [u] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  // Selalu jalankan bcrypt agar waktu respons tidak membocorkan keberadaan akun.
  const hash = u?.passwordHash ?? "$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinva";
  const cocok = await bcrypt.compare(password, hash).catch(() => false);
  if (!u || !u.aktif || !cocok) {
    catatGagal(key);
    throw new AppError("KREDENSIAL_SALAH", PESAN_GAGAL, 401); // pesan generik
  }
  resetRateLimit(key);
  const payload: SessionPayload = { userId: u.id, username: u.username, nama: u.nama, role: u.role };
  return { ...(await buatToken(payload, ingat)), payload };
}

export async function getAkun(userId: string) {
  const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!u) throw new AppError("TIDAK_DITEMUKAN", "Akun tidak ditemukan.", 404);
  const { passwordHash: _omit, ...aman } = u;
  void _omit;
  return aman;
}

export async function ubahProfil(userId: string, data: { nama: string; email: string | null; telepon: string | null; unitKerja: string | null }) {
  await db.update(users).set(data).where(eq(users.id, userId));
  return getAkun(userId);
}

export async function gantiSandi(userId: string, sandiLama: string, sandiBaru: string) {
  const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!u) throw new AppError("TIDAK_DITEMUKAN", "Akun tidak ditemukan.", 404);
  if (!(await bcrypt.compare(sandiLama, u.passwordHash))) {
    throw new AppError("SANDI_LAMA_SALAH", "Kata sandi saat ini tidak sesuai.", 400, { field: "sandiLama" });
  }
  if (sandiLama === sandiBaru) {
    throw new AppError("SANDI_SAMA", "Kata sandi baru harus berbeda dari kata sandi lama.", 400, { field: "sandiBaru" });
  }
  await db.update(users).set({ passwordHash: await bcrypt.hash(sandiBaru, 12) }).where(eq(users.id, userId));
}
