"use client";
import { useState } from "react";
import { StickyNote } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export type CaseNote = { id: string; note: string; created_at: string };

export default function CaseNotes({ applicationId, initialNotes, locale }: { applicationId: string; initialNotes: CaseNote[]; locale: Locale }) {
  const sq = locale === "sq";
  const de = locale === "de";
  const [notes, setNotes] = useState(initialNotes);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/applications/${applicationId}/notes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note: value }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not save note."); return; }
      setNotes(current => [data.note, ...current]); setValue("");
    } catch { setError(sq ? "Shënimi nuk u ruajt." : de ? "Notiz konnte nicht gespeichert werden." : "Could not save note."); }
    finally { setBusy(false); }
  }
  return <div className="case-notes"><form onSubmit={save}><label className="field"><span>{sq ? "Shtoni shënim të brendshëm" : de ? "Interne Notiz hinzufügen" : "Add an internal note"}</span><textarea value={value} onChange={event => setValue(event.target.value)} rows={3} maxLength={2000} required placeholder={sq ? "Vetëm ekipi mund ta shohë këtë shënim…" : de ? "Diese Notiz ist nur für das Team sichtbar…" : "Only the team can see this note…"}/></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="task-add-button" disabled={busy}><StickyNote size={14}/>{sq ? "Ruaj shënimin" : de ? "Notiz speichern" : "Save note"}</button></form><div className="case-notes-list">{notes.length ? notes.map(item => <article key={item.id}><span>{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</span><p>{item.note}</p></article>) : <p className="task-empty">{sq ? "Nuk ka shënime të brendshme ende." : de ? "Noch keine internen Notizen." : "No internal notes yet."}</p>}</div></div>;
}
