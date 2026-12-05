"use client";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export type NotificationItem = { id: string; title: string; body: string; created_at: string; read_at: string | null };

export default function NotificationCenter({ initialItems, locale }: { initialItems: NotificationItem[]; locale: Locale }) {
  const [items, setItems] = useState(initialItems);
  const [open, setOpen] = useState(false);
  const unread = items.filter(item => !item.read_at).length;
  const t = locale === "sq" ? { title: "Njoftimet", unread: "të palexuara", clear: "Gjithçka u pa", empty: "Nuk keni përditësime ende." } : locale === "de" ? { title: "Benachrichtigungen", unread: "ungelesen", clear: "Alles gelesen", empty: "Noch keine Aktualisierungen." } : { title: "Notifications", unread: "unread", clear: "All caught up", empty: "You have no updates yet." };

  async function markRead(id: string) {
    const response = await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (response.ok) setItems(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }

  return <div className="notification-center">
    <button className="notification-trigger" aria-label={`${t.title}${unread ? `, ${unread} ${t.unread}` : ""}`} aria-expanded={open} onClick={() => setOpen(value => !value)}><Bell size={18}/>{unread > 0 && <span className="notification-count">{unread}</span>}</button>
    {open && <section className="notification-popover" aria-label={t.title}><div className="notification-heading"><strong>{t.title}</strong><span>{unread ? `${unread} ${t.unread}` : t.clear}</span></div>{items.length ? items.map(item => <button className={`notification-item ${item.read_at ? "read" : "unread"}`} key={item.id} onClick={() => !item.read_at && markRead(item.id)}><span className="notification-dot"/><span><strong>{item.title}</strong><small>{item.body}</small><time>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(item.created_at))}</time></span>{item.read_at && <CheckCheck size={14}/>}</button>) : <p className="notification-empty">{t.empty}</p>}</section>}
  </div>;
}
