import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowUpRight, ShieldCheck, UsersRound } from "lucide-react";
import DashboardFrame from "@/components/DashboardFrame";
import UserManagement, { type ManagedUser } from "@/components/UserManagement";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { localeFrom } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const supabase = await createClient({ readOnly: true });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,first_name,last_name").eq("id", user.id).single();
  if (!profile) redirect("/admin/access-denied");
  if (profile.role === "client") redirect("/portal");
  if (profile.role === "employee") redirect("/admin");
  if (!["admin", "owner"].includes(profile.role)) redirect("/admin/access-denied");

  const locale = localeFrom((await cookies()).get("wb-locale")?.value);
  const admin = createAdminClient();
  const configured = Boolean(admin);
  let users: ManagedUser[] = [];
  let loadError = "";

  if (admin) {
    const allAuthUsers = [];
    for (let page = 1; page <= 20; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 500 });
      if (error) { loadError = "Could not load account list from Supabase Auth."; break; }
      allAuthUsers.push(...data.users);
      if (data.users.length < 500) break;
    }
    if (!loadError) {
      const { data: profiles, error } = await supabase.from("profiles").select("id,first_name,last_name,role,created_at");
      if (error) loadError = `Could not load user profiles (${error.code}): ${error.message}`;
      else {
        const profileById = new Map((profiles ?? []).map(item => [item.id, item]));
        users = allAuthUsers.map(account => {
          const item = profileById.get(account.id);
          const metadata = account.user_metadata ?? {};
          return {
            id: account.id,
            email: account.email ?? "",
            firstName: item?.first_name || String(metadata.first_name ?? ""),
            lastName: item?.last_name || String(metadata.last_name ?? ""),
            role: item?.role ?? "client",
            createdAt: item?.created_at ?? account.created_at,
          };
        }).sort((a, b) => a.email.localeCompare(b.email));
      }
    }
  }

  const localeValue = locale;
  const text = {
    sq: { eyebrow: "MENAXHIMI I LLOGARIVE", title: "Përdoruesit", intro: "Menaxhoni qasjen e klientëve dhe ekipit në platformën Westbal.", total: "Llogari", admins: "Administratorë", employees: "Punonjës", setup: "Për të menaxhuar llogaritë, shtoni çelësin service role në .env.local dhe rinisni aplikacionin. Çelësi gjendet te Supabase → Project Settings → API dhe nuk duhet vendosur kurrë në kodin e shfletuesit.", noUsers: "Nuk u gjetën përdorues.", loadError: loadError || "Nuk u ngarkua lista e llogarive." },
    en: { eyebrow: "ACCOUNT MANAGEMENT", title: "Users", intro: "Manage client and staff access to the Westbal platform.", total: "Accounts", admins: "Administrators", employees: "Employees", setup: "To manage accounts, add the service role key to .env.local and restart the app. Find it in Supabase → Project Settings → API. Never put this key in browser code.", noUsers: "No users found.", loadError: loadError || "The account list could not be loaded." },
    de: { eyebrow: "KONTOVERWALTUNG", title: "Benutzer", intro: "Verwalten Sie den Zugang von Kunden und Mitarbeitenden zur Westbal-Plattform.", total: "Konten", admins: "Administratoren", employees: "Mitarbeitende", setup: "Fügen Sie zur Kontoverwaltung den Service-Role-Schlüssel in .env.local ein und starten Sie die App neu. Sie finden ihn unter Supabase → Project Settings → API. Dieser Schlüssel gehört niemals in Browser-Code.", noUsers: "Keine Benutzer gefunden.", loadError: loadError || "Die Kontenliste konnte nicht geladen werden." },
  }[localeValue];
  const notifications = await supabase.from("notifications").select("id,title,body,created_at,read_at").order("created_at", { ascending: false }).limit(5);

  return <DashboardFrame name={`${profile.first_name} ${profile.last_name}`.trim() || user.email || "Westbal admin"} role={profile.role} active="users" locale={locale} notifications={notifications.data ?? []}>
    <section className="dash-welcome"><div><div className="dash-eyebrow"><span/> WESTBAL CONSULTING · {text.eyebrow}</div><h1>{text.title}</h1><p>{text.intro}</p></div><a className="admin-plain-link" href="/admin">{locale === "sq" ? "Paneli kryesor" : locale === "de" ? "Zur Übersicht" : "Admin overview"}<ArrowUpRight size={14}/></a></section>
    <section className="dash-metrics admin-metrics user-metrics">
      <article className="metric-card"><span className="metric-icon blue"><UsersRound size={19}/></span><span className="metric-label">{text.total}</span><strong>{configured ? users.length : "—"}</strong><small>{locale === "sq" ? "Në platformë" : locale === "de" ? "Auf der Plattform" : "On the platform"}</small></article>
      <article className="metric-card"><span className="metric-icon violet"><ShieldCheck size={19}/></span><span className="metric-label">{text.admins}</span><strong>{configured ? users.filter(item => item.role === "admin" || item.role === "owner").length : "—"}</strong><small>{locale === "sq" ? "Qasje administrative" : locale === "de" ? "Administrativer Zugriff" : "Administrative access"}</small></article>
      <article className="metric-card"><span className="metric-icon teal"><UsersRound size={19}/></span><span className="metric-label">{text.employees}</span><strong>{configured ? users.filter(item => item.role === "employee").length : "—"}</strong><small>{locale === "sq" ? "Qasje për ekipin" : locale === "de" ? "Teamzugriff" : "Team access"}</small></article>
    </section>
    {!configured ? <section className="panel-card users-setup"><div className="users-setup-icon"><ShieldCheck size={20}/></div><div><span className="panel-kicker">SUPABASE · SERVER CONFIGURATION</span><h2>{locale === "sq" ? "Kërkohet çelësi i sigurt i serverit" : locale === "de" ? "Sicherer Server-Schlüssel erforderlich" : "Secure server key required"}</h2><p>{text.setup}</p></div></section> : loadError ? <section className="panel-card users-setup"><p>{text.loadError}</p></section> : <UserManagement users={users} currentUserId={user.id} actorRole={profile.role} locale={locale} emptyText={text.noUsers}/>}
  </DashboardFrame>;
}
