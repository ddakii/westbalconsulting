"use client";

import { useState } from "react";
import { copy, Locale } from "@/lib/i18n";

type AuthResponse = { error?: string; redirectTo?: string };

export default function AuthForm({ mode, locale }: { mode: "login" | "register"; locale: Locale }) {
  const t = copy[locale];
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const connectionError = locale === "sq"
    ? "Lidhja u ndërpre. Kontrolloni internetin dhe provoni përsëri."
    : locale === "de"
      ? "Die Verbindung wurde unterbrochen. Bitte prüfen Sie das Internet und versuchen Sie es erneut."
      : "The connection was interrupted. Check your internet and try again.";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setError("");
    setBusy(true);
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const data = await response.json().catch((): AuthResponse => ({}));

      if (!response.ok) {
        setError(data.error ?? connectionError);
        return;
      }
      if (mode === "register") {
        setSent(true);
        return;
      }
      window.location.replace(data.redirectTo ?? "/portal");
    } catch {
      setError(connectionError);
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <div className="notice">{locale === "sq" ? "Kontrolloni emailin tuaj për të verifikuar llogarinë. Pastaj mund të hyni në portal." : locale === "en" ? "Check your email to verify your account, then sign in to the portal." : "Bitte prüfen Sie Ihre E-Mail, um Ihr Konto zu bestätigen. Danach können Sie sich anmelden."}</div>;

  return <form onSubmit={submit}>
    {mode === "register" && <>
      <div className="field"><label>{t.firstName}</label><input name="firstName" autoComplete="given-name" required maxLength={80}/></div>
      <div className="field"><label>{t.lastName}</label><input name="lastName" autoComplete="family-name" required maxLength={80}/></div>
      <div className="field"><label>{t.phone}</label><input name="phone" autoComplete="tel" required maxLength={30}/></div>
      <div className="field"><label>{t.country}</label><input name="country" defaultValue="Kosovo" required maxLength={80}/></div>
    </>}
    <div className="field"><label>{t.email}</label><input type="email" name="email" autoComplete="email" required maxLength={254}/></div>
    <div className="field"><label>{t.password}</label><input type="password" name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={10}/></div>
    {mode === "register" && <label className="consent"><input type="checkbox" name="privacyAccepted" value="true" required/> {locale === "sq" ? "Pranoj politikën e privatësisë dhe kushtet e përdorimit." : locale === "en" ? "I accept the privacy policy and terms of service." : "Ich akzeptiere die Datenschutzerklärung und Nutzungsbedingungen."}</label>}
    {error && <div className="form-error" role="alert">{error}</div>}
    <button className="button" disabled={busy}>{busy ? (locale === "sq" ? "Duke u dërguar…" : locale === "de" ? "Bitte warten…" : "Please wait…") : mode === "login" ? t.submit : t.register}</button>
  </form>;
}
