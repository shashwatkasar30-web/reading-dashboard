"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, { ok: true });
  return (
    <form action={action} className="card mx-auto mt-16 max-w-sm space-y-4">
      <h1 className="title">Enter your passcode</h1>
      <label className="block">
        <span className="label">Passcode</span>
        <input name="passcode" type="password" className="input" autoComplete="current-password" required />
      </label>
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Checking…" : "Open my dashboard"}</button>
      {state.message && <p role="alert" className="text-sm">{state.message}</p>}
    </form>
  );
}
