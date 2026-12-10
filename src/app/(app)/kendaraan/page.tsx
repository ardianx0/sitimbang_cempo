import { Suspense } from "react";
import KendaraanClient from "./client";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 rounded-lg bg-light-surface-container animate-pulse" />}>
      <KendaraanClient />
    </Suspense>
  );
}
