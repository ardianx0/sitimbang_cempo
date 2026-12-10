import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "./Icon";

type Varian = "primary" | "secondary" | "danger" | "ghost";
const dasar = "inline-flex items-center justify-center gap-1.5 rounded transition-colors duration-state-change ease-state-change disabled:opacity-60 disabled:cursor-not-allowed";
const varian: Record<Varian, string> = {
  primary: "px-4 py-2 bg-light-primary text-light-on-primary hover:bg-light-secondary",
  secondary: "px-3.5 py-2 bg-light-surface text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low",
  danger: "px-3.5 py-2 bg-error text-on-error hover:bg-on-error-container",
  ghost: "px-2 py-1 text-light-primary hover:underline",
};
export const buttonClass = (v: Varian = "primary", extra = "") => `${dasar} ${varian[v]} ${extra}`;

export function Button({
  variant = "primary",
  icon,
  loading,
  children,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Varian; icon?: string; loading?: boolean; children?: ReactNode }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} className={buttonClass(variant, className)}>
      {loading ? <Icon name="progress_activity" className="text-[18px] animate-spin" /> : icon ? <Icon name={icon} /> : null}
      <span className="font-label text-label-lg">{children}</span>
    </button>
  );
}
