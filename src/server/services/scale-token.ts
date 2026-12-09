import { SignJWT, jwtVerify } from "jose";
import { getSecret } from "./auth";
import { SIMULASI_TOKEN_TTL_SECONDS } from "@/lib/constants";
import { AppError } from "@/server/errors";

export type BacaanPayload = {
  armadaId: string;
  tanggal: string;
  ritaseKe: number;
  beratNettoKg: number;
  waktu: string; // ISO
  mode: "simulated" | "device";
};

/** Bacaan timbangan ditandatangani server: klien tidak bisa mengubah angka netto "dari timbangan". */
export async function tandatanganiBacaan(p: BacaanPayload): Promise<string> {
  return new SignJWT({ ...p })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SIMULASI_TOKEN_TTL_SECONDS}s`)
    .sign(getSecret());
}

export async function verifikasiBacaan(token: string): Promise<BacaanPayload> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as BacaanPayload;
  } catch {
    throw new AppError("BACAAN_KEDALUWARSA", "Bacaan timbangan tidak valid atau sudah kedaluwarsa. Baca ulang data.", 409);
  }
}
