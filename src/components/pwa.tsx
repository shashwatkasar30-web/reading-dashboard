"use client";

import { useEffect } from "react";

/** Registers the service worker in the built app only, so it never serves stale pages during development. */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
