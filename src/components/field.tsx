"use client";

import { useEffect, useId, useRef } from "react";
import { MicButton } from "./voice";

/** A labelled text field with voice typing. Text areas grow with their content. */
export function Field({ label, value, onChange, onBlur, rows = 3, single, maxLength, placeholder, hint, serif, hideLabel }: {
  label: string; value: string; onChange: (v: string) => void; onBlur?: () => void; rows?: number; single?: boolean;
  maxLength?: number; placeholder?: string; hint?: string; serif?: boolean; hideLabel?: boolean;
}) {
  const id = useId();
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || single) return;
    const scroll = window.scrollY;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
    window.scrollTo({ top: scroll });
  }, [value, single]);

  const props = {
    id, ref, value, maxLength, placeholder, onBlur,
    className: `input ${serif ? "prose-serif" : ""}`,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => onChange(e.target.value),
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "label"}>{label}</label>
      {single ? <input {...props} /> : <textarea {...props} rows={rows} />}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <MicButton target={ref} onText={onChange} label={label} />
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
    </div>
  );
}
