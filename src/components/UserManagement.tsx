"use client";

import { useMemo, useState } from "react";
import { LoaderCircle, Search, Shield, Trash2, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";

export type ManagedUser = { id: string; email: string; firstName: string; lastName: string; role: string; createdAt: string };
type Props = { users: ManagedUser[]; currentUserId: string; actorRole: string; locale: Locale; emptyText: string };
const roles = ["client", "employee", "admin", "owner"];

export default function UserManagement({ users, currentUserId, actorRole, locale, emptyText }: Props) {
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const router = useRouter();
  const copy = {
    sq: { search: "Kërko sipas emrit ose emailit", user: "Përdoruesi", role: "Roli", joined: "Regjistruar", actions: "Veprimet", you: "Ju", save: "Ruaj", delete: "Fshi llogarinë", cancel: "Anulo", confirm: "Konfirmo fshirjen", confirmHint: "Shkruani emailin e përdoruesit për të konfirmuar fshirjen.", warning: "Fshirja e llogarisë është e përhershme dhe heq aplikimet, dokumentet dhe bisedat e lidhura.", noMatch: "Nuk ka rezultate për kërkimin tuaj.", changed: "Roli u përditësua.", deleted: "Llogaria u fshi.", fail: "Veprimi nuk u krye. Provoni përsëri.", roles: { client: "Klient", employee: "Punonjës", admin: "Administrator", owner: "Pronar" } },
    en: { search: "Search by name or email", user: "User", role: "Role", joined: "Joined", actions: "Actions", you: "You", save: "Save", delete: "Delete account", cancel: "Cancel", confirm: "Confirm deletion", confirmHint: "Enter the user’s email to confirm deletion.", warning: "Account deletion is permanent and removes the linked applications, documents, and conversations.", noMatch: "No users match this search.", changed: "Role updated.", deleted: "Account deleted.", fail: "The action could not be completed. Try again.", roles: { client: "Client", employee: "Employee", admin: "Admin", owner: "Owner" } },
    de: { search: "Nach Name oder E-Mail suchen", user: "Benutzer", role: "Rolle", joined: "Registriert", actions: "Aktionen", you: "Sie", save: "Speichern", delete: "Konto löschen", cancel: "Abbrechen", confirm: "Löschen bestätigen", confirmHint: "Geben Sie zur Bestätigung die E-Mail-Adresse ein.", warning: "Das Löschen ist endgültig und entfernt zugehörige Anträge, Dokumente und Gespräche.", noMatch: "Keine Benutzer für diese Suche gefunden.", changed: "Rolle aktualisiert.", deleted: "Konto gelöscht.", fail: "Die Aktion konnte nicht abgeschlossen werden. Bitte erneut versuchen.", roles: { client: "Kunde", employee: "Mitarbeitende", admin: "Admin", owner: "Inhaber" } },
  }[locale];
  const filtered = useMemo(() => {
    const value = query.trim().toLocaleLowerCase();
    if (!value) return users;
    return users.filter(item => `${item.firstName} ${item.lastName} ${item.email} ${item.role}`.toLocaleLowerCase().includes(value));
  }, [query, users]);

  async function changeRole(user: ManagedUser, role: string) {
    if (role === user.role) return;
    setBusyId(user.id); setNotice("");
    const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: user.id, role }) });
    const result = await response.json().catch(() => ({}));
    setBusyId("");
    if (!response.ok) { setNotice(result.error || copy.fail); return; }
    setNotice(copy.changed); router.refresh();
  }

  async function deleteUser() {
    if (!deleteTarget || confirmation.trim().toLocaleLowerCase() !== deleteTarget.email.toLocaleLowerCase()) return;
    setBusyId(deleteTarget.id); setNotice("");
    const response = await fetch("/api/admin/users", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: deleteTarget.id, confirmEmail: confirmation }) });
    const result = await response.json().catch(() => ({}));
    setBusyId("");
    if (!response.ok) { setNotice(result.error || copy.fail); return; }
    setDeleteTarget(null); setConfirmation(""); setNotice(copy.deleted); router.refresh();
  }

  return <section className="panel-card users-panel">
    <div className="panel-heading"><div><span className="panel-kicker">{locale === "sq" ? "QASJA NË PLATFORMË" : locale === "de" ? "PLATTFORMZUGRIFF" : "PLATFORM ACCESS"}</span><h2>{locale === "sq" ? "Menaxhoni rolet e përdoruesve" : locale === "de" ? "Benutzerrollen verwalten" : "Manage user roles"}</h2></div><span className="panel-count">{filtered.length} / {users.length}</span></div>
    <label className="users-search"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={copy.search}/></label>
    {notice && <p className="users-notice" role="status">{notice}</p>}
    {filtered.length ? <div className="table-scroll"><table className="user-table"><thead><tr><th>{copy.user}</th><th>{copy.role}</th><th>{copy.joined}</th><th>{copy.actions}</th></tr></thead><tbody>{filtered.map(item => {
      const isSelf = item.id === currentUserId;
      const canEditOwner = actorRole === "owner";
      const canManage = !isSelf && (item.role === "owner" || item.role === "admin" ? canEditOwner : true);
      const label = `${item.firstName} ${item.lastName}`.trim() || item.email || "—";
      const availableRoles = roles.filter(role => (role !== "owner" || canEditOwner || item.role === "owner") && (role !== "admin" || canEditOwner || item.role === "admin"));
      return <tr key={item.id}><td><div className="user-identity"><span className="user-avatar"><UserRound size={17}/></span><span><strong>{label}{isSelf && <em>{copy.you}</em>}</strong><small>{item.email}</small></span></div></td><td><label className="sr-only" htmlFor={`role-${item.id}`}>{copy.role}: {item.email}</label><select id={`role-${item.id}`} className="user-role-select" value={item.role} disabled={!canManage || busyId === item.id} onChange={event => changeRole(item, event.target.value)}>{availableRoles.map(role => <option value={role} key={role}>{copy.roles[role as keyof typeof copy.roles]}</option>)}</select></td><td>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(item.createdAt))}</td><td>{canManage ? <button type="button" className="user-delete-button" onClick={() => { setDeleteTarget(item); setConfirmation(""); setNotice(""); }} disabled={busyId === item.id}><Trash2 size={15}/>{copy.delete}</button> : <span className="user-protected"><Shield size={15}/>{item.role === "owner" || item.role === "admin" ? copy.roles[item.role as "owner" | "admin"] : copy.you}</span>}</td></tr>;
    })}</tbody></table></div> : <div className="admin-empty">{users.length ? copy.noMatch : emptyText}</div>}
    {deleteTarget && <div className="user-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-user-title"><div className="user-delete-card"><span className="user-delete-icon"><Trash2 size={20}/></span><h2 id="delete-user-title">{copy.delete}</h2><p>{copy.warning}</p><label htmlFor="confirm-user-email">{copy.confirmHint}</label><input id="confirm-user-email" autoComplete="off" value={confirmation} onChange={event => setConfirmation(event.target.value)} placeholder={deleteTarget.email}/><div className="user-dialog-actions"><button type="button" className="button button-secondary" onClick={() => setDeleteTarget(null)}>{copy.cancel}</button><button type="button" className="button user-delete-confirm" onClick={deleteUser} disabled={confirmation.toLocaleLowerCase() !== deleteTarget.email.toLocaleLowerCase() || busyId === deleteTarget.id}>{busyId === deleteTarget.id ? <LoaderCircle className="spin" size={16}/> : <Trash2 size={15}/>} {copy.confirm}</button></div></div></div>}
  </section>;
}
