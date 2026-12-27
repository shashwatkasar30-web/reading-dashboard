"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Result } from "@/app/actions";

export type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * Saves shortly after typing stops. A copy stays in this browser until the save succeeds,
 * so a dropped connection or a closed tab does not lose writing.
 */
export function useAutosave<T extends Record<string, unknown>>(key: string, initial: T, save: (value: T) => Promise<Result>) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const [message, setMessage] = useState("");
  const latest = useRef(initial);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveRef = useRef(save);
  saveRef.current = save;
  const store = `unsaved:${key}`;

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const sent = latest.current;
    setState("saving");
    try {
      const result = await saveRef.current(sent);
      setMessage(result.message ?? "");
      setState(result.ok ? "saved" : "error");
      if (latest.current === sent) localStorage.removeItem(store);
    } catch {
      dirty.current = true;
      setState("error");
      setMessage("Not saved yet. Your text is kept on this device and will retry.");
      timer.current = setTimeout(flush, 8000);
    }
  }, [store]);

  const update = useCallback((patch: Partial<T>) => {
    latest.current = { ...latest.current, ...patch };
    dirty.current = true;
    setValue(latest.current);
    setState("idle");
    try {
      localStorage.setItem(store, JSON.stringify(latest.current));
    } catch {}
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 900);
  }, [flush, store]);

  useEffect(() => {
    try {
      const kept = localStorage.getItem(store);
      if (kept) update(JSON.parse(kept));
    } catch {}
    const hidden = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      flush();
    };
  }, [flush, store, update]);

  return { value, update, flush, state, message };
}

export function saveLabel(state: SaveState) {
  return state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? "Needs attention" : "";
}
