# StudyPlanner

A degree planner that knows the exam regulations. Built for the Business Administration B.Sc. at the University of Münster (exam regulations 2022). The interface is in German, the code in English.

![The semester plan: winter term 26/27 is overloaded and sticks out above the 30 ECTS line](docs/plan.png)

## The problem

You fail an exam. When do you retake it? The answer depends on which modules build on it, how full the next semesters are, when the lecture is offered and when registration closes. At Münster that information sits in a module handbook, an exam office website and a stack of PDFs.

StudyPlanner puts it on one board. Every module is as tall as its credits, and a line marks the recommended 30 ECTS per semester. An overloaded semester sticks out. Each time you move a module, the app checks the plan again and says what no longer fits.

## Try it

```bash
npm install
npm run dev
```

There is no login and no database. You start as Lena, a fictional student who has just failed Data Science 1. Find a semester for her second attempt. (Next summer has room, but look at what builds on it.)

You can also load the invented sample transcript under “Leistungsnachweis einlesen”. PDFs are read in the browser and never uploaded.

## What it does

| Page | Question it answers |
|---|---|
| Semesterplan | Where does this module fit? Drag and drop, keyboard, or a select menu on phones |
| Abschluss-Check | Which credits are still missing, per area? |
| Simulation | What does one grade do to my final grade? What average do I need for my goal? |
| Module | How did past exams go? 97 modules, 173 grade distributions |
| Termine | Which deadline is next? With calendar export |
| Erstes Semester | What do I have to do in the first weeks? |

## Decisions worth a look

- **The regulations are data, the rules are pure functions.** [`lib/domain`](lib/domain) knows nothing about React or storage. [`audit.ts`](lib/domain/audit.ts) takes a plan and returns findings. The tests build the official curriculum for winter and summer starters and expect exactly 180 ECTS without a single finding.
- **Hints, not bans.** The handbook mostly *recommends* prerequisites. The app says so instead of blocking the move.
- **A retake is not a first attempt.** Exams run every semester, lectures often don't. The offering rule therefore only applies to first attempts.
- **Grades are weighted like the handbook says.** The thesis is 6.7 % of the credits but 11.7 % of the final grade.
- **One browser store instead of a backend.** The first version needed an account and a hosted database, and stopped working when that database went away. This one is a static export.

## From version 1 to version 2

This is a rewrite. Version 1 was reviewed from three angles (design, engineering, recruiting), and everything that did not help someone plan a degree was cut: pricing pages, accounts, duplicate screens.

| | Version 1 | Version 2 |
|---|---|---|
| TypeScript in app and libraries | 16,495 lines | 2,719 lines |
| Largest file | 1,433 lines | 183 lines |
| JavaScript on the landing page | 318 kB | 188 kB |
| JavaScript on the simulation page | 402 kB | 212 kB |
| Automated tests | 0 | 44 |

JavaScript is the compressed transfer size of a production build in Chrome, including prefetched routes. Version 2 also does less: no accounts, no sync between devices, no planning for semesters abroad.

## Stack

Next.js 16 (static export), React 19, TypeScript, Tailwind CSS 4, dnd-kit, pdf.js, Vitest, GitHub Actions. Built with AI coding agents.

```
data/        modules, exam statistics, deadlines (sources in data/README.md)
lib/domain/  regulations, audit, grades, plan operations
lib/         browser store, transcript parser, deadlines
components/  board, side panel, charts
app/         one folder per page
tests/       rules, grades, parser, store
```

`npm run check` runs lint, types, tests and build.

## Known limits

- Only Business Administration at Münster, regulations 2022.
- It does not check whether electives form complete tracks (§ 7 of the regulations).
- Deadlines are a snapshot for winter 2026/27. The demo date is frozen at 2 November 2026.
- Statistics cover 47 of 97 modules. The faculty does not publish the rest under a matching name.

This is a private project, not an offer by the University of Münster. The official regulations always take precedence.
