import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowLeft, Mail } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { localeFrom } from "@/lib/i18n";
import DashboardFrame from "@/components/DashboardFrame";
import EmailComposer from "@/components/EmailComposer";

export const dynamic = "force-dynamic";

export default async function AdminEmailPage() {
  const supabase = await createClient({ readOnly: true });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role,first_name,last_name")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/admin/access-denied");
  if (profile.role === "client") redirect("/portal");
  if (!["admin", "owner", "employee"].includes(profile.role)) redirect("/admin/access-denied");

  const locale = localeFrom((await cookies()).get("wb-locale")?.value);
  const sq = locale === "sq";
  const de = locale === "de";
  return (
    <DashboardFrame
      name={`${profile.first_name} ${profile.last_name}`.trim() || user.email || "Westbal admin"}
      role={profile.role}
      active="email"
      locale={locale}
    >
      <section className="dash-welcome">
        <div>
          <div className="dash-eyebrow"><span /> WESTBAL CONSULTING · EMAIL</div>
          <h1>{sq ? "Komunikimi me klientët" : de ? "Kundenkommunikation" : "Client communication"}</h1>
          <p>{sq ? "Dërgoni një mesazh të qartë dhe ruani komunikimin në dosje." : de ? "Senden Sie eine klare Nachricht und dokumentieren Sie die Kommunikation." : "Send a clear message and keep communication organized."}</p>
        </div>
        <Link className="admin-plain-link" href="/admin"><ArrowLeft size={15} />{sq ? "Paneli" : de ? "Übersicht" : "Overview"}</Link>
      </section>
      <section className="panel-card email-panel">
        <div className="panel-heading">
          <div><span className="panel-kicker">{sq ? "MESAZH I RI" : de ? "NEUE NACHRICHT" : "NEW MESSAGE"}</span><h2>{sq ? "Dërgoni email" : de ? "E-Mail senden" : "Compose an email"}</h2></div>
          <span className="panel-icon"><Mail size={18} /></span>
        </div>
        <EmailComposer locale={locale} />
      </section>
    </DashboardFrame>
  );
}
