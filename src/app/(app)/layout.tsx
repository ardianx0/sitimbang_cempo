import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { TimbanganProvider } from "@/components/TimbanganProvider";

export default function AppLayout({ children }: { children: ReactNode }) {
  // Provider di layout: koneksi RS232 tetap terbuka saat berpindah halaman.
  return (
    <TimbanganProvider>
      <AppShell>{children}</AppShell>
    </TimbanganProvider>
  );
}
