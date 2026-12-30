/** Writes public/sample-transcript.pdf: an invented transcript in the university's layout. */
import { writeFileSync } from "node:fs";

const lines = [
  "Datenblatt (erfundenes Beispiel)",
  "Lena Beispiel",
  "Pflichtbereich: Zugelassen",
  "Betriebswirtschaftslehre",
  "BWL 01 - Willkommen zur Betriebswirtschaftslehre! Grundlegende Theorien & ihre praktische Anwendung",
  "12,0 2,0",
  "WiSe25/26 Grundlegende Theorien der Betriebswirtschaftslehre 9,0 2,0 B",
  "WiSe25/26 You're the CEO NOW: Zum ersten Mal ein Unternehmen führen 3,0 2,0 B",
  "BWL 02 - Grundlagen des Rechnungswesens",
  "6,0 2,3",
  "SoSe26 Rechnungswesen 6,0 2,3 B",
  "BWL 03 - Marketing Management",
  "6,0 1,7",
  "SoSe26 Marketing Management 6,0 1,7 A",
  "Volkswirtschaftslehre & Recht",
  "R 01 - Recht für Ökonomen",
  "6,0 2,0",
  "SoSe26 Privatrecht 6,0 2,0 B",
  "VWL 01 - Einführung in die VWL & Mikroökonomik",
  "9,0 2,3",
  "WiSe25/26 Einführung in die VWL 3,0 2,3 B",
  "WiSe25/26 Grundlagen der Mikroökonomik 6,0 2,3 B",
  "Quantitative Methoden",
  "QM 01 - Analysis für Wirtschaftswissenschaften",
  "6,0 2,7",
  "WiSe25/26 Analysis für WIWI 6,0 2,7 B",
  "QM 02 - Data Science 1",
  "SoSe26 Data Science 1 6,0 5,0",
  "Schlüsselqualifikationen",
  "SK - Schlüsselqualifikation",
  "WiSe25/26 Wirtschafts- und Unternehmensethik 3,0 1,7 A",
  "SoSe26 Praktikum 6,0 Bestanden",
  "Bisher erreichte Leistungspunkte* 45 / 180",
  "Vorläufige Durchschnittsnote** 2,1",
];

const escape = (s) => s.replace(/[\\()]/g, "\\$&");
const content = `BT /F1 10 Tf 15 TL 50 790 Td ${lines.map((l) => `(${escape(l)}) Tj T*`).join("\n")} ET`;
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
];

let pdf = "%PDF-1.4\n";
const offsets = objects.map((body, i) => {
  const at = Buffer.byteLength(pdf, "latin1");
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  return at;
});
const xref = Buffer.byteLength(pdf, "latin1");
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
writeFileSync(new URL("../public/sample-transcript.pdf", import.meta.url), Buffer.from(pdf, "latin1"));
