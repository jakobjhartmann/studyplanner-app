import type { Finding } from "../domain/audit";
import type { Pack } from "../domain/pack";
import { partsOf } from "../domain/semester";
import type { Lang, SemesterId, Term } from "../domain/types";

const short = (year: number) => String(year % 100).padStart(2, "0");
const num = (v: number) => v.toLocaleString("de-DE");
const list = new Intl.ListFormat("de", { type: "conjunction" });
const semester = (id: SemesterId) => {
  const { year, term } = partsOf(id);
  return term === "summer" ? `SoSe ${short(year)}` : `WiSe ${short(year)}/${short(year + 1)}`;
};
/** The name of an area in the middle of a sentence. */
export const areaName = (pack: Pack, id: string, lang: Lang) => {
  const { name } = pack.area(id);
  return typeof name === "string" ? name : name[lang];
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
    program: "Studiengang und Unterlagen",
    language: "Sprache",
  },

  home: {
    title: "Plane dein Studium mit deinen eigenen Unterlagen",
    lead: "Lade deinen Leistungsnachweis und dein Modulhandbuch hoch. Du siehst, was du geschafft hast, was noch fehlt und ob dein Plan bis zum Abschluss aufgeht.",
    resume: "Weiter zu deinem Plan",
    example: (name: string) => `Beispielplan von ${name} ansehen`,
    exampleHint: "Eine erfundene Person im BWL-Bachelor der Uni Münster.",
    degree: "Dein Studiengang",
    progress: "Dein bisheriges Studium",
    progressFor: (degree: string) => `Für ${degree}`,
    chooseFirst: "Wähle zuerst deinen Studiengang.",
    byHand: "Ohne Leistungsnachweis anfangen",
    note: "StudyPlanner läuft auf deinem Rechner und speichert deinen Plan in diesem Browser. Verbindlich ist immer deine Prüfungsordnung.",
    source: "Quellcode auf GitHub",
  },

  programs: {
    startedFrom: (from: SemesterId | undefined, until: SemesterId | undefined) =>
      from && until
        ? `Studienbeginn ${semester(from)} bis ${semester(until)}`
        : from
          ? `Studienbeginn ab ${semester(from)}`
          : until
            ? `Studienbeginn bis ${semester(until)}`
            : "",
    remove: "Entfernen",
    removeConfirm: (name: string) => `${name} und deinen Plan dazu löschen?`,
    missing: "Anderen Studiengang hinzufügen",
    close: "Schließen",
    university: "Hochschule",
    universityExample: "z. B. Universität Leipzig",
    degree: "Studiengang",
    degreeExample: "z. B. B.Sc. Psychologie",
    files: {
      handbook: ["Modulhandbuch", "PDF, nötig"],
      regulations: ["Prüfungs- oder Studienordnung", "PDF, wenn du sie hast"],
      statistics: ["Notenstatistiken", "PDF, auch mehrere"],
    } as Record<"handbook" | "regulations" | "statistics", [string, string]>,
    addFile: "PDF auswählen",
    removeFile: (name: string) => `${name} entfernen`,
    convert: "Unterlagen lesen lassen",
    convertPrivacy:
      "Das übernimmt Claude Code auf deinem Rechner, angemeldet mit deinem eigenen Claude-Konto. Der Inhalt der PDFs geht dafür an Anthropic. Deinen Leistungsnachweis brauchst du hier nicht.",
    duration: "Rechne mit fünf Minuten, bei einem dicken Handbuch mit mehr. Danach zeigt dir die App, was sie gelesen hat.",
    stillMissing: (what: string[]) => `Es fehlt noch: ${list.format(what)}.`,
    wrongType: (name: string) => `${name} hat das falsche Format.`,
    needsClaude: "Zum Lesen braucht StudyPlanner Claude Code auf diesem Rechner. Installiere es, melde dich mit deinem Claude-Konto an und lade diese Seite neu.",
    oldClaude: "Dein Claude Code ist zu alt für StudyPlanner. Gib im Terminal „claude update“ ein und lade diese Seite neu.",
    getClaude: "Claude Code installieren",
    stage: {
      extract: "Text wird aus den PDFs geholt",
      read: "Unterlagen werden gelesen",
      write: "Module werden eingetragen",
      check: "Ergebnis wird geprüft",
    },
    pages: (n: number) => `${num(n)} Seiten`,
    elapsed: (minutes: number) => (minutes < 1 ? "gerade gestartet" : minutes === 1 ? "seit 1 Minute" : `seit ${minutes} Minuten`),
    keepOpen: "Du kannst diese Seite verlassen und später zurückkommen. Das Fenster, in dem StudyPlanner läuft, muss offen bleiben.",
    stop: "Abbrechen",
    failed: {
      unreadable: "Diese Datei lässt sich nicht lesen. Ist sie passwortgeschützt oder nur ein Scan?",
      claude: "Claude Code ist nicht fertig geworden.",
      invalid: "Das Ergebnis enthält noch Widersprüche.",
      cancelled: "Abgebrochen.",
      busy: "Es läuft schon ein Durchgang. Warte, bis er fertig ist.",
      files: "Bitte höchstens 8 PDFs mit zusammen 60 MB.",
      pdf: "Eine der Dateien ist kein PDF.",
      local: "Öffne StudyPlanner über http://localhost, dann klappt das Hochladen.",
      lost: "StudyPlanner wurde neu gestartet, deshalb ist dieser Durchgang verloren.",
    } as Record<string, string>,
    result: (modules: number) => `${num(modules)} Module gelesen`,
    compare: "Vergleiche das kurz mit deinem Handbuch. Die App findet Widersprüche, aber keine falsch abgeschriebene Zahl.",
    binding: "Als Zulassungsvoraussetzung gelesen",
    noBinding: "Keine bindenden Voraussetzungen gefunden.",
    from: (page: number) => `S. ${page}`,
    otherWay: "Lieber mit ChatGPT oder einer anderen KI",
    otherWayText: "Kopiere die Anleitung in einen Chat, häng deine PDFs an und öffne die Datei, die du zurückbekommst, hier.",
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
    copy: "Anleitung kopieren",
    copied: "Anleitung kopiert",
    copyFailed: "Kopieren hat nicht geklappt. Du findest die Anleitung hier:",
    copyLink: "Anleitung öffnen",
    choose: "Datei öffnen",
    paste: "Text einfügen",
    pasteLabel: "Inhalt der Datei",
    check: "Prüfen und öffnen",
    checking: "Wird geprüft …",
    errors: (n: number) => (n === 1 ? "Eine Stelle geht noch nicht auf" : `${n} Stellen gehen noch nicht auf`),
    errorsHint: "Schick die Liste an deine KI. Sie kann damit genau diese Stellen korrigieren.",
    copyErrors: "Fehlerliste kopieren",
    copiedErrors: "Fehlerliste kopiert",
    full: "Im Browser ist kein Platz mehr für diesen Studiengang. Entferne einen anderen.",
  },

  begin: {
    start: "Studienbeginn",
    prefill: "Studienverlaufsplan als Vorlage eintragen",
    prefillHint: "Du kannst danach alles verschieben.",
    passed: "Was davon hast du bestanden?",
    passedHint: "So sah der Studienverlaufsplan bis jetzt aus. Nimm den Haken weg, wo es bei dir anders war. Noten trägst du später im Plan ein.",
    outside: (regulation: string) => `Für diesen Studienbeginn gilt ${regulation} nicht. Frag beim Prüfungsamt nach deiner Ordnung und lade sie oben als eigenen Studiengang hoch.`,
    none: "Für diesen Studienbeginn liegt kein Studienverlaufsplan vor. Du startest mit leeren Semestern.",
    action: "Plan anlegen",
    replaces: "Dein bisheriger Plan für diesen Studiengang wird ersetzt.",
    replacesConfirm: "Deinen bisherigen Plan für diesen Studiengang ersetzen? Du kannst das im Semesterplan rückgängig machen.",
    remove: "Meinen Plan löschen",
    removeConfirm: "Deinen Plan für diesen Studiengang löschen? Das lässt sich nicht rückgängig machen.",
  },

  overview: {
    hello: (name: string) => `Hallo ${name}`,
    status: (semesterLabel: string, program: string, day: string, demo: boolean) =>
      `${semesterLabel}, ${program}. ${demo ? "Demo-Stand" : "Heute"}: ${day}.`,
    progress: (earned: number, total: number) => `${num(earned)} von ${num(total)} ECTS bestanden`,
    average: (grade: string) => `Schnitt ${grade}`,
    pending: (n: number) => `Dazu kommen ${num(n)} ECTS aus Modulen, die noch nicht abgeschlossen sind. Im Balken sind sie schon dabei.`,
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
    backToOwn: "Zurück zu deinem Plan",
    line: (n: number) => `${num(n)} ECTS empfohlen`,
    load: (n: number, norm: number) => `${num(n)} von ${num(norm)}`,
    now: "jetzt",
    empty: "Modul hierher ziehen",
    emptyPast: "Nichts eingetragen",
    addSemester: "Semester anhängen",
    removeSemester: (s: string) => `${s} entfernen`,
    shades: "Gefüllt ist bestanden, weiß ist geplant.",
    failed: "nicht bestanden",
    passed: "bestanden",
    hint: "Problem",
    pending: "zählt noch nicht",
    pendingLegend: "Bestanden, zählt aber noch nicht",
    pendingText: "Bestanden, aber das Prüfungsamt zählt es erst, wenn das ganze Modul abgeschlossen ist.",
    settle: "Zählt inzwischen",
    exams: "Prüfungen",
    retakes: "Nachzuholen",
    retakesHint: "Zieh den nächsten Versuch in ein Semester.",
    add: "Module hinzufügen",
    search: "Module durchsuchen",
    searchPlaceholder: "Name oder Kürzel",
    addTo: "Einplanen im …",
    addToLabel: (m: string) => `${m} einplanen`,
    past: "Schon bestanden im …",
    allAreas: "Alle Bereiche",
    areaMissing: (area: string, n: number) => (n > 0 ? `${area}, ${num(n)} fehlen` : `${area}, vollständig`),
    own: "Leistung eintragen, die nicht im Handbuch steht",
    ownHint: "Zum Beispiel ein Kurs aus dem Auslandssemester oder ein Sprachkurs.",
    ownName: "Name",
    ownCredits: "ECTS",
    ownGrade: "Note",
    ownNoResult: "noch keine",
    ownUngraded: "unbenotet",
    ownAction: "Eintragen",
    noMatch: "Kein freies Modul passt zu dieser Suche.",
    more: (n: number) => `${n} weitere. Grenze die Suche ein.`,
    findings: "Prüfung des Plans",
    done: "Dein Plan geht auf",
    doneText: (total: number, s: string) => `${num(total)} ECTS, Abschluss im ${s}.`,
    missing: (n: number) => `Es fehlen noch ${num(n)} ECTS`,
    almost: "Noch nicht ganz",
    noConflict: (total: number) => `Sonst ist nichts aufgefallen. Füge Module hinzu, bis ${num(total)} ECTS verplant sind.`,
    notes: "Gut zu wissen",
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
        return [`${name(f.moduleId)} ist noch offen`, "Plane den nächsten Versuch ein."];
      case "admission":
        return [
          `${name(f.moduleId)} im ${semester(f.semesterId)} geht noch nicht`,
          `Als Voraussetzung steht im Handbuch: ${names(f.missing)}.`,
        ];
      case "credits":
        return f.severity === "problem"
          ? [
              `${name(f.moduleId)} im ${semester(f.semesterId)} geht noch nicht`,
              `Du brauchst vorher ${num(f.needed)} ECTS. Nach deinem Plan sind es bis dahin ${num(f.reached)}.`,
            ]
          : [
              `${name(f.moduleId)}: ${num(f.needed)} ECTS sind vorher nötig`,
              `Vor dem ${semester(f.semesterId)} stehen in deinem Plan erst ${num(f.reached)}. Leg mehr Module davor, oder fang erst an, wenn Prüfungen aus demselben Semester bestanden sind.`,
            ];
      case "result":
        return [
          f.count === 1 ? "Ein vergangenes Modul hat noch kein Ergebnis" : `${num(f.count)} vergangene Module haben noch kein Ergebnis`,
          "Klick im Plan darauf und trag die Note ein, oder verschieb es in ein späteres Semester.",
        ];
      case "surplus":
        return [
          `${num(f.credits)} ECTS zu viel im Bereich ${areaName(pack, f.areaId, "de")}`,
          "Sie zählen nicht für den Abschluss. Prüfe, ob deine Ordnung zusätzliche Module erlaubt.",
        ];
      case "load":
        return [`${semester(f.semesterId)} hat ${num(f.load)} ECTS`, `Der Studienverlaufsplan sieht höchstens ${num(pack.heaviest)} vor. Mehr ist erlaubt.`];
      case "term":
        return [
          `${name(f.moduleId)} läuft laut Handbuch im ${f.term === "winter" ? "Wintersemester" : "Sommersemester"}`,
          `Geplant ist es im ${semester(f.semesterId)}. Prüfe, ob es dort eine Klausur gibt.`,
        ];
    }
  },

  transcript: {
    action: "Leistungsnachweis einlesen",
    what: "Das PDF mit deinen Prüfungsleistungen aus dem Prüfungsportal.",
    whatMuenster: "Das PDF aus dem Prüfungsportal, in Münster heißt es Datenblatt.",
    localOnly: "Die Datei wird direkt in diesem Browser gelesen und nirgendwohin geschickt.",
    choose: "PDF auswählen",
    drop: "oder hierher ziehen",
    reading: "Wird gelesen …",
    sample: "Mit einem Beispiel ausprobieren",
    close: "Schließen",
    nothing: "In dieser Datei steht keine Prüfungsleistung, die sich lesen lässt. Nimm das PDF aus dem Prüfungsportal, keinen Scan.",
    unreadable: "Die Datei lässt sich nicht lesen. Wähle ein PDF, das nicht passwortgeschützt ist.",
    printedCredits: "ECTS",
    printedAverage: "Schnitt",
    printed: "laut Nachweis",
    read: "gelesen",
    match: "Stimmt mit dem Nachweis überein",
    mismatch: "Das weicht von deinem Nachweis ab. Vergleiche die Liste Zeile für Zeile.",
    nothingPrinted: "Auf dem Nachweis steht keine Summe zum Vergleichen. Prüfe die Liste kurz.",
    pending: (n: number) => `${num(n)} ECTS sind bestanden, zählen beim Prüfungsamt aber erst, wenn das ganze Modul abgeschlossen ist.`,
    unread: "Diese Zeilen konnte ich nicht lesen",
    own: "nicht im Handbuch",
    started: "begonnen",
    module: "Leistung",
    semester: "Semester",
    result: "Ergebnis",
    skip: "nicht übernehmen",
    areaFor: (name: string) => `Bereich für ${name}`,
    keeps: "Was in deinem Plan steht und nicht auf dem Nachweis, bleibt stehen.",
    sampleTarget: "Das Beispiel wird im Beispielplan geöffnet, nicht in deinem.",
    other: "Andere Datei",
    accept: "In den Plan übernehmen",
    askAi: "Für diese Hochschule gibt es noch keinen eigenen Leser. Claude Code kann den Nachweis lesen. Dafür geht der Text unten an Anthropic.",
    askAiName: "Dein Name, damit er aus dem Text verschwindet",
    askAiText: "Zeilen, die nach Name, Matrikelnummer, Geburtsdatum oder Anschrift aussehen, sind entfernt. Sicher ist das nicht. Lies den Text durch und lösche, was du nicht verschicken willst.",
    askAiLabel: "Dieser Text wird verschickt",
    askAiAction: "Einverstanden, lesen lassen",
  },

  check: {
    title: "Abschluss-Check",
    lead: (earned: number, pending: number, planned: number, total: number) =>
      `${num(earned)} ECTS bestanden, ${pending ? `${num(pending)} bestanden, aber noch nicht gezählt, ` : ""}${num(planned)} geplant, ${num(total)} nötig. Die Balken sind im selben Maßstab gezeichnet.`,
    missing: (n: number, required: number) => `${num(n)} von ${num(required)} ECTS fehlen`,
    covered: (n: number) => `${num(n)} ECTS abgedeckt`,
    bar: (earned: number, planned: number, missing: number) => `${num(earned)} ECTS bestanden, ${num(planned)} geplant, ${num(missing)} offen`,
    planned: (s: string) => `geplant ${s}`,
    passed: (g: string | null) => (g ? `bestanden, ${g}` : "bestanden"),
    edit: "Plan bearbeiten",
    left: "Noch nicht eingeplant",
    choice: (n: number) => `Hier wählst du selbst. ${n === 1 ? "Ein Modul steht" : `${num(n)} Module stehen`} noch zur Wahl.`,
    choose: "Module ansehen",
    pending: "bestanden, zählt noch nicht",
    limits: (n: number) => (n === 1 ? "Auf eine Regel musst du selbst achten" : `Auf ${n} Punkte musst du selbst achten`),
    basis: (regulation: string, day: string) => `Grundlage: ${regulation}, gelesen am ${day}.`,
  },

  simulation: {
    title: "Simulation",
    leadPlain: (g: string) =>
      `Was macht welche Note mit deinem Schnitt? Zu diesem Studiengang liegt keine Notenstatistik vor, deshalb beginnt jedes Modul bei ${g}.`,
    lead: "Was macht welche Note mit deinem Schnitt? Vorbelegt ist die typische Note aller, die bestanden haben.",
    guess: (g: string) => `ohne Statistik, ${g} angenommen`,
    rest: "Noch nicht eingeplant",
    certificate: (g: string) => `Im Zeugnis steht ${g}. Alles hinter der ersten Nachkommastelle wird gestrichen.`,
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
    unknownText: (program: string) => `In ${program} steht kein Modul unter dieser Adresse.`,
    area: "Bereich",
    size: "Umfang",
    offered: "Angebot",
    share: "Anteil an der Endnote",
    ungraded: "unbenotet",
    noChart: "Keine Prüfungsstatistik",
    noChartText: "Zu diesem Modul liegt keine Notenverteilung vor.",
    inPlan: "In deinem Plan",
    passedIn: (s: string) => `Bestanden im ${s}.`,
    plannedIn: (s: string) => `Eingeplant im ${s}.`,
    handbook: "Das sagen Handbuch und Ordnung",
    quote: (text: string) => `„${text}“`,
    page: (n: number) => `Seite ${n}`,
    translated: (page?: number) => `Übersetzt aus dem Handbuch${page ? `, Seite ${page}` : ""}`,
    required: "Voraussetzung für die Zulassung",
    requiredText: "Der Plan meldet sich, wenn die Reihenfolge nicht passt.",
    minCredits: (n: number) => `Erst ab ${num(n)} ECTS`,
    requiredUnchecked: "Diese Bedingung kann die App nicht prüfen. Behalte sie selbst im Blick.",
    recommended: "Empfehlung, keine Voraussetzung",
    recommendedText: "Du darfst das Modul auch ohne diese Vorkenntnisse belegen.",
    noRequired: "Keine Angabe zu anderen Modulen.",
    ownEntry: "Diese Leistung hast du selbst eingetragen. Im Handbuch steht sie nicht.",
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
    kinds: { lectures: "Vorlesungszeit und Pausen", registration: "Anmeldung", exams: "Prüfungen" } as Record<"lectures" | "registration" | "exams", string>,
    span: (from: string, to: string) => (from === to ? from : `${from} bis ${to}`),
    over: "vorbei",
    running: (n: number) => (n === 0 ? "endet heute" : `läuft, noch ${days(n)}`),
    ahead: inDays,
    none: "Zu diesem Studiengang liegen keine Termine vor",
    noneText: "Schau auf die Website deines Prüfungsamts.",
    basis: (day: string) => `Stand der Daten: ${day}. Verbindlich sind die Quellen:`,
  },

  start: {
    title: "Erstes Semester",
    lead: (n: number) => `${n} Dinge, die vor und in den ersten Wochen anstehen. Hak ab, was erledigt ist.`,
    done: (n: number, all: number) => `${n} von ${all} erledigt`,
    none: "Zu diesem Studiengang liegt keine Checkliste vor",
    noneText: "Frag die Fachschaft, was in den ersten Wochen ansteht.",
  },

  missing: {
    title: "Diese Seite gibt es nicht",
    text: "Vielleicht hat sich die Adresse geändert.",
    action: "Zum Semesterplan",
  },
};

export type Dictionary = typeof de;
