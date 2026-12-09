/** Error aplikasi dengan kode mesin + status HTTP. Dipakai oleh services & route handler. */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = 400,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}
export const notFound = (what = "Data") => new AppError("TIDAK_DITEMUKAN", `${what} tidak ditemukan.`, 404);
