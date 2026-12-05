"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CircleCheck, ClipboardCheck } from "lucide-react";
import { Locale, copy } from "@/lib/i18n";

const routes = ["German work visa (pre-approval)", "German tax return assistance", "Kindergeld application", "Kinderzuschlag application", "Elterngeld application", "Wohngeld application", "Address registration (Anmeldung / Ummeldung)", "Health insurance (Krankenversicherung)", "Driving licence conversion", "Family reunification", "Other administrative document", "Legal guidance / referral"];
const passportRequiredRoutes = new Set(["German work visa (pre-approval)", "Family reunification"]);
const routeLabel = (route: string, locale: Locale) => locale === "sq"
  ? ({"German visa procedures & embassy appointments":"Procedurat e vizës dhe termini në ambasadë","Work visa & job-search guidance":"Vizë pune dhe kërkim pune",Westbalkanregelung:"Westbalkanregelung","Family reunification":"Bashkim familjar (Familiennachzug)","Student visa":"Vizë studentore","Housing guidance in Germany":"Orientim për banim në Gjermani","Document preparation":"Përgatitje dokumentesh","Application & emigration consultation":"Konsulencë për aplikim dhe emigrim","Residence permits & lawful stay":"Leje qëndrimi dhe qëndrim ligjor","German tax return assistance":"Deklarim i taksave (Steuererklärung)","German work visa (pre-approval)":"Vizë pune për Gjermani (miratim paraprak)","Kindergeld application":"Aplikim për Kindergeld","Kinderzuschlag application":"Aplikim për Kinderzuschlag","Elterngeld application":"Aplikim për Elterngeld","Wohngeld application":"Aplikim për Wohngeld (ndihmë për qira)","Address registration (Anmeldung / Ummeldung)":"Lajmërim adrese (Anmeldung / Ummeldung)","Health insurance (Krankenversicherung)":"Siguracion shëndetësor (Krankenversicherung)","Driving licence conversion":"Konvertim i patentë shoferit","Other administrative document":"Dokument tjetër administrativ","Legal guidance / referral":"Orientim juridik dhe referim te profesionistë të autorizuar",Other:"Tjetër"}[route] ?? route)
  : locale === "de"
    ? ({"German visa procedures & embassy appointments":"Visumverfahren und Botschaftstermine","Work visa & job-search guidance":"Arbeitsvisum und Unterstützung bei der Jobsuche",Westbalkanregelung:"Westbalkanregelung","Family reunification":"Familiennachzug","Student visa":"Studienvisum","Housing guidance in Germany":"Orientierung zur Wohnungssuche","Document preparation":"Dokumentenvorbereitung","Application & emigration consultation":"Beratung zu Antrag und Auswanderung","Residence permits & lawful stay":"Aufenthaltstitel und rechtmäßiger Aufenthalt","German tax return assistance":"Deutsche Steuererklärung (Steuererklärung)","German work visa (pre-approval)":"Arbeitsvisum für Deutschland (Vorabzustimmung)","Kindergeld application":"Kindergeld","Kinderzuschlag application":"Kinderzuschlag","Elterngeld application":"Elterngeld","Wohngeld application":"Wohngeld","Address registration (Anmeldung / Ummeldung)":"Adressmeldung (Anmeldung / Ummeldung)","Health insurance (Krankenversicherung)":"Krankenversicherung","Driving licence conversion":"Umschreibung des Führerscheins","Other administrative document":"Sonstige Verwaltungsunterlagen","Legal guidance / referral":"Rechtliche Orientierung und Vermittlung an befugte Fachleute",Other:"Sonstiges"}[route] ?? route)
    : route;

export default function ApplicationForm({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const router = useRouter();
  const sq = locale === "sq";
  const de = locale === "de";
  const [step, setStep] = useState(0);
  const [visa, setVisa] = useState("");
  const needsPassport = passportRequiredRoutes.has(visa);
  const [purpose, setPurpose] = useState("");
  const [passport, setPassport] = useState<File | null>(null);
  const [applicationId, setApplicationId] = useState("");
  const [pendingReference, setPendingReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const words = {
    title: sq ? "Krijo aplikim të ri" : de ? "Neuen Antrag erstellen" : "Start a new application",
    sub: sq ? "Përgatitni aplikimin tuaj në disa hapa të thjeshtë." : de ? "Bereiten Sie Ihren Antrag in wenigen Schritten vor." : "Prepare your application in a few straightforward steps.",
    steps: sq ? ["Shërbimi", "Nevoja juaj", "Dokumenti", "Kontrolli"] : de ? ["Leistung", "Ihr Anliegen", "Dokument", "Prüfen"] : ["Service", "Your needs", "Document", "Review"],
    category: sq ? "Zgjidhni shërbimin ose kategorinë e vizës" : de ? "Leistung oder Visumkategorie auswählen" : "Choose a service or visa category",
    purpose: sq ? "Na tregoni shkurt çfarë ndihme ju nevojitet." : de ? "Beschreiben Sie kurz, wobei Sie Unterstützung benötigen." : "Briefly tell us what support you need.",
    why: sq ? "Kjo na ndihmon të kuptojmë situatën tuaj para konsultimit." : de ? "So können wir Ihr Anliegen vor der Beratung besser verstehen." : "This helps us understand your situation before a consultation.",
    passportLabel: sq ? "Ngarkoni foton e faqes së identitetit në pasaportë" : de ? "Foto der Identitätsseite Ihres Reisepasses hochladen" : "Upload a photo of your passport identity page",
    passportHelp: sq ? "Përdorni një foto të qartë me ngjyra. JPG ose PNG, maksimumi 12 MB. Dokumenti shihet vetëm nga stafi i autorizuar." : de ? "Verwenden Sie ein klares Farbfoto. JPG oder PNG, maximal 12 MB. Nur autorisiertes Personal kann das Dokument sehen." : "Use a clear, color photo. JPG or PNG, up to 12 MB. Only authorized staff can view it.",
    noPassport: sq ? "Për këtë shërbim nuk kërkohet foto pasaporte. Pas shqyrtimit të kërkesës, do t'ju tregojmë cilat dokumente nevojiten." : de ? "Für diese Leistung ist kein Passfoto erforderlich. Nach Prüfung Ihrer Anfrage teilen wir Ihnen mit, welche Unterlagen benötigt werden." : "A passport photo isn’t needed for this service. After reviewing your request, we’ll let you know which documents are required.",
    passportMissing: sq ? "Ngarkoni foton e pasaportës për të vazhduar." : de ? "Laden Sie das Passfoto hoch, um fortzufahren." : "Upload a passport photo to continue.",
    passportInvalid: sq ? "Zgjidhni një imazh JPG ose PNG deri në 12 MB." : de ? "Wählen Sie ein JPG- oder PNG-Bild bis 12 MB." : "Choose a JPG or PNG image up to 12 MB.",
    next: sq ? "Vazhdo" : de ? "Weiter" : "Continue",
    back: sq ? "Prapa" : de ? "Zurück" : "Back",
    send: sq ? "Dërgo aplikimin" : de ? "Antrag absenden" : "Submit application",
    check: sq ? "Kontrolloni të dhënat" : de ? "Angaben prüfen" : "Review your details",
    confirm: sq ? "Konfirmoj që të dhënat janë të sakta dhe pajtohem që Westbal ta ruajë foton e pasaportës vetëm për konsultimin tim." : de ? "Ich bestätige die Richtigkeit meiner Angaben und stimme zu, dass Westbal mein Passfoto ausschließlich für die Beratung speichert." : "I confirm my information is accurate and consent to Westbal storing my passport photo only for my consultation.",
    confirmRequest: sq ? "Konfirmoj që të dhënat janë të sakta dhe pajtohem që Westbal t'i përdorë për t'iu përgjigjur kërkesës sime." : de ? "Ich bestätige die Richtigkeit meiner Angaben und stimme der Verwendung zur Beantwortung meiner Anfrage zu." : "I confirm my information is accurate and consent to Westbal using it to respond to my request.",
    success: sq ? "Aplikimi u dërgua" : de ? "Antrag eingereicht" : "Application submitted",
    successText: sq ? "Aplikimi juaj është regjistruar. Përditësimet nga Westbal do t'i gjeni në portal." : de ? "Ihr Antrag wurde registriert. Aktualisierungen von Westbal finden Sie im Portal." : "Your application is recorded. You can follow Westbal updates in the client portal.",
    track: sq ? "Shihni aplikimet" : de ? "Anträge ansehen" : "View application tracking",
    uploadFailed: sq ? "Aplikimi u regjistrua, por fotoja nuk u ngarkua. Provoni përsëri." : de ? "Der Antrag wurde gespeichert, aber das Passfoto konnte nicht hochgeladen werden. Bitte erneut versuchen." : "Your application was saved, but the passport photo did not upload. Please try again.",
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === 0 && !visa) {
      setError(sq ? "Zgjidhni një kategori për të vazhduar." : de ? "Wählen Sie eine Kategorie aus." : "Select a category to continue.");
      return;
    }
    if (step === 1 && purpose.trim().length < 5) {
      setError(sq ? "Shtoni pak më shumë hollësi." : de ? "Bitte ergänzen Sie weitere Angaben." : "Please add a little more detail.");
      return;
    }
    if (step === 2 && needsPassport) {
      if (!passport) { setError(words.passportMissing); return; }
      if (!new Set(["image/jpeg", "image/png"]).has(passport.type) || passport.size > 12 * 1024 * 1024) { setError(words.passportInvalid); return; }
    }
    if (step === 3 && needsPassport && (!passport || !new Set(["image/jpeg", "image/png"]).has(passport.type) || passport.size > 12 * 1024 * 1024)) {
      setError(passport ? words.passportInvalid : words.passportMissing);
      return;
    }
    if (step < 2) {
      setError("");
      setStep(step + 1);
      return;
    }
    if (step === 2) {
      setError("");
      setStep(3);
      return;
    }
    if (!confirmed) {
      setError(sq ? "Konfirmoni të dhënat para dërgimit." : de ? "Bitte bestätigen Sie Ihre Angaben." : "Confirm your details before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      let currentApplicationId = applicationId;
      let currentReference = pendingReference;
      if (!currentApplicationId) {
        const result = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visaCategory: visa, purpose }),
        });
        const body = await result.json();
        if (!result.ok) {
          setError(body.error ?? "Could not save application.");
          return;
        }
        currentApplicationId = body.application?.id;
        currentReference = body.application?.reference || "Submitted";
        if (!currentApplicationId) { setError("Could not confirm the application record. Please contact Westbal before submitting again."); return; }
        setApplicationId(currentApplicationId);
        setPendingReference(currentReference);
      }

      if (needsPassport) {
        if (!passport) { setError(words.passportMissing); return; }
        const upload = new FormData();
        upload.set("file", new File([passport], `PASSPORT PHOTO — ${passport.name}`, { type: passport.type }));
        upload.set("applicationId", currentApplicationId);
        const uploaded = await fetch("/api/documents", { method: "POST", body: upload });
        const uploadBody = await uploaded.json();
        if (!uploaded.ok) { setError(`${words.uploadFailed} ${uploadBody.error ?? ""}`); return; }
      }
      setReference(currentReference);
      router.refresh();
    } catch {
      setError(sq ? "Nuk u lidhëm me shërbimin. Provoni përsëri." : de ? "Der Dienst ist nicht erreichbar. Bitte versuchen Sie es erneut." : "Could not reach the service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (reference) return <div className="application-success" role="status"><span className="application-success-icon"><CircleCheck size={22}/></span><h3>{words.success}</h3><p>{words.successText}</p><span className="application-reference">{reference}</span><p><Link className="text-link" href="/portal#applications">{words.track}<ArrowRight size={15}/></Link></p></div>;

  return <section className="application-builder">
    <div className="application-builder-head"><span className="builder-icon"><ClipboardCheck size={20}/></span><div><h3>{words.title}</h3><p>{words.sub}</p></div></div>
    <div className="builder-steps" aria-label={`${words.steps[step]} · ${step + 1} of 4`}>{words.steps.map((label, i) => <div className={`builder-step ${i === step ? "current" : ""} ${i < step ? "done" : ""}`} key={label}><span>{i < step ? <Check size={14}/> : `0${i + 1}`}</span><b>{label}</b></div>)}</div>
    <form onSubmit={submit} className="builder-form">
      {step === 0 && <div><label className="builder-label">{words.category}</label><div className="route-options">{routes.map(route => <label className={`route-option ${visa === route ? "chosen" : ""}`} key={route}><input type="radio" name="visaCategory" checked={visa === route} onChange={() => setVisa(route)}/><span className="route-radio"/><span>{routeLabel(route, locale)}</span></label>)}</div></div>}
      {step === 1 && <div className="field builder-field"><label>{words.purpose}</label><p>{words.why}</p><textarea value={purpose} onChange={e => setPurpose(e.target.value)} maxLength={1500} rows={6} placeholder={sq ? "Për shembull: dua të punoj në Gjermani…" : de ? "Zum Beispiel: Ich möchte in Deutschland arbeiten…" : "For example: I am planning to work in Germany…"}/><small>{purpose.length}/1500</small></div>}
      {step === 2 && (needsPassport ? <div className="passport-upload-card"><label className="builder-label" htmlFor="passport-photo">{words.passportLabel} <span aria-hidden="true">*</span></label><p>{words.passportHelp}</p><input id="passport-photo" type="file" accept="image/jpeg,image/png" onChange={e => setPassport(e.target.files?.[0] ?? null)} aria-describedby="passport-photo-help"/><small id="passport-photo-help">{passport ? passport.name : (sq ? "Nuk është zgjedhur asnjë foto." : de ? "Kein Foto ausgewählt." : "No photo selected.")}</small></div> : <div className="passport-upload-card"><p>{words.noPassport}</p></div>)}
      {step === 3 && <><div className="review-card"><div className="review-icon"><Check size={18}/></div><div><small>{words.check}</small><h4>{routeLabel(visa, locale)}</h4><p>{purpose}</p>{needsPassport && <p className="review-passport">{sq ? "Foto e pasaportës:" : de ? "Passfoto:" : "Passport photo:"} {passport?.name}</p>}</div></div>{applicationId && needsPassport && <div className="passport-upload-card passport-retry"><label className="builder-label" htmlFor="passport-photo-retry">{words.passportLabel}</label><input id="passport-photo-retry" type="file" accept="image/jpeg,image/png" onChange={e => setPassport(e.target.files?.[0] ?? null)}/></div>}<label className="consent"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>{needsPassport ? words.confirm : words.confirmRequest}</label></>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="builder-actions">{step > 0 && !applicationId && <button className="builder-back" type="button" onClick={() => { setError(""); setStep(step - 1); }}><ArrowLeft size={15}/>{words.back}</button>}<button className="button" disabled={busy}>{step === 3 ? (busy ? (sq ? "Duke dërguar…" : de ? "Wird gesendet…" : "Sending…") : words.send) : <>{words.next}<ArrowRight size={16}/></>}</button></div>
      <p className="builder-legal">{t.official}</p>
    </form>
  </section>;
}
