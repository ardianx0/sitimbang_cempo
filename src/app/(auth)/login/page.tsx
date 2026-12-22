import LoginForm from "./LoginForm";

export const metadata = { robots: { index: false } };

function pesanLogin(kode: string | string[] | undefined) {
  switch (kode) {
    case "400": return "Periksa kembali nama pengguna dan kata sandi.";
    case "401": return "Nama pengguna atau kata sandi tidak sesuai.";
    case "403": return "Permintaan ditolak. Buka kembali halaman login dari alamat aplikasi.";
    case "429": return "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.";
    case "sesi": return "Sesi tidak tersimpan. Izinkan cookie untuk situs ini, lalu coba lagi.";
    case "500": return "Server belum dapat memproses login. Coba lagi.";
    default: return null;
  }
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  return <LoginForm pesan={pesanLogin((await searchParams).galat)} />;
}
