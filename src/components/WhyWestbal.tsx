import { FileCheck2, MessageCircleMore, ShieldCheck, UserRoundCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";

const copy = {
  sq: {
    eyebrow: "PSE ZGJIDHIN WESTBAL",
    title: "Kujdes personal. Qartësi në çdo hap.",
    intro: "Këshillim në shqip për t'ju ndihmuar të kuptoni procesin dhe të përgatiteni me kujdes.",
    features: ["Asistencë personale", "Këshillim në shqip", "Diskrecion dhe besueshmëri", "Portal klienti i sigurt"],
    note: "Westbal Consulting është kompani private këshillimi. Vendimet për viza merren nga autoritetet kompetente.",
  },
  en: {
    eyebrow: "WHY WESTBAL",
    title: "Personal care. Clarity at every step.",
    intro: "Albanian-language guidance helps you understand the process and prepare with care.",
    features: ["Personal assistance", "Albanian-language guidance", "Discreet and trusted support", "Secure client portal"],
    note: "Westbal Consulting is a private consultancy. Visa decisions are made by the competent authorities.",
  },
  de: {
    eyebrow: "WARUM WESTBAL",
    title: "Persönliche Begleitung. Klarheit bei jedem Schritt.",
    intro: "Beratung auf Albanisch hilft Ihnen, den Ablauf zu verstehen und sich sorgfältig vorzubereiten.",
    features: ["Persönliche Unterstützung", "Beratung auf Albanisch", "Diskrete und verlässliche Begleitung", "Sicheres Kundenportal"],
    note: "Westbal Consulting ist eine private Beratung. Über Visa entscheiden die zuständigen Behörden.",
  },
} as const;
const icons = [UserRoundCheck, MessageCircleMore, FileCheck2, ShieldCheck];

export default function WhyWestbal({ locale }: { locale: Locale }) {
  const t = copy[locale];
  return (
    <section className="why-westbal">
      <div className="why-westbal-inner">
        <div className="why-westbal-copy">
          <div className="eyebrow"><span />{t.eyebrow}</div>
          <h2>{t.title}</h2>
          <p>{t.intro}</p>
          <small>{t.note}</small>
        </div>
        <div className="why-westbal-list">
          {t.features.map((feature, i) => {
            const Icon = icons[i];
            return <div className="why-westbal-item" key={feature}><span className="why-westbal-icon"><Icon size={18} strokeWidth={1.6} /></span><span className="why-westbal-index">0{i + 1}</span><strong>{feature}</strong></div>;
          })}
        </div>
      </div>
    </section>
  );
}
