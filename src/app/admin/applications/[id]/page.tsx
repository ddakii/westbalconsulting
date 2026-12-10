import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowLeft, CalendarDays, FileCheck2, UserRound, ClipboardList, Clock3, MessageSquareText, ListTodo, StickyNote } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { localeFrom } from "@/lib/i18n";
import DashboardFrame from "@/components/DashboardFrame";
import AdminControls from "@/components/AdminControls";
import DocumentPreviewLink from "@/components/DocumentPreviewLink";
import TaskBoard from "@/components/TaskBoard";
import CaseNotes from "@/components/CaseNotes";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, Record<string, string>> = {
  sq: { received: "U pranua", in_review: "Në shqyrtim", documents_required: "Dokumente të kërkuara", consultation: "Konsultim", prepared: "Përgatitur", completed: "Përfunduar", closed: "Mbyllur" },
  en: { received: "Received", in_review: "In review", documents_required: "Documents needed", consultation: "Consultation", prepared: "Prepared", completed: "Completed", closed: "Closed" },
  de: { received: "Eingegangen", in_review: "In Prüfung", documents_required: "Unterlagen benötigt", consultation: "Beratung", prepared: "Vorbereitet", completed: "Abgeschlossen", closed: "Geschlossen" },
};

export default async function AdminApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient({ readOnly: true });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role,first_name,last_name").eq("id", user.id).single();
  if (!profile) redirect("/admin/access-denied");
  if (profile.role === "client") redirect("/portal");
  if (!["admin", "owner", "employee"].includes(profile.role)) redirect("/admin/access-denied");

  const { data: application } = await supabase.from("applications")
    .select("id,reference,visa_category,purpose,status,created_at,updated_at,client_id,assigned_to")
    .eq("id", id).maybeSingle();
  if (!application) notFound();

  const [clientResult, assignmentResult, documentsResult, historyResult, notificationsResult, tasksResult, conversationsResult] = await Promise.all([
    supabase.from("profiles").select("first_name,last_name,phone,country").eq("id", application.client_id).maybeSingle(),
    application.assigned_to ? supabase.from("profiles").select("first_name,last_name").eq("id", application.assigned_to).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("uploaded_documents").select("id,original_name,mime_type,size_bytes,review_status,review_note,created_at").eq("application_id", id).order("created_at", { ascending: false }),
    supabase.from("application_status_history").select("id,old_status,new_status,note,created_at").eq("application_id", id).order("created_at", { ascending: false }),
    supabase.from("notifications").select("id,title,body,created_at,read_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("tasks").select("id,title,details,due_at,completed_at,created_at").eq("application_id", id).order("created_at", { ascending: false }),
    supabase.from("conversations").select("id").eq("application_id", id),
  ]);
  const locale = localeFrom((await cookies()).get("wb-locale")?.value);
  const sq = locale === "sq";
  const de = locale === "de";
  const clientName = `${clientResult.data?.first_name ?? ""} ${clientResult.data?.last_name ?? ""}`.trim() || "—";
  const employeeName = `${assignmentResult.data?.first_name ?? ""} ${assignmentResult.data?.last_name ?? ""}`.trim();
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  const documents = documentsResult.data ?? [];
  const history = historyResult.data ?? [];
  const internalNotes = history.filter(item => Boolean(item.note)).map(item => ({ id: item.id, note: item.note as string, created_at: item.created_at }));
  const statusHistory = history.filter(item => !item.note);
  const conversationIds = (conversationsResult.data ?? []).map(item => item.id);
  const { data: messages } = conversationIds.length ? await supabase.from("messages").select("id,sender_id,body,created_at").in("conversation_id", conversationIds).order("created_at", { ascending: true }) : { data: [] };

  return <DashboardFrame name={`${profile.first_name} ${profile.last_name}`.trim() || user.email || "Westbal staff"} role={profile.role} active="cases" locale={locale} notifications={notificationsResult.data ?? []}>
    <section className="case-detail-heading"><div><Link className="case-back-link" href="/admin#applications"><ArrowLeft size={15}/>{sq ? "Kthehu te aplikimet" : de ? "Zurück zu den Anträgen" : "Back to applications"}</Link><div className="dash-eyebrow"><span/> {sq ? "HAPËSIRA E RASTIT" : de ? "FALLÜBERSICHT" : "APPLICATION WORKSPACE"}</div><h1>{application.reference}</h1><p>{application.visa_category}</p></div><span className={`status-pill status-${application.status}`}>{statusLabels[locale][application.status] ?? application.status}</span></section>
    <div className="case-workspace-grid">
      <div className="case-workspace-main">
        <section className="panel-card case-summary-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "PËRMBLEDHJE" : de ? "ÜBERSICHT" : "CASE SUMMARY"}</span><h2>{sq ? "Qëllimi i aplikimit" : de ? "Anliegen" : "Application purpose"}</h2></div><span className="panel-icon"><ClipboardList size={18}/></span></div><p className="case-purpose">{application.purpose}</p><div className="case-summary-meta"><span><CalendarDays size={15}/>{sq ? "Krijuar" : de ? "Erstellt" : "Created"} · {date(application.created_at)}</span><span><Clock3 size={15}/>{sq ? "Përditësuar" : de ? "Aktualisiert" : "Updated"} · {date(application.updated_at)}</span></div></section>
        <section className="panel-card case-documents-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "QENDRA E DOKUMENTEVE" : de ? "DOKUMENTENBEREICH" : "DOCUMENT CENTER"}</span><h2>{sq ? "Dokumentet e klientit" : de ? "Kundenunterlagen" : "Client documents"}</h2></div><span className="panel-count">{documents.length}</span></div>{documents.length ? <div className="case-doc-list">{documents.map(doc => <article className="case-doc-row" key={doc.id}><span className="doc-symbol"><FileCheck2 size={16}/></span><span className="case-doc-info"><strong>{doc.original_name}</strong><small>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(doc.created_at))} · {Math.max(1, Math.round(doc.size_bytes / 1024))} KB</small>{doc.review_note && <small className="case-doc-note">{doc.review_note}</small>}</span><span className={`status-pill status-${doc.review_status}`}>{doc.review_status.replaceAll("_", " ")}</span><DocumentPreviewLink id={doc.id} label={sq ? "Shiko" : de ? "Ansehen" : "Preview"}/></article>)}</div> : <div className="admin-empty">{sq ? "Nuk janë ngarkuar dokumente." : de ? "Noch keine Unterlagen hochgeladen." : "No documents uploaded yet."}</div>}</section>
        <section className="panel-card case-history-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "PËRDITËSIMET" : de ? "AKTUALISIERUNGEN" : "UPDATES"}</span><h2>{sq ? "Historiku i statusit" : de ? "Statusverlauf" : "Status history"}</h2></div></div>{statusHistory.length ? <div className="case-history-list">{statusHistory.map(item => <article className="case-history-item" key={item.id}><span className="case-history-point"/><div><strong>{statusLabels[locale][item.new_status] ?? item.new_status}</strong><small>{date(item.created_at)}</small></div></article>)}</div> : <div className="admin-empty">{sq ? "Nuk ka përditësime të tjera ende." : de ? "Noch keine weiteren Aktualisierungen." : "No additional updates yet."}</div>}</section>
        <section className="panel-card"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "PLANIFIKIMI I EKIPIT" : de ? "TEAMPLANUNG" : "TEAM PLANNING"}</span><h2>{sq ? "Detyrat e rastit" : de ? "Fallaufgaben" : "Case tasks"}</h2></div><span className="panel-icon"><ListTodo size={18}/></span></div><TaskBoard applicationId={id} initialTasks={tasksResult.data ?? []} locale={locale}/></section>
        <section className="panel-card"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "SHËNIME TË BRENDSHME" : de ? "INTERNE NOTIZEN" : "INTERNAL NOTES"}</span><h2>{sq ? "Shënime për ekipin" : de ? "Teamnotizen" : "Team notes"}</h2></div><span className="panel-icon"><StickyNote size={18}/></span></div><CaseNotes applicationId={id} initialNotes={internalNotes} locale={locale}/></section>
        <section className="panel-card"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "KOMUNIKIMI" : de ? "KOMMUNIKATION" : "COMMUNICATION"}</span><h2>{sq ? "Historiku i mesazheve" : de ? "Nachrichtenverlauf" : "Message history"}</h2></div><span className="panel-icon"><MessageSquareText size={18}/></span></div>{messages?.length ? <div className="message-history">{messages.map(message => <article className={`message-history-item ${message.sender_id === application.client_id ? "from-client" : "from-team"}`} key={message.id}><strong>{message.sender_id === application.client_id ? (sq ? "Klienti" : de ? "Kunde" : "Client") : "Westbal"}</strong><time>{date(message.created_at)}</time><p>{message.body}</p></article>)}</div> : <div className="admin-empty">{sq ? "Nuk ka bisedë të lidhur me këtë dosje." : de ? "Noch kein Gespräch mit diesem Fall verknüpft." : "No conversation is linked to this case yet."}</div>}</section>
      </div>
      <aside className="case-workspace-side">
        <section className="panel-card case-status-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "STATUSI I RASTIT" : de ? "FALLSTATUS" : "CASE STATUS"}</span><h2>{sq ? "Përditësoni statusin" : de ? "Status aktualisieren" : "Update status"}</h2></div></div><AdminControls applicationId={application.id} status={application.status} locale={locale}/><p className="dashboard-note">{sq ? "Përditësimet e statusit regjistrohen dhe njoftojnë klientin." : de ? "Statusaktualisierungen werden protokolliert und informieren den Kunden." : "Status changes are recorded and notify the client."}</p></section>
        <section className="panel-card client-profile-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "KLIENTI" : de ? "KUNDE" : "CLIENT"}</span><h2>{clientName}</h2></div><span className="panel-icon"><UserRound size={18}/></span></div><dl className="client-profile-list"><div><dt>{sq ? "Telefoni" : de ? "Telefon" : "Phone"}</dt><dd>{clientResult.data?.phone || "—"}</dd></div><div><dt>{sq ? "Shteti" : de ? "Land" : "Country"}</dt><dd>{clientResult.data?.country || "—"}</dd></div><div><dt>{sq ? "Përgjegjësi" : de ? "Zuständig" : "Assigned employee"}</dt><dd>{employeeName || (sq ? "Pa caktuar" : de ? "Nicht zugewiesen" : "Not assigned")}</dd></div></dl><Link className="text-link case-email-action" href="/admin/email">{sq ? "Hap email" : de ? "E-Mail öffnen" : "Open email composer"}</Link></section>
      </aside>
    </div>
  </DashboardFrame>;
}
