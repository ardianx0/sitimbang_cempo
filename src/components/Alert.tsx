import type { ReactNode } from "react";
import { Icon } from "./Icon";

const gaya = {
  error: ["bg-error-container text-on-error-container border-error/30", "error"],
  warning: ["bg-warning-container text-on-warning-container border-warning/30", "warning"],
  success: ["bg-success-container text-on-success-container border-success/30", "check_circle"],
  info: ["bg-info-container text-on-info-container border-info/30", "info"],
} as const;

export function Alert({ nada = "error", children, aksi }: { nada?: keyof typeof gaya; children: ReactNode; aksi?: ReactNode }) {
  const [kelas, ikon] = gaya[nada];
  return (
    <div role={nada === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded border ${kelas}`}>
      <Icon name={ikon} className="text-[18px] mt-0.5" />
      <div className="flex-1 font-body text-body-sm">{children}</div>
      {aksi}
    </div>
  );
}
