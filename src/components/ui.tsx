"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/app/actions";

/** A button that runs a server action, shows progress and reports problems. */
export function ActionButton({ action, children, busy = "Working…", confirmText, className = "btn", disabled }: {
  action: () => Promise<Result | void>; children: React.ReactNode; busy?: string; confirmText?: string; className?: string; disabled?: boolean;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <span className="inline-flex min-w-0 flex-col items-start gap-1">
      <button
        type="button"
        className={className}
        disabled={pending || disabled}
        onClick={() => {
          if (confirmText && !window.confirm(confirmText)) return;
          setMessage("");
          start(async () => {
            try {
              const result = await action();
              if (result?.message) setMessage(result.message);
            } catch (e) {
              // Redirects are thrown on purpose by Next and must pass through.
              if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
              setMessage("That did not work. Check your connection and try again.");
            }
          });
        }}
      >
        {pending ? busy : children}
      </button>
      {message && <span role="status" className="text-xs text-muted">{message}</span>}
    </span>
  );
}

export function Rating({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} of 5`} aria-pressed={value === n} onClick={() => onChange(value === n ? 0 : n)}
          className={`size-11 rounded-xl border text-lg ${n <= value ? "border-butter-strong bg-butter" : "border-line text-muted"}`}>
          ★
        </button>
      ))}
    </div>
  );
}

export function CopyButton({ text, children = "Copy", className = "btn" }: { text: () => { plain: string; html?: string }; children?: React.ReactNode; className?: string }) {
  const [state, setState] = useState("");
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const { plain, html } = text();
        try {
          if (html && typeof ClipboardItem !== "undefined") {
            // Substack takes the formatted version; plain text editors take the Markdown.
            await navigator.clipboard.write([
              new ClipboardItem({ "text/plain": new Blob([plain], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) }),
            ]);
          } else await navigator.clipboard.writeText(plain);
          setState("Copied");
        } catch {
          // Plain http on a phone blocks the clipboard API, so fall back to the old method.
          const area = document.createElement("textarea");
          area.value = plain;
          document.body.append(area);
          area.select();
          setState(document.execCommand("copy") ? "Copied" : "Copy failed");
          area.remove();
        }
        setTimeout(() => setState(""), 2500);
      }}
    >
      <span aria-live="polite">{state || children}</span>
    </button>
  );
}
