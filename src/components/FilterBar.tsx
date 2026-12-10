"use client";
import type { ReactNode, SelectHTMLAttributes, InputHTMLAttributes } from "react";
import { Icon } from "./Icon";

export const inputClass = "w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary";

export function FilterBar({ kolom = 6, children, label }: { kolom?: 5 | 6; children: ReactNode; label: string }) {
  return (
    <section aria-label={label} className={`bg-light-surface border border-light-outline-variant rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 ${kolom === 5 ? "lg:grid-cols-5" : "lg:grid-cols-6"} gap-3 no-print`}>
      {children}
    </section>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="lg:col-span-2 relative flex items-center">
      <Icon name="search" className="text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none" />
      <input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} pl-9 pr-3`} />
    </div>
  );
}

export function SelectFilter({ semua, opsi, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { semua: string; opsi: { value: string | number; label: string }[] }) {
  return (
    <select {...rest} className={inputClass}>
      <option value="">{semua}</option>
      {opsi.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export const DateFilter = (p: InputHTMLAttributes<HTMLInputElement>) => <input type="date" {...p} className={inputClass} />;
