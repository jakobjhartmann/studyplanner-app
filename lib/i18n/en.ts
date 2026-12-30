import type { Dictionary } from "./de";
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
    program: "Change degree",
    language: "Language",
  },

  home: {
    open: "Open the app",
    title: "Does your degree still add up?",
    demoLead: (name, module) =>
      `${name} has failed ${module}. Find a semester for the next attempt.`,
    ownLead: (program) => `Your plan for ${program}.`,
    rulesTitle: "What the plan checks on every move",
    rules: [
      ["Order", "If one module builds on another, the plan tells you when they are the wrong way round."],
      ["Workload", "Anything beyond the recommended load visibly sticks out above the line."],
      ["Offering", "Many lectures run only in winter or only in summer. A retake just needs the exam."],
      ["Final grade", "Weighted the way the module handbook says, not simply by credits."],
    ],
    anyTitle: "Your degree is missing? Bring it along.",
    anyText:
      "Business in Münster and computer science in Heidelberg are the first examples. A degree is a single file with modules, areas and rules. Grade statistics and deadlines are added if they exist.",
    anyAction: "Add your degree",
    note: (modules, program) =>
      `Currently open: ${program} with ${modules} modules. What you enter stays in your browser. StudyPlanner is a free project, not an offer by any university. Your exam regulations always take precedence.`,
    source: "Source code on GitHub",
  },

  steps: [
    ["Say where and what you study", "That is all you need. If you already have the module handbook or grade statistics as PDFs, keep them ready."],
    ["Let an AI convert it", "Paste the instructions into ChatGPT, Claude or another model. Attach your PDFs, or let the AI look for them."],
    ["Open the file here", "StudyPlanner checks the result and names every spot that does not add up."],
  ],

  programs: {
    title: "Degree",
    lead: "Everything the app knows about modules and rules comes from the pack of your degree.",
    available: "Available",
    own: "Added by you",
    active: "In use",
    open: "Open",
    remove: "Remove",
    removeConfirm: (name) => `Delete ${name} and your plan for it?`,
    addTitle: "Add your degree",
    university: "University",
    universityExample: "e.g. Leipzig University",
    degree: "Degree",
    degreeExample: "e.g. B.Sc. Psychology",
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
    opened: (name) => `${name} is open`,
    copy: "Copy instructions",
    copied: "Instructions copied",
    copyFailed: "Copying did not work. You can find the instructions here:",
    copyLink: "Open instructions",
    choose: "Choose file",
    drop: "or drop it here",
    paste: "Paste text",
    pasteLabel: "Content of the file",
    check: "Check and open",
    checking: "Checking …",
    errors: (n) => (n === 1 ? "One spot does not add up yet" : `${n} spots do not add up yet`),
    errorsHint: "Send the list to your AI. It can then fix exactly these spots.",
    copyErrors: "Copy error list",
    copiedErrors: "Error list copied",
    full: "Your browser has no room left for this pack. Remove another one.",
    privacy: "The file stays in your browser. Whatever you send to an AI goes to its provider. Do not upload your transcript there.",
    share: "Contribute this pack",
    checked: "Compare the most important values with your handbook. The app finds contradictions, but not a number that was copied wrongly.",
  },

  begin: {
    title: "Start your own plan",
    demo: (name) => `You are looking at the plan of ${name}, a fictional student.`,
    start: "First semester",
    prefill: "Fill in the official curriculum",
    prefillHint: "Past semesters count as passed. You add the grades afterwards.",
    none: "The pack has no curriculum for this start term. You begin with empty semesters.",
    action: "Create plan",
    replaces: "This replaces your current plan for this degree.",
    replacesConfirm: "Replace your current plan for this degree? You can undo this in the semester plan.",
    toDemo: (name) => `Back to ${name}'s example plan`,
    toDemoConfirm: "Delete your own plan for this degree and open the example?",
  },

  overview: {
    hello: (name) => `Hello ${name}`,
    status: (semesterLabel, program, day, demo) => `${semesterLabel}, ${program}. ${demo ? "Demo date" : "Today"}: ${day}.`,
    progress: (earned, total) => `${num(earned)} of ${num(total)} credits passed`,
    average: (grade) => `Average ${grade}`,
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
    line: (n) => `${num(n)} credits recommended`,
    load: (n, norm) => `${num(n)} of ${num(norm)}`,
    now: "now",
    empty: "Drag a module here",
    addSemester: "Add semester",
    removeSemester: (s) => `Remove ${s}`,
    shades: "Solid means passed, light means planned.",
    failed: "failed",
    passed: "passed",
    hint: "Hint",
    retakes: "To retake",
    retakesHint: "Drag the next attempt into a semester.",
    add: "Add modules",
    search: "Search modules",
    searchPlaceholder: "Name or code",
    addTo: "Plan for …",
    addToLabel: (m) => `Plan ${m}`,
    past: "Already passed in …",
    passRate: (percent) => `${percent} pass`,
    noMatch: "No free module matches this search.",
    more: (n) => `${n} more. Narrow your search.`,
    findings: "Plan check",
    done: "Your plan adds up",
    doneText: (total, s) => `${num(total)} credits, graduation in ${s}.`,
    missing: (n) => `${num(n)} credits still missing`,
    almost: "Almost there",
    noConflict: (total) => `No conflicts. Add modules until you reach ${num(total)} credits.`,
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
    const name = (id: string) => pack.module(id).name;
    const names = (ids: string[]) => list.format(ids.map(name));
    switch (f.kind) {
      case "retake":
        return [
          `${name(f.moduleId)} is still open`,
          `Plan the next attempt.${f.waiting.length ? ` ${names(f.waiting)} ${f.waiting.length > 1 ? "build" : "builds"} on it.` : ""}`,
        ];
      case "overload":
        return [
          `${semester(f.semesterId)} is ${num(f.load - pack.perSemester)} credits over`,
          `Recommended are ${num(pack.perSemester)} credits, planned are ${num(f.load)}. Move a module to a lighter semester.`,
        ];
      case "order":
        return [
          `${name(f.moduleId)} comes too late`,
          `${names(f.dependents)} ${f.dependents.length > 1 ? "build" : "builds"} on it. The module handbook ${f.strict ? "requires it first" : "recommends finishing it first"}.`,
        ];
      case "term":
        return [`${name(f.moduleId)} only runs in ${f.term}`, `According to the handbook it is not offered in ${semester(f.semesterId)}.`];
    }
  },

  transcript: {
    action: "Import transcript",
    intro: "Your transcript is read right here in your browser. It is not uploaded and not stored.",
    choose: "Choose PDF",
    reading: "Reading …",
    sample: "Use sample",
    close: "Close",
    nothing: "This file contains no known modules. Use the “Datenblatt” from the exam portal.",
    unreadable: "The file cannot be read. Choose a PDF without password protection.",
    found: (n) => `${n} modules recognised. This replaces your current plan.`,
    unknown: (names) => `Not matched, please add them yourself: ${names}.`,
    other: "Other file",
    accept: "Use this plan",
  },

  check: {
    title: "Degree check",
    lead: (earned, planned, total) => `${num(earned)} credits passed, ${num(planned)} planned, ${num(total)} needed. All bars share one scale.`,
    missing: (n, required) => `${num(n)} of ${num(required)} credits missing`,
    covered: (n) => `${num(n)} credits covered`,
    bar: (earned, planned, missing) => `${num(earned)} credits passed, ${num(planned)} planned, ${num(missing)} open`,
    planned: (s) => `planned ${s}`,
    passed: (g) => (g ? `passed, ${g}` : "passed"),
    edit: "Edit plan",
    limits: (n) => (n === 1 ? "One rule is not checked" : `${n} rules are not checked`),
    basis: (regulation, day) => `Based on ${regulation}, read on ${day}.`,
  },

  simulation: {
    title: "Simulation",
    leadPlain: (g) =>
      `What does each grade do to your average? This pack has no grade statistics, so every module starts at ${g}.`,
    lead: "What does each grade do to your average? The sliders start at the typical grade of everyone who passed.",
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
    unknownText: (program) => `The pack ${program} has no module at this address.`,
    area: "Area",
    size: "Size",
    offered: "Offered",
    share: "Share of the final grade",
    ungraded: "ungraded",
    noChart: "No exam statistics",
    noChartText: "The pack has no grade distribution for this module.",
    inPlan: "In your plan",
    passedIn: (s) => `Passed in ${s}.`,
    plannedIn: (s) => `Planned for ${s}.`,
    required: "Requires",
    recommended: "Recommended before",
    noRequired: "The handbook names no modules.",
    helps: "Helps you later with",
    noHelps: "No other module builds on it.",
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
    span: (from, to) => (from === to ? from : `${from} to ${to}`),
    over: "over",
    running: (n) => (n === 0 ? "ends today" : `running, ${days(n)} left`),
    ahead: inDays,
    none: "This pack has no dates",
    noneText: "Check the website of your exam office.",
    basis: (day) => `Data as of ${day}. The sources take precedence:`,
  },

  start: {
    title: "First semester",
    lead: (n) => `${n} things to do before and during the first weeks. Tick off what is done.`,
    done: (n, all) => `${n} of ${all} done`,
    none: "This pack has no checklist",
    noneText: "Ask the student council what needs doing in the first weeks.",
  },

  missing: {
    title: "This page does not exist",
    text: "The address may have changed.",
    action: "Go to the semester plan",
  },
};
