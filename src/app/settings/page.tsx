import { cookies } from "next/headers";
import { getHistory, getSettings, getToday } from "@/lib/server/data";
import { hasClaude } from "@/lib/server/ai";
import { logout } from "../actions";
import { phaseOn } from "@/lib/progress";
import { COOKIE } from "@/lib/server/auth";
import { SettingsForm } from "@/components/settings-form";
import { ActionButton } from "@/components/ui";

export default async function SettingsPage() {
  const [settings, history, today, jar] = await Promise.all([getSettings(), getHistory(), getToday(), cookies()]);
  return (
    <div>
      <h1 className="title">Settings</h1>
      <SettingsForm settings={settings} phase={phaseOn(history, today)} />

      <h2 className="section">Export</h2>
      <section className="card">
        <p className="text-sm">Download all your notes, ideas, drafts and video plans.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/api/export?format=md" className="btn" download>Download Markdown</a>
          <a href="/api/export?format=json" className="btn" download>Download JSON</a>
        </div>
      </section>

      <h2 className="section">Claude</h2>
      <p className="card text-sm">
        {hasClaude()
          ? "An API key is set. Claude tags new pieces, picks each day's thread and writes case briefs. If a request fails, the built-in rules take over."
          : "No API key is set, so built-in rules do the tagging, threads and cases. See the README to add one."}
      </p>

      {jar.get(COOKIE) && (
        <div className="mt-6">
          <ActionButton className="btn" action={logout}>Sign out of this device</ActionButton>
        </div>
      )}
    </div>
  );
}
