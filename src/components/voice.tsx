"use client";

/** Voice typing with the browser's built-in speech recognition. Audio is never stored by this app. */
import { createContext, useContext, useEffect, useRef, useState, type RefObject } from "react";

export const VoiceLang = createContext("en-IN");

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser's site settings.",
  "service-not-allowed": "This browser does not allow voice typing here. Use your keyboard's mic instead.",
  "audio-capture": "No microphone was found.",
  network: "Voice typing needs an internet connection.",
  "language-not-supported": "This browser cannot transcribe the chosen language.",
};

function recognitionClass(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, new () => Recognition>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Puts spoken text where the cursor is, with sensible spacing and capitals. */
export function insertAt(value: string, at: number, spoken: string) {
  let text = spoken.trim();
  const before = value.slice(0, at);
  const after = value.slice(at);
  if (!before.trim() || /[.!?\n]\s*$/.test(before)) text = text.charAt(0).toUpperCase() + text.slice(1);
  if (before && !/\s$/.test(before)) text = " " + text;
  if (after && !/^[\s.,;:!?]/.test(after)) text += " ";
  return { value: before + text + after, caret: before.length + text.length };
}

export function MicButton({ target, onText, label }: {
  target: RefObject<HTMLTextAreaElement | HTMLInputElement | null>; onText: (value: string) => void; label: string;
}) {
  const lang = useContext(VoiceLang);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [hearing, setHearing] = useState("");
  const [error, setError] = useState("");
  const wanted = useRef(false);
  const recognition = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    setSupported(!!recognitionClass());
    return () => {
      wanted.current = false;
      recognition.current?.abort();
    };
  }, []);

  function stop() {
    wanted.current = false;
    recognition.current?.stop();
  }

  function start() {
    const Class = recognitionClass();
    if (!Class) return;
    // Only one mic listens at a time.
    window.dispatchEvent(new Event("voice:stop"));
    const r = new Class();
    r.lang = lang;
    // Android Chrome repeats words in continuous mode, so it listens in short turns there.
    r.continuous = !/Android/i.test(navigator.userAgent);
    r.interimResults = true;
    r.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const said = result[0].transcript;
        if (!result.isFinal) interim += said;
        else if (said.trim() && target.current) {
          const el = target.current;
          const next = insertAt(el.value, el.selectionStart ?? el.value.length, said);
          const max = el.maxLength > 0 ? el.maxLength : Infinity;
          if (next.value.length > max) {
            setError("This field is full.");
            stop();
            continue;
          }
          el.value = next.value;
          el.setSelectionRange(next.caret, next.caret);
          onTextRef.current(next.value);
        }
      }
      setHearing(interim);
    };
    r.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      wanted.current = false;
      setError(ERRORS[event.error] ?? "Voice typing stopped. Try again.");
    };
    r.onend = () => {
      setHearing("");
      // Browsers stop after a pause; carry on until the reader presses stop.
      if (wanted.current) {
        try {
          r.start();
          return;
        } catch {}
      }
      setListening(false);
    };
    recognition.current = r;
    wanted.current = true;
    setError("");
    try {
      r.start();
      setListening(true);
    } catch {
      setError("The microphone is busy. Try again in a moment.");
    }
  }

  useEffect(() => {
    const other = () => stop();
    window.addEventListener("voice:stop", other);
    return () => window.removeEventListener("voice:stop", other);
  }, []);

  if (supported === null) return null;
  if (!supported) return <span className="text-xs text-muted">Voice typing is not available in this browser. Your keyboard&apos;s mic still works.</span>;

  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2">
      <button type="button" aria-pressed={listening} aria-label={listening ? `Stop voice typing in ${label}` : `Speak into ${label}`}
        onClick={listening ? stop : start} className={`btn !min-h-10 !px-3 ${listening ? "!border-fiction-accent !bg-[var(--fiction)]" : ""}`}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
        {listening ? "Stop" : "Speak"}
      </button>
      <span role="status" className="min-w-0 text-xs italic text-muted">{error || hearing || (listening ? "Listening…" : "")}</span>
    </span>
  );
}
