import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";

const copy = {
  sq: {
    eyebrow: "KOSOVË · GJERMANI",
    title: "Një hap i qartë drejt kapitullit tuaj të ri.",
    text: "Nga planet e para te përgatitja e dokumenteve, ju ndihmojmë ta kuptoni procesin dhe hapat e radhës.",
    link: "Nisni bisedën tuaj",
    berlin: "BERLIN · GJERMANI",
    berlinTitle: "Një destinacion i ri, me përgatitje të mirë.",
    guide: "UDHËZIM PERSONAL",
    guideTitle: "Procesi juaj, i organizuar me kujdes.",
    note: "Pamje ilustruese · jo dokument zyrtar",
    origin: "Udhëzim privat për rrugën Kosovë – Gjermani",
  },
  en: {
    eyebrow: "KOSOVO · GERMANY",
    title: "A clear next step toward a new chapter.",
    text: "From your first plans to document preparation, we help you understand the process and what comes next.",
    link: "Start a conversation",
    berlin: "BERLIN · GERMANY",
    berlinTitle: "A new destination, thoughtfully prepared for.",
    guide: "PERSONAL GUIDANCE",
    guideTitle: "Your process, organized with care.",
    note: "Illustrative image · not an official document",
    origin: "Private guidance for the Kosovo to Germany journey",
  },
  de: {
    eyebrow: "KOSOVO · DEUTSCHLAND",
    title: "Ein klarer nächster Schritt in ein neues Kapitel.",
    text: "Von den ersten Plänen bis zur Vorbereitung Ihrer Unterlagen helfen wir Ihnen, den Ablauf und die nächsten Schritte zu verstehen.",
    link: "Gespräch beginnen",
    berlin: "BERLIN · DEUTSCHLAND",
    berlinTitle: "Ein neues Ziel, gut vorbereitet.",
    guide: "PERSÖNLICHE BERATUNG",
    guideTitle: "Ihr Ablauf, sorgfältig organisiert.",
    note: "Symbolbild · kein offizielles Dokument",
    origin: "Private Beratung für den Weg vom Kosovo nach Deutschland",
  },
} as const;

export default function VisualJourney({ locale }: { locale: Locale }) {
  const t = copy[locale];
  return (
    <section className="visual-journey" aria-labelledby="visual-journey-title">
      <div className="visual-journey-copy">
        <div className="eyebrow dark"><span />{t.eyebrow}</div>
        <h2 id="visual-journey-title">{t.title}</h2>
        <p>{t.text}</p>
        <Link className="text-link" href="/register">{t.link}<ArrowRight size={16} /></Link>
        <div className="journey-origin">
          <Image src="/german-flag.png" alt="German flag" width={46} height={27} />
          <span>{t.origin}</span>
          <ArrowUpRight size={15} />
        </div>
      </div>
      <div className="visual-journey-gallery">
        <figure className="journey-photo journey-berlin">
          <Image src="/berlin.png" alt="Brandenburg Gate in Berlin at sunset" fill sizes="(max-width: 760px) 90vw, 44vw" />
          <figcaption><span>{t.berlin}</span><strong>{t.berlinTitle}</strong></figcaption>
        </figure>
        <figure className="journey-photo journey-guidance">
          <Image src="/visa-collage.png" alt="Illustrative visa themed composition with fictional document details" fill sizes="(max-width: 760px) 90vw, 32vw" />
          <div className="illustration-label">{t.note}</div>
          <figcaption><span>{t.guide}</span><strong>{t.guideTitle}</strong></figcaption>
        </figure>
      </div>
    </section>
  );
}
