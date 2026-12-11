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
const applicationsPerPage = 7;
const statusList = ["received", "in_review", "documents_required", "consultation", "prepared", "completed", "closed"];
const statusText: Record<string, Record<string, string>> = {
  sq: { received: "U pranuan", in_review: "Në shqyrtim", documents_required: "Dokumente të kërkuara", consultation: "Konsultim", prepared: "Përgatitur", completed: "Përfunduar", closed: "Mbyllur" },
  en: { received: "Received", in_review: "In review", documents_required: "Documents needed", consultation: "Consultation", prepared: "Prepared", completed: "Completed", closed: "Closed" },
  de: { received: "Eingegangen", in_review: "In Prüfung", documents_required: "Unterlagen benötigt", consultation: "Beratung", prepared: "Vorbereitet", completed: "Abgeschlossen", closed: "Geschlossen" },
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const supabase = await createClient({ readOnly: true });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role,first_name,last_name").eq("id", user.id).single();
  if (!profile) redirect("/admin/access-denied");
  if (profile.role === "client") redirect("/portal");
  if (!["admin", "owner", "employee"].includes(profile.role)) redirect("/admin/access-denied");

  const [{ page: pageParam }, localeCookies, appsResult, clientsResult, notificationsResult] = await Promise.all([
    searchParams,
    cookies(),
    supabase.from("applications").select("status,created_at", { count: "exact" }).order("created_at", { ascending: false }).order("id", { ascending: false }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client"),
    supabase.from("notifications").select("id,title,body,created_at,read_at").order("created_at", { ascending: false }).limit(5),
  ]);

  const locale = localeFrom(localeCookies.get("wb-locale")?.value);
  const sq = locale === "sq";
  const de = locale === "de";
  const cases = appsResult.data ?? [];
  const totalApplications = appsResult.count ?? cases.length;
  const pageCount = Math.max(1, Math.ceil(totalApplications / applicationsPerPage));
  const requestedPage = typeof pageParam === "string" && /^[1-9]\d*$/.test(pageParam) ? Number(pageParam) : 1;
  const currentPage = Math.min(requestedPage, pageCount);
  const firstIndex = (currentPage - 1) * applicationsPerPage;
  const { data: pageData, error: pageError } = await supabase
    .from("applications")
    .select("id,reference,visa_category,status,created_at,client_id,assigned_to")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(firstIndex, firstIndex + applicationsPerPage - 1);
  const pageCases = pageData ?? [];
  const listError = appsResult.error || pageError;
  const numberedPages = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, pageCount])]
    .filter(page => page >= 1 && page <= pageCount)
    .sort((a, b) => a - b);
  const pageHref = (page: number) => page === 1 ? "/admin#applications" : `/admin?page=${page}#applications`;
  const paginationLabel = sq ? "Faqet e aplikimeve" : de ? "Antragsseiten" : "Application pages";
  const pageLabel = (page: number) => sq ? `Faqja ${page}` : de ? `Seite ${page}` : `Page ${page}`;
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

  const profileIds = Array.from(new Set(pageCases.flatMap(item => [item.client_id, item.assigned_to].filter((id): id is string => Boolean(id)))));
  const applicationIds = pageCases.map(item => item.id);
  const [{ data: people }, passportsResult, contractsResult] = await Promise.all([
    profileIds.length ? supabase.from("profiles").select("id,first_name,last_name").in("id", profileIds) : { data: [] },
    applicationIds.length ? supabase.from("uploaded_documents").select("id,application_id").in("application_id", applicationIds).ilike("original_name", "PASSPORT PHOTO — %").order("created_at", { ascending: false }) : { data: [] },
    applicationIds.length ? supabase.from("uploaded_documents").select("id,application_id").in("application_id", applicationIds).ilike("original_name", "SIGNED DEMO CONTRACT - %").order("created_at", { ascending: false }) : { data: [] },
  ]);
  const names = new Map((people ?? []).map(person => [person.id, `${person.first_name} ${person.last_name}`.trim()]));
  const passports = new Map<string, string>();
  for (const document of passportsResult.data ?? []) if (!passports.has(document.application_id)) passports.set(document.application_id, document.id);
  const contracts = new Map<string, string>();
  for (const document of contractsResult.data ?? []) if (!contracts.has(document.application_id)) contracts.set(document.application_id, document.id);
  const formatDate = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(value));

  return <DashboardFrame name={`${profile.first_name} ${profile.last_name}`.trim() || user.email || "Westbal admin"} role={profile.role} active="admin" locale={locale} notifications={notificationsResult.data ?? []}>
    <section className="dash-welcome"><div><div className="dash-eyebrow"><span/> WESTBAL CONSULTING · {sq ? "PANELI I PUNËS" : de ? "ARBEITSBEREICH" : "WORKSPACE"}</div><h1>{sq ? "Paneli i punës" : de ? "Arbeitsübersicht" : "Operations overview"}</h1><p>{sq ? "Një pamje e qartë e rasteve dhe ngarkesave të ekipit." : de ? "Ein klarer Überblick über Fälle und Arbeitslast." : "A clear view of applications, client needs and team workload."}</p></div><div className="admin-quick-actions"><Link className="button" href="/admin/email"><Mail size={16}/>{sq ? "Dërgo email" : de ? "E-Mail senden" : "Compose email"}<ArrowUpRight size={14}/></Link><Link className="admin-plain-link" href="/" target="_blank">{sq ? "Faqja publike" : de ? "Zur Website" : "Public site"}<ArrowUpRight size={14}/></Link></div></section>

    <section className="dash-metrics admin-metrics">
      <article className="metric-card"><span className="metric-icon blue"><BriefcaseBusiness size={19}/></span><span className="metric-label">{sq ? "Gjithsej aplikime" : de ? "Anträge gesamt" : "Total applications"}</span><strong>{totalApplications}</strong><small>{sq ? "Të gjitha dosjet" : de ? "Alle Fälle" : "All client cases"}</small></article>
      <article className="metric-card"><span className="metric-icon violet"><ChartNoAxesCombined size={19}/></span><span className="metric-label">{sq ? "Aplikime të reja" : de ? "Neue Anträge" : "New applications"}</span><strong>{newThisMonth}</strong><small>{sq ? "Këtë muaj" : de ? "Diesen Monat" : "Received this month"}</small></article>
      <article className="metric-card"><span className="metric-icon teal"><Clock3 size={19}/></span><span className="metric-label">{sq ? "Në proces" : de ? "In Bearbeitung" : "In progress"}</span><strong>{inProgress}</strong><small>{sq ? "Raste aktive" : de ? "Aktive Fälle" : "Active cases"}</small></article>
      <article className="metric-card"><span className="metric-icon gold"><FileCheck2 size={19}/></span><span className="metric-label">{sq ? "Dokumente të kërkuara" : de ? "Unterlagen benötigt" : "Waiting for documents"}</span><strong>{waitingDocuments}</strong><small>{sq ? "Kërkojnë ndjekje" : de ? "Benötigen Nachverfolgung" : "Need follow-up"}</small></article>
      <article className="metric-card"><span className="metric-icon teal"><UsersRound size={19}/></span><span className="metric-label">{sq ? "Të përfunduara" : de ? "Abgeschlossen" : "Completed"}</span><strong>{completed}</strong><small>{sq ? `${clientsResult.count ?? 0} klientë` : de ? `${clientsResult.count ?? 0} Kunden` : `${clientsResult.count ?? 0} client accounts`}</small></article>
    </section>

    <div className="admin-dashboard-grid admin-overview-grid">
      <section className="panel-card activity-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "AKTIVITETI" : de ? "AKTIVITÄT" : "ACTIVITY"}</span><h2>{sq ? "Aplikime të pranuara" : de ? "Eingegangene Anträge" : "Applications received"}</h2></div><span className="panel-icon"><ChartNoAxesCombined size={18}/></span></div><div className="activity-chart" aria-label={sq ? "Aplikime të reja për gjashtë muajt e fundit" : de ? "Neue Anträge der letzten sechs Monate" : "New applications over the last six months"}>{monthlyActivity.map(item => <div className="activity-month" key={item.label}><strong>{item.count}</strong><span className="activity-bar-track"><i style={{ height: `${Math.max(item.count ? 8 : 3, item.count / maxMonthly * 100)}%` }}/></span><small>{item.label}</small></div>)}</div><p className="chart-footnote">{sq ? "Numrat llogariten nga datat reale të aplikimeve." : de ? "Die Werte basieren auf den tatsächlichen Eingangszeiten." : "Based on actual application submission dates."}</p></section>
      <section className="panel-card ops-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "SHPËRNDARJA E RASTEVE" : de ? "FALLVERTEILUNG" : "CASE DISTRIBUTION"}</span><h2>{sq ? "Aplikimet sipas statusit" : de ? "Anträge nach Status" : "Applications by status"}</h2></div><span className="panel-count">{totalApplications} {sq ? "raste" : de ? "Fälle" : "cases"}</span></div><div className="status-bars">{statusList.map(status => <div className="status-bar-row" key={status}><span>{statusText[locale][status]}</span><div className="status-bar-track"><i style={{ width: `${Math.max(statusCounts[status] ? 6 : 0, statusCounts[status] / maxStatusCount * 100)}%` }}/></div><b>{statusCounts[status]}</b></div>)}</div><p className="chart-footnote"><ShieldCheck size={15}/>{sq ? "Statusi pasqyron procesin e brendshëm, jo vendimin e autoriteteve." : de ? "Der Status zeigt den internen Ablauf, nicht die Behördenentscheidung." : "Statuses represent Westbal’s internal process, not an authority decision."}</p></section>
    </div>

    <section id="applications" className="panel-card admin-cases-panel"><div className="panel-heading"><div><span className="panel-kicker">{sq ? "MENAXHIMI I RASTEVE" : de ? "FALLVERWALTUNG" : "CASE MANAGEMENT"}</span><h2>{sq ? "Aplikimet e fundit" : de ? "Neueste Anträge" : "Recent applications"}</h2></div><span className="panel-count">{totalApplications} {sq ? "gjithsej" : de ? "gesamt" : "total"}</span></div>{listError ? <div className="admin-empty" role="alert">{sq ? "Aplikimet nuk u ngarkuan. Rifresko faqen." : de ? "Die Anträge konnten nicht geladen werden. Bitte aktualisieren." : "Applications could not be loaded. Refresh the page."}</div> : pageCases.length ? <div className="table-scroll"><table className="case-table"><thead><tr><th>{sq ? "KLIENTI · REFERENCA" : de ? "KUNDE · REFERENZ" : "CLIENT · APPLICATION"}</th><th>{sq ? "KATEGORIA" : de ? "KATEGORIE" : "VISA TYPE"}</th><th>{sq ? "PËRGJEGJËSI" : de ? "ZUSTÄNDIG" : "ASSIGNED EMPLOYEE"}</th><th>{sq ? "DATA" : de ? "DATUM" : "DATE"}</th><th>{sq ? "STATUSI" : de ? "STATUS" : "STATUS"}</th><th>{sq ? "PËRDITËSO" : de ? "ÄNDERN" : "UPDATE"}</th></tr></thead><tbody>{pageCases.map(item => { const passportId = passports.get(item.id); const contractId = contracts.get(item.id); const clientName = names.get(item.client_id) || "—"; return <tr key={item.id}><td><div className="case-person-cell"><Link href={`/admin/applications/${item.id}`} className="case-client-link"><strong>{clientName}</strong><small>{item.reference}</small></Link>{passportId ? <Link href={`/api/documents/${encodeURIComponent(passportId)}`} target="_blank" rel="noreferrer" className="passport-thumb-link" title={sq ? "Shiko foton e pasaportës" : de ? "Passfoto ansehen" : "View passport photo"}><Image src={`/api/documents/${encodeURIComponent(passportId)}`} alt={sq ? `Foto pasaporte për ${clientName}` : de ? `Passfoto von ${clientName}` : `Passport photo for ${clientName}`} width={42} height={42} unoptimized/></Link> : <span className="passport-missing">{sq ? "Pa foto pasaporte" : de ? "Kein Passfoto" : "No passport photo"}</span>}{contractId && <Link href={`/api/documents/${encodeURIComponent(contractId)}`} target="_blank" rel="noreferrer" className="case-contract-link">{sq ? "Kontrata demo" : de ? "Demo-Vertrag" : "Demo contract"}</Link>}</div></td><td>{item.visa_category}</td><td>{item.assigned_to ? names.get(item.assigned_to) || "—" : (sq ? "Pa caktuar" : de ? "Nicht zugewiesen" : "Unassigned")}</td><td>{formatDate(item.created_at)}</td><td><span className={`status-pill status-${item.status}`}>{statusText[locale][item.status] ?? item.status}</span></td><td><AdminControls applicationId={item.id} status={item.status} locale={locale}/></td></tr>;})}</tbody></table></div> : <div className="admin-empty">{sq ? "Aplikimet e reja do të shfaqen këtu." : de ? "Neue Anträge erscheinen hier." : "New applications will appear here."}</div>}
      {!listError && pageCount > 1 && <nav className="admin-application-pages" aria-label={paginationLabel}>
        <style>{`
          .admin-application-pages { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: flex-end; margin-top: 16px; }
          .admin-application-pages .page-control { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px; padding: 0 10px; border: 1px solid #dfe8f0; border-radius: 8px; font-size: 13px; font-weight: 600; color: #172b4d; text-decoration: none; }
          .admin-application-pages a:hover { background: #edf2fb; }
          .admin-application-pages a:focus-visible { outline: 2px solid #315fe8; outline-offset: 2px; }
          .admin-application-pages [aria-current="page"] { background: #244bc2; border-color: #244bc2; color: #fff; }
        `}</style>
        {currentPage > 1 && <Link className="page-control" href={pageHref(currentPage - 1)} prefetch={false} rel="prev">{sq ? "Mbrapa" : de ? "Zurück" : "Previous"}</Link>}
        {numberedPages.map((page, index) => <span key={page} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          {index > 0 && page - numberedPages[index - 1] > 1 && <span aria-hidden="true">…</span>}
          {page === currentPage
            ? <span className="page-control" aria-current="page" aria-label={pageLabel(page)}>{page}</span>
            : <Link className="page-control" href={pageHref(page)} prefetch={false} aria-label={pageLabel(page)}>{page}</Link>}
        </span>)}
        {currentPage < pageCount && <Link className="page-control" href={pageHref(currentPage + 1)} prefetch={false} rel="next">{sq ? "Tjetra" : de ? "Weiter" : "Next"}</Link>}
      </nav>}
    </section>
    <footer className="dashboard-footer">{sq ? "Të dhënat pasqyrojnë regjistrat e brendshëm të kompanisë." : de ? "Die Daten zeigen interne Unternehmensaufzeichnungen." : "Figures reflect internal company records."}</footer>
  </DashboardFrame>;
}
