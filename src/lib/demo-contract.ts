type ContractOptions = {
  locale: "sq" | "en" | "de";
  signerName: string;
  service: string;
  request: string;
  signature: string;
};

function wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/);
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      context.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else line = candidate;
  }
  if (line) {
    context.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function pdfFromJpeg(dataUrl: string): Blob {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const jpeg = Uint8Array.from(binary, character => character.charCodeAt(0));
  const encoder = new TextEncoder();
  const objects: Uint8Array[] = [
    encoder.encode("<< /Type /Catalog /Pages 2 0 R >>"),
    encoder.encode("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    encoder.encode("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>"),
    new Uint8Array(),
    encoder.encode(""),
  ];
  const imageHeader = encoder.encode(`<< /Type /XObject /Subtype /Image /Width 1275 /Height 1800 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  const imageFooter = encoder.encode("\nendstream");
  objects[3] = new Uint8Array(imageHeader.length + jpeg.length + imageFooter.length);
  objects[3].set(imageHeader, 0);
  objects[3].set(jpeg, imageHeader.length);
  objects[3].set(imageFooter, imageHeader.length + jpeg.length);
  const pageContent = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ";
  objects[4] = encoder.encode(`<< /Length ${encoder.encode(pageContent).length} >>\nstream\n${pageContent}\nendstream`);

  const chunks: Uint8Array[] = [encoder.encode("%PDF-1.4\n")];
  const offsets = [0];
  let length = chunks[0].length;
  objects.forEach((object, index) => {
    offsets.push(length);
    const prefix = encoder.encode(`${index + 1} 0 obj\n`);
    const suffix = encoder.encode("\nendobj\n");
    chunks.push(prefix, object, suffix);
    length += prefix.length + object.length + suffix.length;
  });
  const xrefOffset = length;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) xref += `${String(offset).padStart(10, "0")} 00000 n \n`;
  const trailer = encoder.encode(`${xref}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  chunks.push(trailer);
  const pdfBuffer = new ArrayBuffer(chunks.reduce((total, chunk) => total + chunk.length, 0));
  const pdfBytes = new Uint8Array(pdfBuffer);
  let cursor = 0;
  for (const chunk of chunks) {
    pdfBytes.set(chunk, cursor);
    cursor += chunk.length;
  }
  return new Blob([pdfBuffer], { type: "application/pdf" });
}

export async function createDemoContractPdf({ locale, signerName, service, request, signature }: ContractOptions) {
  const content = {
    sq: {
      title: "KONTRATË DEMO PËR SHËRBIM",
      warning: "DEMO — NUK ËSHTË KONTRATË LIGJORE DHE NUK KRIJON DETYRIME",
      client: "KLIENTI",
      provider: "OFRUESI I SHËRBIMIT",
      scope: "SHËRBIMI I KËRKUAR",
      request: "PËRSHKRIMI I KLIENTIT",
      terms: "KUSHTET E DEMONSTRIMIT",
      clauses: [
        "Westbal Consulting do të ofrojë udhëzim administrativ dhe ndihmë për organizimin e dokumenteve që lidhen me shërbimin e zgjedhur.",
        "Vendimet për viza, përfitime dhe kërkesa të tjera merren nga autoritetet përkatëse. Westbal nuk garanton miratim, rezultat ose afat.",
        "Klienti konfirmon se do të japë informacione të sakta dhe dokumente të plota, si dhe do të njoftojë për ndryshimet që ndikojnë kërkesën.",
        "Çdo fushëveprim përfundimtar, tarifë ose afat shërbimi duhet të bihet dakord veçmas me shkrim para fillimit të një shërbimi me pagesë.",
        "Ky dokument është vetëm demonstrim i nënshkrimit dhe i rrjedhës së aplikimit; nuk krijon marrëdhënie juridike ose detyrim financiar.",
      ],
      signature: "NËNSHKRIMI DEMO I KLIENTIT",
      date: "DATA",
      signedAs: "Emri i plotë i nënshkruesit",
      footer: "Dokument demonstrues — kërkon shqyrtim juridik para përdorimit si kontratë reale.",
    },
    en: {
      title: "DEMO SERVICE AGREEMENT",
      warning: "DEMO — NOT A LEGAL CONTRACT; CREATES NO OBLIGATIONS",
      client: "CLIENT",
      provider: "SERVICE PROVIDER",
      scope: "REQUESTED SERVICE",
      request: "CLIENT REQUEST DETAILS",
      terms: "DEMO TERMS",
      clauses: [
        "Westbal Consulting will provide administrative guidance and document-organization support related to the selected service.",
        "Authorities decide visa, benefit, and other applications independently. Westbal does not guarantee approval, outcomes, or timelines.",
        "The client confirms they will provide accurate information and complete documents, and notify Westbal of relevant changes.",
        "Any final scope, fees, or service timeline must be agreed separately in writing before a paid service begins.",
        "This document demonstrates the application and signature flow only; it creates no legal relationship or financial obligation.",
      ],
      signature: "CLIENT DEMO SIGNATURE",
      date: "DATE",
      signedAs: "Signer’s full name",
      footer: "Demo document — requires legal review before use as a real service contract.",
    },
    de: {
      title: "DEMO-DIENSTLEISTUNGSVEREINBARUNG",
      warning: "DEMO — KEIN RECHTSVERTRAG; BEGRÜNDET KEINE PFLICHTEN",
      client: "KUNDE",
      provider: "DIENSTLEISTER",
      scope: "ANGEFRAGTE LEISTUNG",
      request: "ANGABEN DES KUNDEN",
      terms: "DEMO-BEDINGUNGEN",
      clauses: [
        "Westbal Consulting bietet administrative Orientierung und Unterstützung bei der Ordnung von Unterlagen zur ausgewählten Leistung.",
        "Behörden entscheiden eigenständig über Visa, Leistungen und andere Anträge. Westbal garantiert weder Genehmigung noch Ergebnis oder Frist.",
        "Der Kunde bestätigt, richtige Angaben und vollständige Unterlagen bereitzustellen und relevante Änderungen mitzuteilen.",
        "Leistungsumfang, Gebühren und Zeitplan müssen vor Beginn einer kostenpflichtigen Leistung gesondert schriftlich vereinbart werden.",
        "Dieses Dokument demonstriert nur den Antrags- und Signaturablauf; es begründet weder ein Rechtsverhältnis noch eine Zahlungspflicht.",
      ],
      signature: "DEMO-UNTERSCHRIFT DES KUNDEN",
      date: "DATUM",
      signedAs: "Vollständiger Name des Unterzeichners",
      footer: "Demodokument — vor einer Nutzung als echter Dienstleistungsvertrag rechtlich prüfen lassen.",
    },
  }[locale];

  const canvas = document.createElement("canvas");
  canvas.width = 1275;
  canvas.height = 1800;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create contract document.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#102a43";
  context.font = "700 28px Arial, sans-serif";
  context.fillText("WESTBAL CONSULTING", 105, 105);
  context.strokeStyle = "#d6ad60";
  context.lineWidth = 4;
  context.beginPath(); context.moveTo(105, 132); context.lineTo(1170, 132); context.stroke();
  context.font = "700 42px Arial, sans-serif";
  context.fillText(content.title, 105, 210, 1060);
  context.fillStyle = "#fff4ed";
  context.fillRect(105, 252, 1065, 84);
  context.fillStyle = "#9a4439";
  context.font = "700 24px Arial, sans-serif";
  context.fillText(content.warning, 128, 304, 1020);

  context.fillStyle = "#8a96a3";
  context.font = "700 20px Arial, sans-serif";
  context.fillText(content.client, 105, 398);
  context.fillText(content.provider, 660, 398);
  context.fillStyle = "#102a43";
  context.font = "600 30px Arial, sans-serif";
  context.fillText(signerName, 105, 444, 490);
  context.fillText("Westbal Consulting", 660, 444);
  context.strokeStyle = "#e4e9ee";
  context.lineWidth = 2;
  context.beginPath(); context.moveTo(105, 475); context.lineTo(1170, 475); context.stroke();

  context.fillStyle = "#8a96a3";
  context.font = "700 20px Arial, sans-serif";
  context.fillText(content.scope, 105, 532);
  context.fillStyle = "#102a43";
  context.font = "600 27px Arial, sans-serif";
  let y = wrapText(context, service, 105, 573, 1065, 37);
  context.fillStyle = "#8a96a3";
  context.font = "700 20px Arial, sans-serif";
  context.fillText(content.request, 105, y + 22);
  context.fillStyle = "#43556a";
  context.font = "24px Arial, sans-serif";
  const conciseRequest = request.trim().length > 340 ? `${request.trim().slice(0, 337)}…` : request.trim();
  y = wrapText(context, conciseRequest, 105, y + 63, 1065, 35);

  context.fillStyle = "#102a43";
  context.font = "700 28px Arial, sans-serif";
  context.fillText(content.terms, 105, y + 30);
  y += 80;
  context.fillStyle = "#43556a";
  context.font = "22px Arial, sans-serif";
  for (const clause of content.clauses) {
    context.fillStyle = "#d6ad60";
    context.beginPath(); context.arc(115, y - 7, 5, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#43556a";
    y = wrapText(context, clause, 138, y, 1025, 31) + 15;
  }

  const signatureTop = Math.max(1370, y + 20);
  context.strokeStyle = "#e4e9ee";
  context.beginPath(); context.moveTo(105, signatureTop); context.lineTo(1170, signatureTop); context.stroke();
  context.fillStyle = "#8a96a3";
  context.font = "700 20px Arial, sans-serif";
  context.fillText(content.signature, 105, signatureTop + 42);
  context.strokeStyle = "#cbd4dd";
  context.lineWidth = 2;
  context.strokeRect(105, signatureTop + 60, 510, 150);
  const signatureImage = new Image();
  await new Promise<void>((resolve, reject) => { signatureImage.onload = () => resolve(); signatureImage.onerror = () => reject(new Error("Could not prepare the signature.")); signatureImage.src = signature; });
  context.drawImage(signatureImage, 120, signatureTop + 72, 480, 125);
  context.fillStyle = "#102a43";
  context.font = "600 23px Arial, sans-serif";
  context.fillText(signerName, 105, signatureTop + 246, 510);
  context.fillStyle = "#8a96a3";
  context.font = "700 18px Arial, sans-serif";
  context.fillText(content.signedAs, 105, signatureTop + 274);
  context.fillText(`${content.date}: ${new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date())}`, 660, signatureTop + 246);
  context.fillStyle = "#9a4439";
  context.font = "700 17px Arial, sans-serif";
  context.fillText(content.footer, 105, 1730, 1065);

  return pdfFromJpeg(canvas.toDataURL("image/jpeg", 0.93));
}
