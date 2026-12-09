import {
  BERAT_NETTO_MAX_KG,
  NETTO_PERINGATAN_MIN_KG,
  NETTO_PERINGATAN_PENGALI_KOSONG,
  NETTO_PERINGATAN_TANPA_ACUAN_KG,
} from "@/lib/constants";

export type HasilValidasiNetto =
  | { ok: false; error: string }
  | { ok: true; peringatan: string | null };

/**
 * Validasi netto: bilangan bulat > 0 dan ≤ batas wajar (blokir).
 * Bila jauh di luar kewajaran terhadap jenis kendaraan → peringatan yang bisa dikonfirmasi (tidak memblokir).
 */
export function validasiNetto(netto: number, beratKosongRefKg: number | null): HasilValidasiNetto {
  if (!Number.isInteger(netto)) return { ok: false, error: "Berat netto harus bilangan bulat" };
  if (netto <= 0) return { ok: false, error: "Berat netto harus lebih dari 0 kg" };
  if (netto > BERAT_NETTO_MAX_KG)
    return { ok: false, error: `Berat netto melebihi batas wajar (${BERAT_NETTO_MAX_KG.toLocaleString("id-ID")} kg)` };

  if (netto < NETTO_PERINGATAN_MIN_KG) {
    return { ok: true, peringatan: `Berat netto sangat kecil (${netto} kg). Pastikan angka sudah benar.` };
  }
  const batas =
    beratKosongRefKg && beratKosongRefKg > 0
      ? beratKosongRefKg * NETTO_PERINGATAN_PENGALI_KOSONG
      : NETTO_PERINGATAN_TANPA_ACUAN_KG;
  if (netto > batas) {
    return {
      ok: true,
      peringatan: beratKosongRefKg
        ? `Berat netto ${netto.toLocaleString("id-ID")} kg jauh melebihi kewajaran untuk kendaraan dengan berat kosong acuan ${beratKosongRefKg.toLocaleString("id-ID")} kg.`
        : `Berat netto ${netto.toLocaleString("id-ID")} kg melebihi ${NETTO_PERINGATAN_TANPA_ACUAN_KG.toLocaleString("id-ID")} kg untuk kendaraan tanpa berat kosong acuan.`,
    };
  }
  return { ok: true, peringatan: null };
}
