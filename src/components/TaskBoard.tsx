"use client";
import { useState } from "react";
import { CalendarDays, Check, Circle, ListTodo, Plus } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export type CaseTask = { id: string; title: string; details: string | null; due_at: string | null; completed_at: string | null; created_at: string };

export default function TaskBoard({ applicationId, initialTasks, locale }: { applicationId: string; initialTasks: CaseTask[]; locale: Locale }) {
  const sq = locale === "sq";
  const de = locale === "de";
  const [tasks, setTasks] = useState(initialTasks);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const t = { title: sq ? "Titulli i detyrës" : de ? "Aufgabe" : "Task title", details: sq ? "Shënim i shkurtër (opsional)" : de ? "Kurze Notiz (optional)" : "Short note (optional)", due: sq ? "Afati" : de ? "Fällig am" : "Due date", add: sq ? "Shto detyrë" : de ? "Aufgabe hinzufügen" : "Add task", empty: sq ? "Detyrat e rastit do të shfaqen këtu." : de ? "Fallaufgaben erscheinen hier." : "Case tasks will appear here.", done: sq ? "Përfunduar" : de ? "Erledigt" : "Completed", saveError: sq ? "Detyra nuk u ruajt." : de ? "Aufgabe konnte nicht gespeichert werden." : "Task could not be saved." };

  async function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/applications/${applicationId}/tasks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, details, dueAt: dueAt || undefined }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? t.saveError); return; }
      setTasks(current => [data.task, ...current]);
      setTitle(""); setDetails(""); setDueAt("");
    } catch { setError(t.saveError); }
    finally { setBusy(false); }
  }

  async function toggleTask(task: CaseTask) {
    setError("");
    const completed = !task.completed_at;
    const response = await fetch(`/api/admin/tasks/${task.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ completed }) });
    if (!response.ok) { setError(t.saveError); return; }
    setTasks(current => current.map(item => item.id === task.id ? { ...item, completed_at: completed ? new Date().toISOString() : null } : item));
  }

  return <div className="task-board"><div className="case-task-list">{tasks.length ? tasks.map(task => <article className={`case-task ${task.completed_at ? "completed" : ""}`} key={task.id}><button type="button" aria-label={`${task.completed_at ? "Reopen" : "Complete"}: ${task.title}`} onClick={() => toggleTask(task)}>{task.completed_at ? <Check size={14}/> : <Circle size={14}/>}</button><span><strong>{task.title}</strong>{task.details && <small>{task.details}</small>}{task.due_at && <time><CalendarDays size={12}/>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(task.due_at))}</time>}</span></article>) : <p className="task-empty"><ListTodo size={17}/>{t.empty}</p>}</div><form className="task-add-form" onSubmit={addTask}><label className="field"><span>{t.title}</span><input value={title} onChange={event => setTitle(event.target.value)} required maxLength={120}/></label><div className="task-form-row"><label className="field"><span>{t.details}</span><input value={details} onChange={event => setDetails(event.target.value)} maxLength={500}/></label><label className="field"><span>{t.due}</span><input type="date" value={dueAt} onChange={event => setDueAt(event.target.value)}/></label></div>{error && <p className="form-error" role="alert">{error}</p>}<button className="task-add-button" disabled={busy}><Plus size={14}/>{t.add}</button></form></div>;
}
