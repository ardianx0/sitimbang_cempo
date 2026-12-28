"use client";

export default function GalatPublikasi({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 text-center">
      <p>Publikasi belum dapat dimuat.</p>
      <button onClick={retry} className="mt-4 text-light-secondary underline">
        Coba lagi
      </button>
    </div>
  );
}
