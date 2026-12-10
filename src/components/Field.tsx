import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { inputClass } from "./FilterBar";

export function Field({ label, wajib, galat, bantuan, children, htmlFor }: { label: string; wajib?: boolean; galat?: string; bantuan?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="font-label text-label-md text-light-on-surface">
        {label} {wajib && <span className="text-error" aria-hidden="true">*</span>}
      </label>
      {children}
      {galat ? <span role="alert" className="font-body text-body-sm text-error">{galat}</span> : bantuan ? <span className="font-body text-body-sm text-light-on-surface-variant">{bantuan}</span> : null}
    </div>
  );
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${inputClass} ${p.className ?? ""}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${inputClass} ${p.className ?? ""}`} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${inputClass} ${p.className ?? ""}`} />;
