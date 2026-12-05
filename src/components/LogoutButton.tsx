"use client";

import { useState } from "react";

export default function LogoutButton({ label, waitingLabel }: { label: string; waitingLabel: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", cache: "no-store", credentials: "same-origin" });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        setError(result.error ?? "Could not sign out. Please try again.");
        setBusy(false);
        return;
      }
      window.location.replace("/login");
    } catch {
      setError("Could not reach the sign-out service. Check your connection and try again.");
      setBusy(false);
    }
  }

  return <span className="workspace-signout-wrap"><button type="button" className="workspace-signout" onClick={logout} disabled={busy}>{busy ? waitingLabel : label}</button>{error && <small className="workspace-signout-error" role="alert">{error}</small>}</span>;
}
