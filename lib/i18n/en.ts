import { areaName, type Dictionary } from "./de";
import { titleOf } from "../domain/pack";
import { partsOf } from "../domain/semester";
import type { SemesterId } from "../domain/types";

const short = (year: number) => String(year % 100).padStart(2, "0");
const num = (v: number) => v.toLocaleString("en-GB");
const list = new Intl.ListFormat("en-GB", { type: "conjunction" });
const semester = (id: SemesterId) => {
  const { year, term } = partsOf(id);
  return term === "summer" ? `Summer ${short(year)}` : `Winter ${short(year)}/${short(year + 1)}`;
};
const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);
const inDays = (n: number) => `in ${days(n)}`;

export const en: Dictionary = {
  locale: "en-GB",
  semester,
  percentSpace: "",
  term: (term) => (term === "both" ? "every semester" : term === "winter" ? "winter" : term === "summer" ? "summer" : "not specified"),
  credits: (n) => `${num(n)} credits`,

  nav: {
    label: "Main navigation",
    skip: "Skip to content",
    overview: "Overview",
    plan: "Semester plan",
    check: "Degree check",
    simulation: "Simulation",
    modules: "Modules",
    dates: "Dates",
    start: "First semester",
    program: "Degree and documents",
    language: "Language",
  },

  home: {
    title: "Plan your degree with your own documents",
    lead: "Upload your transcript and your module handbook. You see what you have passed, what is missing and whether your plan adds up to graduation.",
    resume: "Continue with your plan",
    example: (name) => `See ${name}'s example plan`,
    exampleHint: "A fictional student of business administration in Münster.",
    degree: "Your degree",
    progress: "Your studies so far",
    progressFor: (degree) => `For ${degree}`,
    chooseFirst: "Choose your degree first.",
    byHand: "Start without a transcript",
    note: "StudyPlanner runs on your computer and stores your plan in this browser. Your exam regulations always take precedence.",
    source: "Source code on GitHub",
  },

  programs: {
    startedFrom: (from, until) =>
      from && until
        ? `for students who started from ${semester(from)} to ${semester(until)}`
        : from
          ? `for students who started from ${semester(from)}`
          : until
            ? `for students who started until ${semester(until)}`
            : "",
    remove: "Remove",
    removeConfirm: (name) => `Delete ${name} and your plan for it?`,
    missing: "Add another degree",
    close: "Close",
    university: "University",
    universityExample: "e.g. Leipzig University",
    degree: "Degree",
    degreeExample: "e.g. B.Sc. Psychology",
    files: {
      handbook: ["Module handbook", "PDF, needed"],
      regulations: ["Exam or study regulations", "PDF, if you have them"],
      statistics: ["Grade statistics", "PDF, several are fine"],
    },
    addFile: "Choose PDF",
    removeFile: (name) => `Remove ${name}`,
    convert: "Have the documents read",
    convertPrivacy:
      "Claude Code on your computer does this, signed in with your own Claude account. The content of the PDFs goes to Anthropic for it. Your transcript is not needed here.",
    duration: "Expect about five minutes, more for a thick handbook. Then the app shows you what it has read.",
    stillMissing: (what) => `Still missing: ${list.format(what)}.`,
    wrongType: (name) => `${name} has the wrong format.`,
    needsClaude: "For reading, StudyPlanner needs Claude Code on this computer. Install it, sign in with your Claude account and reload this page.",
    oldClaude: "Your Claude Code is too old for StudyPlanner. Run “claude update” in the terminal and reload this page.",
    getClaude: "Install Claude Code",
    stage: {
      extract: "Getting the text out of the PDFs",
      read: "Reading the documents",
      write: "Writing down the modules",
      check: "Checking the result",
    },
    pages: (n) => `${num(n)} pages`,
    elapsed: (minutes) => (minutes < 1 ? "just started" : minutes === 1 ? "for 1 minute" : `for ${minutes} minutes`),
    keepOpen: "You can leave this page and come back later. The window that runs StudyPlanner has to stay open.",
    stop: "Cancel",
    failed: {
      unreadable: "This file cannot be read. Is it password-protected, or just a scan?",
      claude: "Claude Code did not finish.",
      invalid: "The result still contains contradictions.",
      cancelled: "Cancelled.",
      busy: "Another run is still going. Wait until it is done.",
      files: "At most 8 PDFs with 60 MB in total, please.",
      pdf: "One of the files is not a PDF.",
      local: "Open StudyPlanner at http://localhost, then uploading works.",
      lost: "StudyPlanner was restarted, so this run is lost.",
    },
    result: (modules) => `${num(modules)} modules read`,
    compare: "Compare this briefly with your handbook. The app finds contradictions, but not a number that was copied wrongly.",
    binding: "Read as conditions for admission",
    noBinding: "No binding prerequisites found.",
    from: (page) => `p. ${page}`,
    otherWay: "Use ChatGPT or another AI instead",
    otherWayText: "Copy the instructions into a chat, attach your PDFs and open the file you get back here.",
    intro: (university, degree) =>
      [
        degree && `I study: ${degree}`,
        university && `My university: ${university}`,
        "Please talk to me in English. If I have not attached a module handbook, look for it.",
      ]
        .filter(Boolean)
        .join("\n"),
    nothing: "This text contains no degree file",
    cut: "The AI's answer stops in the middle",
    cutHint: "Tell the AI: “Give me the whole file again, as a download if you can.”",
    copy: "Copy instructions",
    copied: "Instructions copied",
    copyFailed: "Copying did not work. You can find the instructions here:",
    copyLink: "Open instructions",
    choose: "Open file",
    paste: "Paste text",
    pasteLabel: "Content of the file",
    check: "Check and open",
    checking: "Checking …",
    errors: (n) => (n === 1 ? "One spot does not add up yet" : `${n} spots do not add up yet`),
    errorsHint: "Send the list to your AI. It can then fix exactly these spots.",
    copyErrors: "Copy error list",
    copiedErrors: "Error list copied",
    full: "Your browser has no room left for this degree. Remove another one.",
  },

  begin: {
    start: "First semester",
    prefill: "Fill in the model curriculum as a template",
    prefillHint: "You can move everything afterwards.",
    passed: "Which of these have you passed?",
    passedHint: "This is the model curriculum up to now. Untick what went differently for you. You can add grades later in the plan.",
    outside: (regulation) => `${regulation} does not apply to this start. Ask your exam office for your regulations and upload them above as a degree of your own.`,
    none: "There is no model curriculum for this start term. You begin with empty semesters.",
    action: "Create plan",
    replaces: "This replaces your current plan for this degree.",
    replacesConfirm: "Replace your current plan for this degree? You can undo this in the semester plan.",
    remove: "Delete my plan",
    removeConfirm: "Delete your plan for this degree? This cannot be undone.",
  },

  overview: {
    hello: (name) => `Hello ${name}`,
    status: (semesterLabel, program, day, demo) => `${semesterLabel}, ${program}. ${demo ? "Demo date" : "Today"}: ${day}.`,
    progress: (earned, total) => `${num(earned)} of ${num(total)} credits passed`,
    average: (grade) => `Average ${grade}`,
    pending: (n) => `Plus ${num(n)} credits from modules that are not finished yet. The bar already includes them.`,
    ofRequired: (n, required) => `${num(n)} of ${num(required)}`,
    now: "This semester",
    nothing: "Nothing is planned for this semester.",
    failShare: (percent) => `${percent} fail`,
    noStatistics: "no statistics",
    plan: "Your plan",
    openPlan: "Open semester plan",
    next: "Next deadlines",
    left: (n, day) => (n === 0 ? "ends today" : `${days(n)} left, until ${day}`),
    ahead: (n, day) => `${inDays(n)}, from ${day}`,
  },

  plan: {
    title: "Semester plan",
    undo: "Undo",
    print: "Print",
    resetDemo: "Reset demo",
    demoBadge: (name) => `Demo: ${name} is fictional.`,
    ownPlan: "Start your own plan",
    backToOwn: "Back to your plan",
    line: (n) => `${num(n)} credits recommended`,
    load: (n, norm) => `${num(n)} of ${num(norm)}`,
    now: "now",
    empty: "Drag a module here",
    emptyPast: "Nothing entered",
    addSemester: "Add semester",
    removeSemester: (s) => `Remove ${s}`,
    shades: "Filled means passed, white means planned.",
    failed: "failed",
    passed: "passed",
    hint: "Problem",
    pending: "does not count yet",
    pendingLegend: "Passed, but does not count yet",
    pendingText: "Passed, but the exam office only counts it once the whole module is finished.",
    settle: "Counts by now",
    exams: "Exams",
    retakes: "To retake",
    retakesHint: "Drag the next attempt into a semester.",
    add: "Add modules",
    search: "Search modules",
    searchPlaceholder: "Name or code",
    addTo: "Plan for …",
    addToLabel: (m) => `Plan ${m}`,
    past: "Already passed in …",
    allAreas: "All areas",
    areaMissing: (area, n) => (n > 0 ? `${area}, ${num(n)} missing` : `${area}, complete`),
    own: "Add something the handbook does not list",
    ownHint: "For example a course from a semester abroad or a language course.",
    ownName: "Name",
    ownCredits: "Credits",
    ownGrade: "Grade",
    ownNoResult: "none yet",
    ownUngraded: "ungraded",
    ownAction: "Add",
    noMatch: "No free module matches this search.",
    more: (n) => `${n} more. Narrow your search.`,
    findings: "Plan check",
    done: "Your plan adds up",
    doneText: (total, s) => `${num(total)} credits, graduation in ${s}.`,
    missing: (n) => `${num(n)} credits still missing`,
    almost: "Not quite there",
    noConflict: (total) => `Nothing else stood out. Add modules until ${num(total)} credits are planned.`,
    notes: "Good to know",
    details: (m) => `Details of ${m}`,
    close: "Close details",
    facts: (area, credits, percent) => `${area}, ${num(credits)} credits, ${percent ? `${percent} of the final grade` : "ungraded"}`,
    statistics: (percent, n, since) => `${percent} of ${num(n)} attempts since ${since} failed.`,
    result: "Result",
    open: "Still open",
    passedWith: (g) => `Passed with ${g}`,
    passedPlain: "Passed",
    passedNoGrade: "Passed without grade",
    failedOption: "Failed",
    semester: "Semester",
    offered: (term) => `Offered: ${term}`,
    modulePage: "Open module page",
    remove: "Remove from plan",
    instructions: "Space to pick up, arrow keys to change the semester, space to drop, escape to cancel.",
    picked: (m) => `Picked up ${m}.`,
    over: (m, s) => `${m} over ${s}.`,
    overNone: "No semester.",
    dropped: (m, s) => `${m} is now in ${s}.`,
    notMoved: "Not moved.",
    cancelled: "Cancelled.",
  },

  finding: (pack, f) => {
    const name = (id: string) => titleOf("en", pack.module(id));
    const names = (ids: string[]) => list.format(ids.map(name));
    switch (f.kind) {
      case "retake":
        return [`${name(f.moduleId)} is still open`, "Plan the next attempt."];
      case "admission":
        return [
          `${name(f.moduleId)} is not possible in ${semester(f.semesterId)} yet`,
          `The handbook names this as a requirement: ${names(f.missing)}.`,
        ];
      case "credits":
        return f.severity === "problem"
          ? [
              `${name(f.moduleId)} is not possible in ${semester(f.semesterId)} yet`,
              `You need ${num(f.needed)} credits first. Your plan has ${num(f.reached)} by then.`,
            ]
          : [
              `${name(f.moduleId)}: needs ${num(f.needed)} credits first`,
              `Your plan has only ${num(f.reached)} before ${semester(f.semesterId)}. Move more modules in front of it, or begin once you have passed exams of that semester.`,
            ];
      case "result":
        return [
          f.count === 1 ? "One past module has no result yet" : `${num(f.count)} past modules have no result yet`,
          "Click it in the plan and enter the grade, or move it to a later semester.",
        ];
      case "surplus":
        return [
          `${num(f.credits)} credits too many in ${areaName(pack, f.areaId, "en")}`,
          "They do not count towards your degree. Check whether your regulations allow additional modules.",
        ];
      case "load":
        return [`${semester(f.semesterId)} has ${num(f.load)} credits`, `The model curriculum has ${num(pack.heaviest)} at most. More is allowed.`];
      case "term":
        return [
          `${name(f.moduleId)} runs in ${f.term} according to the handbook`,
          `You planned it for ${semester(f.semesterId)}. Check whether there is an exam then.`,
        ];
    }
  },

  transcript: {
    action: "Import transcript",
    what: "The PDF with your exam results from the exam portal.",
    whatMuenster: "The PDF from the exam portal. In Münster it is called Datenblatt.",
    localOnly: "The file is read right here in your browser and not sent anywhere.",
    choose: "Choose PDF",
    drop: "or drop it here",
    reading: "Reading …",
    sample: "Try it with an example",
    close: "Close",
    nothing: "This file contains no exam result that can be read. Use the PDF from the exam portal, not a scan.",
    unreadable: "The file cannot be read. Choose a PDF without password protection.",
    printedCredits: "Credits",
    printedAverage: "Average",
    printed: "on the transcript",
    read: "read",
    match: "Matches your transcript",
    mismatch: "This differs from your transcript. Compare the list line by line.",
    nothingPrinted: "The transcript has no total to compare with. Have a quick look at the list.",
    pending: (n) => `${num(n)} credits are passed, but the exam office only counts them once the whole module is finished.`,
    unread: "I could not read these lines",
    own: "not in the handbook",
    started: "started",
    module: "Achievement",
    semester: "Semester",
    result: "Result",
    skip: "leave out",
    areaFor: (name) => `Area for ${name}`,
    keeps: "Whatever is in your plan but not on the transcript stays.",
    sampleTarget: "The sample opens in the example plan, not in yours.",
    other: "Other file",
    accept: "Add to my plan",
    askAi: "There is no reader for this university yet. Claude Code can read the transcript. For that, the text below goes to Anthropic.",
    askAiName: "Your name, so that it disappears from the text",
    askAiText: "Lines that look like a name, student number, date of birth or address are removed. That is not certain to catch everything. Read the text and delete what you do not want to send.",
    askAiLabel: "This text will be sent",
    askAiAction: "Agree and have it read",
  },

  check: {
    title: "Degree check",
    lead: (earned, pending, planned, total) =>
      `${num(earned)} credits passed, ${pending ? `${num(pending)} passed but not counted yet, ` : ""}${num(planned)} planned, ${num(total)} needed. All bars share one scale.`,
    missing: (n, required) => `${num(n)} of ${num(required)} credits missing`,
    covered: (n) => `${num(n)} credits covered`,
    bar: (earned, planned, missing) => `${num(earned)} credits passed, ${num(planned)} planned, ${num(missing)} open`,
    planned: (s) => `planned ${s}`,
    passed: (g) => (g ? `passed, ${g}` : "passed"),
    edit: "Edit plan",
    left: "Not planned yet",
    choice: (n) => `This is your choice. ${n === 1 ? "One module is" : `${num(n)} modules are`} still available.`,
    choose: "See modules",
    pending: "passed, does not count yet",
    limits: (n) => (n === 1 ? "One rule you have to check yourself" : `${n} points you have to check yourself`),
    basis: (regulation, day) => `Based on ${regulation}, read on ${day}.`,
  },

  simulation: {
    title: "Simulation",
    leadPlain: (g) =>
      `What does each grade do to your average? There are no grade statistics for this degree, so every module starts at ${g}.`,
    lead: "What does each grade do to your average? The sliders start at the typical grade of everyone who passed.",
    guess: (g) => `no statistics, ${g} assumed`,
    rest: "Not planned yet",
    certificate: (g) => `Your certificate will say ${g}. Everything after the first decimal is cut off.`,
    reset: "Reset assumptions",
    modules: "Open modules",
    nothing: "Nothing is open any more. Plan modules to simulate them.",
    gradeFor: (m) => `Grade for ${m}`,
    expected: "Expected final grade",
    open: "open",
    today: (now, best, worst) => [`Today you are at `, now, ` (dark line). Anything between ${best} and ${worst} is still possible.`],
    range: (best, worst) => `Anything between ${best} and ${worst} is possible.`,
    ungraded: (n) =>
      n === 1 ? "One passed module has no grade yet and is missing from this calculation." : `${n} passed modules have no grade yet and are missing from this calculation.`,
    addGrades: "Add grades in the plan",
    target: "My goal",
    fixed: "Nothing is open that could change your average.",
    impossible: "This goal is out of reach with the modules that are still open.",
    certain: "You will reach this with any passing grade.",
    needed: (g) => `For that you need an average of ${g} in the open modules.`,
  },

  modules: {
    title: "Modules",
    lead: (n, regulation) => `All ${n} modules of ${regulation}.`,
    leadStatistics: (from, to) => ` Failure rates and grades come from the exam statistics ${from} to ${to}.`,
    search: "Search",
    area: "Area",
    offered: "Offered",
    sort: "Sort by",
    all: "All",
    winter: "in winter",
    summer: "in summer",
    byHandbook: "handbook order",
    byFail: "lowest failure rate",
    byGrade: "best average grade",
    count: (n) => (n === 1 ? "1 module" : `${n} modules`),
    module: "Module",
    credits: "Credits",
    failed: "Failed",
    average: "Average (passed)",
    noMatch: "No module matches these filters.",
  },

  module: {
    all: "All modules",
    unknown: "This module does not exist",
    unknownText: (program) => `${program} has no module at this address.`,
    area: "Area",
    size: "Size",
    offered: "Offered",
    share: "Share of the final grade",
    ungraded: "ungraded",
    noChart: "No exam statistics",
    noChartText: "There is no grade distribution for this module.",
    inPlan: "In your plan",
    passedIn: (s) => `Passed in ${s}.`,
    plannedIn: (s) => `Planned for ${s}.`,
    handbook: "What handbook and regulations say",
    quote: (text) => `“${text}”`,
    page: (n) => `page ${n}`,
    translated: (page) => `Translated from the handbook${page ? `, page ${page}` : ""}`,
    required: "Condition for admission",
    requiredText: "The plan tells you if the order does not fit.",
    minCredits: (n) => `Only after ${num(n)} credits`,
    requiredUnchecked: "The app cannot check this condition. Keep an eye on it yourself.",
    recommended: "A recommendation, not a requirement",
    recommendedText: "You may take the module without this knowledge.",
    noRequired: "It says nothing about other modules.",
    ownEntry: "You added this yourself. It is not in the handbook.",
    failedShare: (percent) => `${percent} failed`,
    participants: (failed, all, average) => `${num(failed)} of ${num(all)} attempts${average ? `, average of those who passed ${average}` : ""}`,
    examSemester: "Exam semester",
    allSemesters: "All semesters",
    table: "As a table",
    grade: "Grade",
    count: "Count",
  },

  dates: {
    title: "Dates",
    lead: (program, day, demo) => `Deadlines for ${program}. The line marks ${demo ? `the demo date, ${day}` : "today"}.`,
    export: "Add to calendar",
    kinds: { lectures: "Lectures and breaks", registration: "Registration", exams: "Exams" },
    span: (from, to) => (from === to ? from : `${from} to ${to}`),
    over: "over",
    running: (n) => (n === 0 ? "ends today" : `running, ${days(n)} left`),
    ahead: inDays,
    none: "There are no dates for this degree",
    noneText: "Check the website of your exam office.",
    basis: (day) => `Data as of ${day}. The sources take precedence:`,
  },

  start: {
    title: "First semester",
    lead: (n) => `${n} things to do before and during the first weeks. Tick off what is done.`,
    done: (n, all) => `${n} of ${all} done`,
    none: "There is no checklist for this degree",
    noneText: "Ask the student council what needs doing in the first weeks.",
  },

  missing: {
    title: "This page does not exist",
    text: "The address may have changed.",
    action: "Go to the semester plan",
  },
};
