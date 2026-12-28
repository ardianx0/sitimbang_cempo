export type Tujuan = string;
export type DataTujuan = {
  kode: Tujuan;
  nama: string;
  keterangan: string | null;
  aktif: boolean;
  urutan: number;
};

export function namaTujuan(nama: string | null) {
  return nama ?? "Belum tercatat";
}
