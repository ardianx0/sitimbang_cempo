import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "@/lib/constants";

/** Rate-limit sederhana in-memory (per proses). Cukup untuk satu instance/desktop sidecar. */
type Entry = { count: number; resetAt: number };
const store = new Map<string, Entry>();

export function cekRateLimit(key: string, now = Date.now()): { diblokir: boolean; sisaDetik: number } {
  const e = store.get(key);
  if (!e || e.resetAt <= now) return { diblokir: false, sisaDetik: 0 };
  return { diblokir: e.count >= RATE_LIMIT_MAX, sisaDetik: Math.ceil((e.resetAt - now) / 1000) };
}
export function catatGagal(key: string, now = Date.now()) {
  const e = store.get(key);
  if (!e || e.resetAt <= now) store.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  else e.count += 1;
}
export function resetRateLimit(key: string) {
  store.delete(key);
}
export function bersihkanRateLimitUntukTes() {
  store.clear();
}
