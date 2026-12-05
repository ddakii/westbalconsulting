import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleAlert, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export default function CaseNextStep({ status, locale }: { status: string; locale: Locale }) {
  const sq = locale === "sq";
  const de = locale === "de";
  if (status === "documents_required") return <div className="case-next-step needs-action"><span className="case-next-icon"><CircleAlert size={16}/></span><div><small>{sq ? "VEPRIMI I ARDHSHËM" : de ? "NÄCHSTER SCHRITT" : "YOUR NEXT STEP"}</small><strong>{sq ? "Ngarkoni dokumentet e kërkuara" : de ? "Benötigte Unterlagen hochladen" : "Upload the requested documents"}</strong><p>{sq ? "Shtoni dokumentet në qendrën tuaj të sigurt." : de ? "Laden Sie die Unterlagen im sicheren Bereich hoch." : "Add the files through your secure document center."}</p></div><Link href="/portal#documents" aria-label={sq ? "Shko te dokumentet" : de ? "Zu den Dokumenten" : "Go to documents"}><ArrowRight size={15}/></Link></div>;
  if (status === "completed") return <div className="case-next-step completed-step"><span className="case-next-icon"><CheckCircle2 size={16}/></span><div><small>{sq ? "PËRFUNDUAR" : de ? "ABGESCHLOSSEN" : "COMPLETED"}</small><strong>{sq ? "Përgatitja e dosjes u përfundua" : de ? "Die interne Vorbereitung ist abgeschlossen" : "Your case preparation is complete"}</strong><p>{sq ? "Vendimin e vizës e marrin autoritetet kompetente." : de ? "Über die Visumerteilung entscheiden die zuständigen Behörden." : "The competent authorities make the visa decision."}</p></div></div>;
  return <div className="case-next-step"><span className="case-next-icon"><Sparkles size={16}/></span><div><small>{sq ? "HAPI I ARDHSHËM" : de ? "NÄCHSTER SCHRITT" : "NEXT STEP"}</small><strong>{sq ? "Ekipi po shqyrton dosjen tuaj" : de ? "Unser Team prüft Ihren Fall" : "Our team is reviewing your case"}</strong><p>{sq ? "Njoftimet e reja shfaqen këtu dhe në qendrën e njoftimeve." : de ? "Aktualisierungen erscheinen hier und in Ihren Benachrichtigungen." : "Updates appear here and in your notification center."}</p></div></div>;
}
