import { ClipboardList, Compass, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";

const copy = {
  sq: [
    ["01", "Udhëzim personal", "Mbështetje sipas planeve dhe situatës suaj."],
    ["02", "Aplikime të organizuara", "Hapat dhe dokumentet në një vend të qartë."],
    ["03", "Përparim transparent", "Shihni përditësimet tona në portalin e klientit."],
  ],
  en: [
    ["01", "Personal guidance", "Support shaped around your plans and situation."],
    ["02", "Organized applications", "Keep your steps and documents in one clear place."],
    ["03", "Transparent progress", "See our updates in your client portal."],
  ],
  de: [
    ["01", "Persönliche Beratung", "Unterstützung passend zu Ihren Plänen und Ihrer Situation."],
    ["02", "Organisierte Anträge", "Schritte und Unterlagen übersichtlich an einem Ort."],
    ["03", "Transparenter Fortschritt", "Sehen Sie unsere Aktualisierungen im Kundenportal."],
  ],
} as const;
const icons = [Compass, ClipboardList, ShieldCheck];

export default function HomeFeatureStrip({ locale }: { locale: Locale }) {
  return (
    <section className="home-feature-strip" aria-label="Westbal service features">
      {copy[locale].map(([number, title, description], i) => {
        const Icon = icons[i];
        return (
          <article className="home-feature" key={number}>
            <span className="home-feature-number">{number}</span>
            <span className="home-feature-icon"><Icon size={19} strokeWidth={1.6} /></span>
            <div><h2>{title}</h2><p>{description}</p></div>
          </article>
        );
      })}
    </section>
  );
}
