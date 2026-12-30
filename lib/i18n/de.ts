import type { Finding } from "../domain/audit";
import type { Pack } from "../domain/pack";
import { partsOf } from "../domain/semester";
import type { SemesterId, Term } from "../domain/types";

const short = (year: number) => String(year % 100).padStart(2, "0");
const num = (v: number) => v.toLocaleString("de-DE");
const list = new Intl.ListFormat("de", { type: "conjunction" });
const semester = (id: SemesterId) => {
  const { year, term } = partsOf(id);
  return term === "summer" ? `SoSe ${short(year)}` : `WiSe ${short(year)}/${short(year + 1)}`;
};
const days = (n: number) => (n === 1 ? "1 Tag" : `${n} Tage`);
const inDays = (n: number) => (n === 1 ? "in 1 Tag" : `in ${n} Tagen`);

export const de = {
  locale: "de-DE",
  semester,
  percentSpace: "\u00a0",
  term: (term: Term | "both" | undefined): string =>
    term === "both" ? "jedes Semester" : term === "winter" ? "Wintersemester" : term === "summer" ? "Sommersemester" : "nicht festgelegt",
  credits: (n: number) => `${num(n)} ECTS`,

  nav: {
    label: "Hauptnavigation",
    skip: "Zum Inhalt",
    overview: "Übersicht",
    plan: "Semesterplan",
    check: "Abschluss-Check",
    simulation: "Simulation",
    modules: "Module",
    dates: "Termine",
    start: "Erstes Semester",
    program: "Studiengang wechseln",
    language: "Sprache",
  },

  home: {
    open: "App öffnen",
    title: "Geht dein Studium noch auf?",
    demoLead: (name: string, module: string) =>
      `${name} ist durch ${module} gefallen. Finde ein Semester für den nächsten Versuch.`,
    ownLead: (program: string) => `Dein Plan für ${program}.`,
    rulesTitle: "Was der Plan bei jedem Zug prüft",
    rules: [
      ["Reihenfolge", "Baut ein Modul auf einem anderen auf, sagt dir der Plan, wenn die Reihenfolge nicht stimmt."],
      ["Belastung", "Alles über der vorgesehenen Menge ragt sichtbar über die Linie."],
      ["Angebot", "Viele Vorlesungen laufen nur im Winter oder nur im Sommer. Für den Zweitversuch reicht die Klausur."],
      ["Endnote", "Gewichtet wie im Modulhandbuch, nicht einfach nach ECTS."],
    ],
    anyTitle: "Dein Studiengang fehlt? Bring ihn mit.",
    anyText:
      "BWL in Münster und Informatik in Heidelberg sind die ersten Beispiele. Ein Studiengang ist eine einzige Datei mit Modulen, Bereichen und Regeln. Notenstatistik und Fristen kommen dazu, wenn es sie gibt.",
    anyAction: "Studiengang hinzufügen",
    note: (modules: number, program: string) =>
      `Gerade geöffnet: ${program} mit ${modules} Modulen. Was du einträgst, bleibt in deinem Browser. StudyPlanner ist ein freies Projekt und kein Angebot einer Hochschule. Verbindlich ist immer deine Prüfungsordnung.`,
    source: "Quellcode auf GitHub",
  },

  steps: [
    ["Uni und Studiengang nennen", "Mehr brauchst du nicht. Hast du Modulhandbuch oder Notenstatistik schon als PDF, leg sie bereit."],
    ["Von einer KI umwandeln lassen", "Kopiere die Anleitung in ChatGPT, Claude oder ein anderes Modell. Häng deine PDFs an, oder lass die KI selbst danach suchen."],
    ["Datei hier öffnen", "StudyPlanner prüft das Ergebnis und nennt jede Stelle, die nicht aufgeht."],
  ],

  programs: {
    title: "Studiengang",
    lead: "Alles, was die App über Module und Regeln weiß, kommt aus dem Paket deines Studiengangs.",
    available: "Verfügbar",
    own: "Von dir hinzugefügt",
    active: "In Benutzung",
    open: "Öffnen",
    remove: "Entfernen",
    removeConfirm: (name: string) => `${name} und deinen Plan dazu löschen?`,
    addTitle: "Studiengang hinzufügen",
    university: "Universität oder Hochschule",
    universityExample: "z. B. Universität Leipzig",
    degree: "Studiengang",
    degreeExample: "z. B. B.Sc. Psychologie",
    intro: (university: string, degree: string) =>
      [
        degree && `Ich studiere: ${degree}`,
        university && `Meine Hochschule: ${university}`,
        "Sprich Deutsch mit mir. Wenn ich kein Modulhandbuch angehängt habe, such bitte danach.",
      ]
        .filter(Boolean)
        .join("\n"),
    nothing: "In diesem Text steht keine Studiengang-Datei",
    cut: "Die Antwort der KI ist mittendrin abgebrochen",
    cutHint: "Schreib der KI: „Gib mir die ganze Datei noch einmal, am besten zum Herunterladen.“",
    opened: (name: string) => `${name} ist geöffnet`,
    copy: "Anleitung kopieren",
    copied: "Anleitung kopiert",
    copyFailed: "Kopieren hat nicht geklappt. Du findest die Anleitung hier:",
    copyLink: "Anleitung öffnen",
    choose: "Datei auswählen",
    drop: "oder hierher ziehen",
    paste: "Text einfügen",
    pasteLabel: "Inhalt der Datei",
    check: "Prüfen und öffnen",
    checking: "Wird geprüft …",
    errors: (n: number) => (n === 1 ? "Eine Stelle geht noch nicht auf" : `${n} Stellen gehen noch nicht auf`),
    errorsHint: "Schick die Liste an deine KI. Sie kann damit genau diese Stellen korrigieren.",
    copyErrors: "Fehlerliste kopieren",
    copiedErrors: "Fehlerliste kopiert",
    full: "Im Browser ist kein Platz mehr für dieses Paket. Entferne ein anderes.",
    privacy: "Die Datei bleibt in deinem Browser. Was du einer KI schickst, geht an deren Anbieter. Lade dort keinen Leistungsnachweis hoch.",
    share: "Paket für alle beitragen",
    checked: "Prüfe die wichtigsten Angaben gegen dein Handbuch. Die App erkennt Widersprüche, aber keine falsch abgeschriebene Zahl.",
  },

  begin: {
    title: "Eigenen Plan anlegen",
    demo: (name: string) => `Du siehst gerade den Plan von ${name}, einer erfundenen Person.`,
    start: "Studienbeginn",
    prefill: "Offiziellen Studienverlauf eintragen",
    prefillHint: "Vergangene Semester gelten als bestanden. Noten trägst du danach ein.",
    none: "Für diesen Studienbeginn enthält das Paket keinen Studienverlauf. Du startest mit leeren Semestern.",
    action: "Plan anlegen",
    replaces: "Dein bisheriger Plan für diesen Studiengang wird ersetzt.",
    replacesConfirm: "Deinen bisherigen Plan für diesen Studiengang ersetzen? Du kannst das im Semesterplan rückgängig machen.",
    toDemo: (name: string) => `Zurück zum Beispielplan von ${name}`,
    toDemoConfirm: "Deinen eigenen Plan für diesen Studiengang löschen und das Beispiel öffnen?",
  },

  overview: {
    hello: (name: string) => `Hallo ${name}`,
    status: (semesterLabel: string, program: string, day: string, demo: boolean) =>
      `${semesterLabel}, ${program}. ${demo ? "Demo-Stand" : "Heute"}: ${day}.`,
    progress: (earned: number, total: number) => `${num(earned)} von ${num(total)} ECTS bestanden`,
    average: (grade: string) => `Schnitt ${grade}`,
    ofRequired: (n: number, required: number) => `${num(n)} von ${num(required)}`,
    now: "Dieses Semester",
    nothing: "Für dieses Semester ist nichts geplant.",
    failShare: (percent: string) => `${percent} fallen durch`,
    noStatistics: "keine Statistik",
    plan: "Dein Plan",
    openPlan: "Semesterplan öffnen",
    next: "Nächste Fristen",
    left: (n: number, day: string) => (n === 0 ? `endet heute` : `noch ${days(n)}, bis ${day}`),
    ahead: (n: number, day: string) => `${inDays(n)}, ab ${day}`,
  },

  plan: {
    title: "Semesterplan",
    undo: "Rückgängig",
    print: "Drucken",
    resetDemo: "Demo zurücksetzen",
    demoBadge: (name: string) => `Demo: ${name} ist erfunden.`,
    ownPlan: "Eigenen Plan anlegen",
    line: (n: number) => `${num(n)} ECTS empfohlen`,
    load: (n: number, norm: number) => `${num(n)} von ${num(norm)}`,
    now: "jetzt",
    empty: "Modul hierher ziehen",
    addSemester: "Semester anhängen",
    removeSemester: (s: string) => `${s} entfernen`,
    shades: "Kräftig ist bestanden, hell ist geplant.",
    failed: "nicht bestanden",
    passed: "bestanden",
    hint: "Hinweis",
    retakes: "Nachzuholen",
    retakesHint: "Zieh den nächsten Versuch in ein Semester.",
    add: "Module hinzufügen",
    search: "Module durchsuchen",
    searchPlaceholder: "Name oder Kürzel",
    addTo: "Einplanen im …",
    addToLabel: (m: string) => `${m} einplanen`,
    past: "Schon bestanden im …",
    passRate: (percent: string) => `${percent} bestehen`,
    noMatch: "Kein freies Modul passt zu dieser Suche.",
    more: (n: number) => `${n} weitere. Grenze die Suche ein.`,
    findings: "Prüfung des Plans",
    done: "Dein Plan geht auf",
    doneText: (total: number, s: string) => `${num(total)} ECTS, Abschluss im ${s}.`,
    missing: (n: number) => `Es fehlen noch ${num(n)} ECTS`,
    almost: "Fast geschafft",
    noConflict: (total: number) => `Keine Konflikte. Füge Module hinzu, bis ${num(total)} ECTS erreicht sind.`,
    details: (m: string) => `Details zu ${m}`,
    close: "Details schließen",
    facts: (area: string, credits: number, percent: string | null) =>
      `${area}, ${num(credits)} ECTS, ${percent ? `${percent} der Endnote` : "unbenotet"}`,
    statistics: (percent: string, n: number, since: string) => `${percent} von ${num(n)} Teilnahmen seit ${since} nicht bestanden.`,
    result: "Ergebnis",
    open: "Noch offen",
    passedWith: (g: string) => `Bestanden mit ${g}`,
    passedPlain: "Bestanden",
    passedNoGrade: "Bestanden ohne Note",
    failedOption: "Nicht bestanden",
    semester: "Semester",
    offered: (term: string) => `Angebot: ${term}`,
    modulePage: "Modulseite öffnen",
    remove: "Aus dem Plan entfernen",
    instructions: "Leertaste zum Aufnehmen, Pfeiltasten zum Wechseln des Semesters, Leertaste zum Ablegen, Escape zum Abbrechen.",
    picked: (m: string) => `${m} aufgenommen.`,
    over: (m: string, s: string) => `${m} über ${s}.`,
    overNone: "Kein Semester.",
    dropped: (m: string, s: string) => `${m} liegt jetzt im ${s}.`,
    notMoved: "Nicht verschoben.",
    cancelled: "Abgebrochen.",
  },

  finding: (pack: Pack, f: Finding): [title: string, detail: string] => {
    const name = (id: string) => pack.module(id).name;
    const names = (ids: string[]) => list.format(ids.map(name));
    switch (f.kind) {
      case "retake":
        return [
          `${name(f.moduleId)} ist noch offen`,
          `Plane den nächsten Versuch ein.${f.waiting.length ? ` Darauf bauen auf: ${names(f.waiting)}.` : ""}`,
        ];
      case "overload":
        return [
          `${semester(f.semesterId)} liegt ${num(f.load - pack.perSemester)} ECTS über dem Regelplan`,
          `Vorgesehen sind ${num(pack.perSemester)} ECTS, geplant sind ${num(f.load)}. Verschiebe ein Modul in ein leichteres Semester.`,
        ];
      case "order":
        return [
          `${name(f.moduleId)} kommt zu spät`,
          `${names(f.dependents)} ${f.dependents.length > 1 ? "bauen" : "baut"} darauf auf. Das Modulhandbuch ${f.strict ? "setzt es voraus" : "empfiehlt, es vorher abzuschließen"}.`,
        ];
      case "term":
        return [
          `${name(f.moduleId)} läuft nur im ${f.term === "winter" ? "Wintersemester" : "Sommersemester"}`,
          `Im ${semester(f.semesterId)} wird das Modul laut Handbuch nicht angeboten.`,
        ];
    }
  },

  transcript: {
    action: "Leistungsnachweis einlesen",
    intro: "Dein Datenblatt wird direkt in diesem Browser gelesen. Es wird nicht hochgeladen und nicht gespeichert.",
    choose: "PDF auswählen",
    reading: "Wird gelesen …",
    sample: "Beispiel verwenden",
    close: "Schließen",
    nothing: "In dieser Datei stehen keine bekannten Module. Nimm das Datenblatt aus dem Prüfungsportal.",
    unreadable: "Die Datei lässt sich nicht lesen. Wähle ein PDF, das nicht passwortgeschützt ist.",
    found: (n: number) => `${n} Module erkannt. Dein bisheriger Plan wird ersetzt.`,
    unknown: (names: string) => `Nicht zugeordnet, bitte selbst ergänzen: ${names}.`,
    other: "Andere Datei",
    accept: "Plan übernehmen",
  },

  check: {
    title: "Abschluss-Check",
    lead: (earned: number, planned: number, total: number) =>
      `${num(earned)} ECTS bestanden, ${num(planned)} geplant, ${num(total)} nötig. Die Balken sind im selben Maßstab gezeichnet.`,
    missing: (n: number, required: number) => `${num(n)} von ${num(required)} ECTS fehlen`,
    covered: (n: number) => `${num(n)} ECTS abgedeckt`,
    bar: (earned: number, planned: number, missing: number) => `${num(earned)} ECTS bestanden, ${num(planned)} geplant, ${num(missing)} offen`,
    planned: (s: string) => `geplant ${s}`,
    passed: (g: string | null) => (g ? `bestanden, ${g}` : "bestanden"),
    edit: "Plan bearbeiten",
    limits: (n: number) => (n === 1 ? "Eine Regel prüft die App nicht" : `${n} Regeln prüft die App nicht`),
    basis: (regulation: string, day: string) => `Grundlage: ${regulation}, gelesen am ${day}.`,
  },

  simulation: {
    title: "Simulation",
    leadPlain: (g: string) =>
      `Was macht welche Note mit deinem Schnitt? Dieses Paket enthält keine Notenstatistik, deshalb beginnt jedes Modul bei ${g}.`,
    lead: "Was macht welche Note mit deinem Schnitt? Vorbelegt ist die typische Note aller, die bestanden haben.",
    reset: "Annahmen zurücksetzen",
    modules: "Offene Module",
    nothing: "Es ist nichts mehr offen. Plane Module ein, um zu simulieren.",
    gradeFor: (m: string) => `Note für ${m}`,
    expected: "Voraussichtliche Endnote",
    open: "offen",
    today: (now: string, best: string, worst: string) => [`Heute stehst du bei `, now, ` (Strich). Möglich ist noch alles zwischen ${best} und ${worst}.`],
    range: (best: string, worst: string) => `Möglich ist alles zwischen ${best} und ${worst}.`,
    ungraded: (n: number) =>
      n === 1 ? "Ein bestandenes Modul hat noch keine Note und fehlt in dieser Rechnung." : `${n} bestandene Module haben noch keine Note und fehlen in dieser Rechnung.`,
    addGrades: "Noten im Plan eintragen",
    target: "Mein Ziel",
    fixed: "Es ist nichts mehr offen, das den Schnitt ändern kann.",
    impossible: "Mit den offenen Modulen ist dieses Ziel nicht mehr erreichbar.",
    certain: "Das erreichst du mit jeder bestandenen Note.",
    needed: (g: string) => `Dafür brauchst du in den offenen Modulen im Schnitt eine ${g}.`,
  },

  modules: {
    title: "Module",
    lead: (n: number, regulation: string) => `Alle ${n} Module aus ${regulation}.`,
    leadStatistics: (from: string, to: string) => ` Durchfallquoten und Noten stammen aus den Prüfungsstatistiken ${from} bis ${to}.`,
    search: "Suche",
    area: "Bereich",
    offered: "Angebot",
    sort: "Sortierung",
    all: "Alle",
    winter: "im Winter",
    summer: "im Sommer",
    byHandbook: "wie im Handbuch",
    byFail: "niedrigste Durchfallquote",
    byGrade: "beste Durchschnittsnote",
    count: (n: number) => (n === 1 ? "1 Modul" : `${n} Module`),
    module: "Modul",
    credits: "ECTS",
    failed: "Durchgefallen",
    average: "Schnitt (bestanden)",
    noMatch: "Kein Modul passt zu diesen Filtern.",
  },

  module: {
    all: "Alle Module",
    unknown: "Dieses Modul gibt es nicht",
    unknownText: (program: string) => `Im Paket ${program} steht kein Modul unter dieser Adresse.`,
    area: "Bereich",
    size: "Umfang",
    offered: "Angebot",
    share: "Anteil an der Endnote",
    ungraded: "unbenotet",
    noChart: "Keine Prüfungsstatistik",
    noChartText: "Das Paket enthält zu diesem Modul keine Notenverteilung.",
    inPlan: "In deinem Plan",
    passedIn: (s: string) => `Bestanden im ${s}.`,
    plannedIn: (s: string) => `Eingeplant im ${s}.`,
    required: "Setzt voraus",
    recommended: "Vorher empfohlen",
    noRequired: "Das Handbuch nennt keine Module.",
    helps: "Hilft dir später bei",
    noHelps: "Kein anderes Modul baut darauf auf.",
    failedShare: (percent: string) => `${percent} sind durchgefallen`,
    participants: (failed: number, all: number, average: string | null) =>
      `${num(failed)} von ${num(all)} Teilnahmen${average ? `, Schnitt der Bestandenen ${average}` : ""}`,
    examSemester: "Prüfungssemester",
    allSemesters: "Alle Semester",
    table: "Als Tabelle",
    grade: "Note",
    count: "Anzahl",
  },

  dates: {
    title: "Termine",
    lead: (program: string, day: string, demo: boolean) => `Fristen für ${program}. Die Linie zeigt ${demo ? `den Demo-Stand, ${day}` : "heute"}.`,
    export: "In den Kalender übernehmen",
    span: (from: string, to: string) => (from === to ? from : `${from} bis ${to}`),
    over: "vorbei",
    running: (n: number) => (n === 0 ? "endet heute" : `läuft, noch ${days(n)}`),
    ahead: inDays,
    none: "Dieses Paket enthält keine Termine",
    noneText: "Schau auf die Website deines Prüfungsamts.",
    basis: (day: string) => `Stand der Daten: ${day}. Verbindlich sind die Quellen:`,
  },

  start: {
    title: "Erstes Semester",
    lead: (n: number) => `${n} Dinge, die vor und in den ersten Wochen anstehen. Hak ab, was erledigt ist.`,
    done: (n: number, all: number) => `${n} von ${all} erledigt`,
    none: "Dieses Paket enthält keine Checkliste",
    noneText: "Frag die Fachschaft, was in den ersten Wochen ansteht.",
  },

  missing: {
    title: "Diese Seite gibt es nicht",
    text: "Vielleicht hat sich die Adresse geändert.",
    action: "Zum Semesterplan",
  },
};

export type Dictionary = typeof de;
