import { HeaderPublik } from "@/components/HeaderPublik";

export default function Loading() {
  return (
    <>
      <HeaderPublik />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <p role="status" className="text-deep-forest mb-6">Memuat analitik penimbangan…</p>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 motion-safe:animate-pulse">
          {[1, 2, 3, 4].map((n) => <div key={n} className="h-36 bg-light-surface-container rounded-lg" />)}
        </div>
      </main>
    </>
  );
}
