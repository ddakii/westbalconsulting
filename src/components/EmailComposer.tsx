"use client";
import { useState } from "react";
import { Eye, Send } from "lucide-react";
import type { Locale } from "@/lib/i18n";

type Template = { label: string; subject: string; body: string };
const templates: Record<Locale, { select: string; preview: string; hide: string; send: string; sending: string; recipient: string; subject: string; message: string; options: Template[] }> = {
  en: { select: "Start from a template (optional)", preview: "Preview message", hide: "Hide preview", send: "Send email", sending: "Sending…", recipient: "Recipient email", subject: "Subject", message: "Message", options: [
    { label: "Document request", subject: "Documents needed for your Westbal case", body: "Hello,\n\nWe are reviewing your case and need additional documents. Please sign in to your client portal to see the requested items and upload them securely.\n\nKind regards,\nWestbal Consulting" },
    { label: "Consultation follow-up", subject: "Following up on your Westbal consultation", body: "Hello,\n\nThank you for speaking with us. Please reply to this email if you have any questions about the next steps we discussed.\n\nKind regards,\nWestbal Consulting" },
    { label: "Application update", subject: "An update on your Westbal application", body: "Hello,\n\nWe have updated the status of your case in the client portal. Please sign in to view the latest information.\n\nKind regards,\nWestbal Consulting" },
  ] },
  sq: { select: "Nisni me një model (opsionale)", preview: "Parapamje", hide: "Mbyll parapamjen", send: "Dërgo email", sending: "Duke dërguar…", recipient: "Email i marrësit", subject: "Subjekti", message: "Mesazhi", options: [
    { label: "Kërkesë për dokumente", subject: "Dokumentet e nevojshme për dosjen tuaj", body: "Përshëndetje,\n\nPo shqyrtojmë dosjen tuaj dhe na duhen dokumente shtesë. Hyni në portalin e klientit për të parë kërkesat dhe për t'i ngarkuar dokumentet në mënyrë të sigurt.\n\nMe respekt,\nWestbal Consulting" },
    { label: "Pas konsultimit", subject: "Vazhdim pas konsultimit me Westbal", body: "Përshëndetje,\n\nFaleminderit për bisedën me ne. Na shkruani nëse keni pyetje për hapat e ardhshëm që diskutuam.\n\nMe respekt,\nWestbal Consulting" },
    { label: "Përditësim aplikimi", subject: "Përditësim për aplikimin tuaj", body: "Përshëndetje,\n\nKemi përditësuar statusin e dosjes suaj në portalin e klientit. Hyni në portal për të parë informacionin e fundit.\n\nMe respekt,\nWestbal Consulting" },
  ] },
  de: { select: "Mit einer Vorlage beginnen (optional)", preview: "Nachricht ansehen", hide: "Vorschau schließen", send: "E-Mail senden", sending: "Wird gesendet…", recipient: "E-Mail-Adresse des Empfängers", subject: "Betreff", message: "Nachricht", options: [
    { label: "Unterlagen anfordern", subject: "Benötigte Unterlagen zu Ihrem Westbal-Fall", body: "Guten Tag,\n\nWir prüfen Ihren Fall und benötigen weitere Unterlagen. Melden Sie sich im Kundenportal an, um die angeforderten Dokumente sicher hochzuladen.\n\nFreundliche Grüße\nWestbal Consulting" },
    { label: "Nach Beratung", subject: "Rückmeldung zu Ihrer Beratung", body: "Guten Tag,\n\nVielen Dank für das Gespräch. Wenn Sie Fragen zu den besprochenen nächsten Schritten haben, antworten Sie gerne auf diese E-Mail.\n\nFreundliche Grüße\nWestbal Consulting" },
    { label: "Antragsaktualisierung", subject: "Aktualisierung zu Ihrem Westbal-Antrag", body: "Guten Tag,\n\nWir haben den Status Ihres Falls im Kundenportal aktualisiert. Melden Sie sich an, um die neuesten Informationen zu sehen.\n\nFreundliche Grüße\nWestbal Consulting" },
  ] },
};

export default function EmailComposer({ locale = "en" }: { locale?: Locale }) {
  const t = templates[locale];
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState(false);

  function applyTemplate(value: string) {
    const template = t.options.find(item => item.label === value);
    if (template) { setSubject(template.subject); setBody(template.body); }
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNote("");
    const formElement = e.currentTarget;
    try {
      const form = new FormData(formElement);
      const response = await fetch("/api/admin/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const result = await response.json();
      if (!response.ok) { setNote(result.error ?? "Email was not sent."); return; }
      setNote(locale === "sq" ? "Emaili u dërgua dhe u regjistrua." : locale === "de" ? "E-Mail gesendet und protokolliert." : "Email sent and recorded.");
      formElement.reset();
      setSubject("");
      setBody("");
      setPreview(false);
    } catch {
      setNote(locale === "sq" ? "Emaili nuk u dërgua. Provoni përsëri." : locale === "de" ? "E-Mail konnte nicht gesendet werden." : "Email could not be sent. Please try again.");
    } finally { setBusy(false); }
  }

  return <form className="email-composer" onSubmit={send}>
    <label className="template-field"><span>{t.select}</span><select defaultValue="" onChange={e => applyTemplate(e.target.value)}><option value="">—</option>{t.options.map(item => <option key={item.label} value={item.label}>{item.label}</option>)}</select></label>
    <div className="field"><label>{t.recipient}</label><input name="to" type="email" required maxLength={254} autoComplete="email"/></div>
    <div className="field"><label>{t.subject}</label><input name="subject" value={subject} onChange={e => setSubject(e.target.value)} required maxLength={180}/></div>
    <div className="field"><label>{t.message}</label><textarea name="body" value={body} onChange={e => setBody(e.target.value)} required maxLength={10000} rows={7}/></div>
    <div className="email-composer-actions"><button className="button" disabled={busy}><Send size={15}/>{busy ? t.sending : t.send}</button><button className="email-preview-button" type="button" aria-pressed={preview} onClick={() => setPreview(value => !value)}><Eye size={15}/>{preview ? t.hide : t.preview}</button></div>
    {preview && <section className="email-preview" aria-label={locale === "sq" ? "Parapamje e mesazhit" : locale === "de" ? "Nachrichtenvorschau" : "Message preview"}><span>{t.subject}</span><strong>{subject || "—"}</strong><span>{t.message}</span><p>{body || "—"}</p></section>}
    {note && <p className="email-note" role="status">{note}</p>}
  </form>;
}
