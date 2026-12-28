import { HeaderPublik } from "@/components/HeaderPublik";
import type { ReactNode } from "react";

// Perubahan admin juga memanggil revalidatePath("/publikasi", "layout").
export const revalidate = 300;

export default function PublikasiLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HeaderPublik />
      <main className="min-h-screen text-light-on-surface wrap-anywhere">
        {children}
      </main>
    </>
  );
}
