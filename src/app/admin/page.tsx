import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, BriefcaseBusiness, Clock3, FileCheck2, Mail, UsersRound, ShieldCheck, ChartNoAxesCombined } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import AdminControls from "@/components/AdminControls";
import DashboardFrame from "@/components/DashboardFrame";
import { localeFrom } from "@/lib/i18n";

export const dynamic = "force-dynamic";
const statusList = ["received", "in_review", "documents_required", "consultation", "prepared", "completed", "closed"];
const statusText: Record<string, Record<string, string>> = {
  sq: { received: "U pranuan", in_review: "Në shqyrtim", documents_required: "Dokumente të kërkuara", consultation: "Konsultim", prepared: "Përgatitur", completed: "Përfunduar", closed: "Mbyllur" },
  en: { received: "Received", in_review: "In review", documents_required: "Documents needed", consultation: "Consultation", prepared: "Prepared", completed: "Completed", closed: "Closed" },
  de: { received: "Eingegangen", in_review: "In Prüfung", documents_required: "Unterlagen benötigt", consultation: "Beratung", prepared: "Vorbereitet", completed: "Abgeschlossen", closed: "Geschlossen" },
};

export default async function AdminPage() {
  const supabase = await createClient({ readOnly: true });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profileResult, appsResult, clientsResult, notificationsResult, passportsResult, contractsResult] = await Promise.all([
    supabase.from("profiles").select("role,first_name,last_name").eq("id", user.id).single(),
    supabase.from("applications").select("id,reference,visa_category,status,created_at,updated_at,client_id,assigned_to").order("updated_at", { ascending: false }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client"),
    supabase.from("notifications").select("id,title,body,created_at,read_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("uploaded_documents").select("id,application_id,original_name").ilike("original_name", "PASSPORT PHOTO — %").order("created_at", { ascending: false }),
    supabase.from("uploaded_documents").select("id,application_id,original_name").ilike("original_name", "SIGNED DEMO CONTRACT - %").order("created_at", { ascending: false }),
  ]);
  const profile = profileResult.data;
  if (!profile) redirect("/admin/access-denied");
  if (profile.role === "client") redirect("/portal");
  if (!["admin", "owner", "employee"].includes(profile.role)) redirect("/admin/access-denied");

  const locale = localeFrom((await cookies()).get("wb-locale")?.value);
  const sq = locale === "sq";
  const de = locale === "de";
  const cases = appsResult.data ?? [];
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const newThisMonth = cases.filter(item => new Date(item.created_at) >= monthStart).length;
  const inProgress = cases.filter(item => !["completed", "closed"].includes(item.status)).length;
  const waitingDocuments = cases.filter(item => item.status === "documents_required").length;
  const completed = cases.filter(item => item.status === "completed").length;
  const statusCounts = Object.fromEntries(statusList.map(status => [status, cases.filter(item => item.status === status).length])) as Record<string, number>;
  const maxStatusCount = Math.max(1, ...Object.values(statusCounts));

  const monthlyActivity = Array.from({ length: 6 }, (_, index) => {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    start.setMonth(start.getMonth() - (5 - index));
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    return { label: new Intl.DateTimeFormat(locale, { month: "short" }).format(start), count: cases.filter(item => { const created = new Date(item.created_at); return created >= start && created < end; }).length };
  });
  const maxMonthly = Math.max(1, ...monthlyActivity.map(item => item.count));

  const profileIds = Array.from(new Set(cases.flatMap(item => [item.client_id, item.assigned_to].filter((id): id is string => Boolean(id)))));
  const { data: people } = profileIds.length ? await supabase.from("profiles").select("id,first_name,last_name").in("id", profileIds) : { data: [] };
  const names = new Map((people ?? []).map(person => [person.id, `${person.first_name} ${person.last_name}`.trim()]));
  const passports = new Map<string, string>();
  for (const document of passportsResult.data ?? []) if (!passports.has(document.application_id)) passports.set(document.application_id, document.id);
  const contracts = new Map<string, string>();
  for (const document of contractsResult.data ?? []) if (!contracts.has(document.application_id)) contracts.set(document.application_id, document.id);
  const formatDate = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(value));

  return <DashboardFrame name={`${profile.first_name} ${profile.last_name}`.trim() || user.email || "Westbal admin"} role={profile.role} active="admin" locale={locale} notifications={notificationsResult.data ?? []}>
    <section className="dash-welcome"><div><div className="dash-eyebrow"><span/> WESTBAL CONSULTING · {sq ? "PANELI I PUNËS" : de ? "ARBEITSBEREICH" : "WORKSPACE"}</div><h1>{sq ? "Paneli i punës" : de ? "Arbeitsübersicht" : "Operations overview"}</h1><p>{sq ? "Një pamje e qartë e rasteve dhe ngarkesave të ekipit." : de ? "Ein klarer Überblick über Fälle und Arbeitslast." : "A clear view of applications, client needs and team workload."}</p></div><div className="admin-quick-actions"><Link className="button" href="/admin/email"><Mail size={16}/>{sq ? "Dërgo email" : de ? "E-Mail senden" : "Compose email"}<ArrowUpRight size={14}/></Link><Link className="admin-plain-link" href="/" target="_blank">{sq ? "Faqja publike" : de ? "Zur Website" : "Public site"}<ArrowUpRight size={14}/></Link></div></section>

    <section className="dash-metrics admin-metrics">
      <article className="metric-card"><span className="metric-icon blue"><BriefcaseBusiness size={19}/></span><span className="metric-label">{sq ? "Gjithsej aplikime" : de ? "Anträge gesamt" : "Total applications"}</span><strong>{cases.length}</strong><small>{sq ? "Të gjitha dosjet" : de ? "Alle Fälle" : "All client cases"}</small></article>
      <article className="metric-card"><span className="metric-icon violet"><ChartNoAxesCombined size={19}/></span><span className="metric-label">{sq ? "Aplikime të reja" : de ? "Neue Anträge" : "New applications"}</span><strong>{newThisMonth}</strong><small>{sq ? "Këtë muaj" : de ? "Diesen Monat" : "Received this month"}</small></article>
      <article className="metric-card"><span className="metric-icon teal"><Clock3 size={19}/></span><span className="metric-label">{sq ? "Në proces" : de ? "In Bearbeitung" : "In progress"}</span><strong>{inProgress}</strong><small>{sq ? "Raste aktive" : de ? "Aktive Fälle" : "Active cases"}</small></article>
      <article className="metric-card"><span className="metric-icon gold"><FileCheck2 size={19}/></span><span className="metric-label">{sq ? "Dokumente të kërkuara" : de ? "Unterlagen benötigt" : "Waiting for documents"}</span><strong>{waitingDocuments}</strong><small>{sq ? "Kërkojnë ndjekje" : de ? "Benötigen Nachverfolgung" : "Need follow-up"}</small></article>
      <article className="metric-card"><span className="metric-icon teal"><UsersRound size={19}/></span><span className="metric-label">{sq ? "Të përfunduara" : de ? "Abgeschlossen" : "Completed"}</span><strong>{completed}</strong><small>{sq ? `${clientsResult.count ?? 0} klientë` : de ? `${clientsResult.count ?? 0} Kunden` : `${clientsResult.count ?? 0} client accounts`}</small></article>
    </section>

    <div className="admin-dashboard-grid admin-overview-grid">
      <section className="panel-card activity-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "AKTIVITETI" : de ? "AKTIVITÄT" : "ACTIVITY"}</span><h2>{sq ? "Aplikime të pranuara" : de ? "Eingegangene Anträge" : "Applications received"}</h2></div><span className="panel-icon"><ChartNoAxesCombined size={18}/></span></div><div className="activity-chart" aria-label={sq ? "Aplikime të reja për gjashtë muajt e fundit" : de ? "Neue Anträge der letzten sechs Monate" : "New applications over the last six months"}>{monthlyActivity.map(item => <div className="activity-month" key={item.label}><strong>{item.count}</strong><span className="activity-bar-track"><i style={{ height: `${Math.max(item.count ? 8 : 3, item.count / maxMonthly * 100)}%` }}/></span><small>{item.label}</small></div>)}</div><p className="chart-footnote">{sq ? "Numrat llogariten nga datat reale të aplikimeve." : de ? "Die Werte basieren auf den tatsächlichen Eingangszeiten." : "Based on actual application submission dates."}</p></section>
      <section className="panel-card ops-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "SHPËRNDARJA E RASTEVE" : de ? "FALLVERTEILUNG" : "CASE DISTRIBUTION"}</span><h2>{sq ? "Aplikimet sipas statusit" : de ? "Anträge nach Status" : "Applications by status"}</h2></div><span className="panel-count">{cases.length} {sq ? "raste" : de ? "Fälle" : "cases"}</span></div><div className="status-bars">{statusList.map(status => <div className="status-bar-row" key={status}><span>{statusText[locale][status]}</span><div className="status-bar-track"><i style={{ width: `${Math.max(statusCounts[status] ? 6 : 0, statusCounts[status] / maxStatusCount * 100)}%` }}/></div><b>{statusCounts[status]}</b></div>)}</div><p className="chart-footnote"><ShieldCheck size={15}/>{sq ? "Statusi pasqyron procesin e brendshëm, jo vendimin e autoriteteve." : de ? "Der Status zeigt den internen Ablauf, nicht die Behördenentscheidung." : "Statuses represent Westbal’s internal process, not an authority decision."}</p></section>
    </div>

    <section id="applications" className="panel-card admin-cases-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "MENAXHIMI I RASTEVE" : de ? "FALLVERWALTUNG" : "CASE MANAGEMENT"}</span><h2>{sq ? "Aplikimet e fundit" : de ? "Neueste Anträge" : "Recent applications"}</h2></div><span className="panel-count">{cases.length} {sq ? "gjithsej" : de ? "gesamt" : "total"}</span></div>{cases.length ? <div className="table-scroll"><table className="case-table"><thead><tr><th>{sq ? "KLIENTI · REFERENCA" : de ? "KUNDE · REFERENZ" : "CLIENT · APPLICATION"}</th><th>{sq ? "KATEGORIA" : de ? "KATEGORIE" : "VISA TYPE"}</th><th>{sq ? "PËRGJEGJËSI" : de ? "ZUSTÄNDIG" : "ASSIGNED EMPLOYEE"}</th><th>{sq ? "DATA" : de ? "DATUM" : "DATE"}</th><th>{sq ? "STATUSI" : de ? "STATUS" : "STATUS"}</th><th>{sq ? "PËRDITËSO" : de ? "ÄNDERN" : "UPDATE"}</th></tr></thead><tbody>{cases.slice(0, 30).map(item => { const passportId = passports.get(item.id); const contractId = contracts.get(item.id); const clientName = names.get(item.client_id) || "—"; return <tr key={item.id}><td><div className="case-person-cell"><Link href={`/admin/applications/${item.id}`} className="case-client-link"><strong>{clientName}</strong><small>{item.reference}</small></Link>{passportId ? <Link href={`/api/documents/${encodeURIComponent(passportId)}`} target="_blank" rel="noreferrer" className="passport-thumb-link" title={sq ? "Shiko foton e pasaportës" : de ? "Passfoto ansehen" : "View passport photo"}><Image src={`/api/documents/${encodeURIComponent(passportId)}`} alt={sq ? `Foto pasaporte për ${clientName}` : de ? `Passfoto von ${clientName}` : `Passport photo for ${clientName}`} width={42} height={42} unoptimized/></Link> : <span className="passport-missing">{sq ? "Pa foto pasaporte" : de ? "Kein Passfoto" : "No passport photo"}</span>}{contractId && <Link href={`/api/documents/${encodeURIComponent(contractId)}`} target="_blank" rel="noreferrer" className="case-contract-link">{sq ? "Kontrata demo" : de ? "Demo-Vertrag" : "Demo contract"}</Link>}</div></td><td>{item.visa_category}</td><td>{item.assigned_to ? names.get(item.assigned_to) || "—" : (sq ? "Pa caktuar" : de ? "Nicht zugewiesen" : "Unassigned")}</td><td>{formatDate(item.created_at)}</td><td><span className={`status-pill status-${item.status}`}>{statusText[locale][item.status] ?? item.status}</span></td><td><AdminControls applicationId={item.id} status={item.status} locale={locale}/></td></tr>;})}</tbody></table></div> : <div className="admin-empty">{sq ? "Aplikimet e reja do të shfaqen këtu." : de ? "Neue Anträge erscheinen hier." : "New applications will appear here."}</div>}</section>
    <footer className="dashboard-footer">{sq ? "Të dhënat pasqyrojnë regjistrat e brendshëm të kompanisë." : de ? "Die Daten zeigen interne Unternehmensaufzeichnungen." : "Figures reflect internal company records."}</footer>
  </DashboardFrame>;
}
