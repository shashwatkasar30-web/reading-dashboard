"use client";

import { useEffect, useState } from "react";
import { changePhase, saveSettings } from "@/app/actions";
import { DEFAULT_RHYTHM, KIND_LABEL, KINDS, VOICE_LANGS, type Kind, type Rhythm, type Settings } from "@/lib/types";
import { PHASE_RANGE } from "@/lib/progress";
import { ActionButton } from "./ui";

const DAYS: [number, string][] = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]];

export function SettingsForm({ settings, phase }: { settings: Settings; phase: number }) {
  const [rhythm, setRhythm] = useState<Rhythm>(settings.rhythm);
  const [timeZone, setTimeZone] = useState(settings.timeZone);
  const [voiceLang, setVoiceLang] = useState(settings.voiceLang);
  const [theme, setTheme] = useState("system");

  useEffect(() => setTheme(localStorage.getItem("theme") ?? "system"), []);

  function applyTheme(value: string) {
    setTheme(value);
    localStorage.setItem("theme", value);
    const dark = value === "dark" || (value === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }

  // The first kind ticked is the main one for that day.
  const toggle = (day: number, kind: Kind) =>
    setRhythm((r) => r.map((list, i) => (i !== day ? list : list.includes(kind) ? list.filter((k) => k !== kind) : [...list, kind])));

  return (
    <>
      <h2 className="section">Phase</h2>
      <section className="card">
        <p className="text-sm">Change phase whenever it suits you.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[1, 2, 3].map((p) => (
            <ActionButton key={p} className={`btn w-full ${phase === p ? "btn-primary" : ""}`} disabled={phase === p} action={() => changePhase(p)}>
              Phase {p}: {PHASE_RANGE[p].min} to {PHASE_RANGE[p].max} a day
            </ActionButton>
          ))}
        </div>
      </section>

      <h2 className="section">Weekly rhythm</h2>
      <section className="card space-y-4">
        <p className="text-sm text-muted">Tick the main kinds for each day, most important first. Bigger phases add related pieces. A day with nothing ticked has no new reading.</p>
        {DAYS.map(([day, name]) => (
          <fieldset key={day}>
            <legend className="mb-1.5 text-sm font-medium">{name}</legend>
            <div className="flex flex-wrap gap-2">
              {KINDS.map((k) => {
                const at = rhythm[day].indexOf(k);
                return (
                  <button key={k} type="button" data-kind={k} aria-pressed={at >= 0} onClick={() => toggle(day, k)}
                    className={`min-h-10 rounded-full border px-3 text-xs font-medium ${at >= 0 ? "border-kind-accent bg-kind" : "border-line text-muted"}`}>
                    {at >= 0 ? `${at + 1}. ` : ""}{KIND_LABEL[k]}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap items-start gap-2">
          <ActionButton className="btn btn-primary" action={() => saveSettings({ rhythm })}>Save rhythm</ActionButton>
          <button type="button" className="btn btn-quiet" onClick={() => setRhythm(DEFAULT_RHYTHM)}>Restore the usual week</button>
        </div>
        <p className="text-xs text-muted">Changes apply from the next new set.</p>
      </section>

      <h2 className="section">Voice, time and appearance</h2>
      <section className="card space-y-4">
        <label className="block">
          <span className="label">Voice typing language</span>
          <select className="input" value={voiceLang} onChange={(e) => setVoiceLang(e.target.value)}>
            {VOICE_LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
          <span className="mt-1 block text-xs text-muted">Your browser may send audio to its maker&apos;s servers to turn it into text. This app saves only the text.</span>
        </label>
        <label className="block">
          <span className="label">Time zone</span>
          <input className="input" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} />
        </label>
        <ActionButton className="btn btn-primary" action={() => saveSettings({ voiceLang, timeZone: timeZone.trim() })}>Save</ActionButton>
        <label className="block">
          <span className="label">Appearance (this device)</span>
          <select className="input" value={theme} onChange={(e) => applyTheme(e.target.value)}>
            <option value="system">Match the device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </section>
    </>
  );
}
