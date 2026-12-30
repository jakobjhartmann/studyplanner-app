![StudyPlanner. Does your degree still add up?](docs/banner.png)

StudyPlanner is an open-source degree planner that knows the rules of your degree. You move modules between semesters, and it tells you at once what no longer fits. It runs entirely in the browser, without an account, in English and German.

![A failed exam is planned for the winter term, which then sticks out above the 30-credit line. Moving one module to the summer fixes the plan.](docs/story.gif)

You fail an exam. When do you retake it? That depends on which modules build on it, how full the next semesters are and when the lecture runs. The answers sit in a module handbook, a website and a stack of PDFs. StudyPlanner puts them on one board: the taller a module, the more credits it has, and the line marks how much fits into a semester.

## Set it up for your degree

**With Claude Code**, download this repository, open the folder in a terminal and run:

```bash
claude "/add-degree"
```

Claude asks where and what you study. If you don't have the module handbook or grade statistics at hand, it offers to look for them, builds the file for your degree, compares it with the handbook and opens the app. Other coding agents find the same steps in [AGENTS.md](AGENTS.md).

**With ChatGPT, Claude or another chat**, use the page **Degree** in the app:

1. **Say where and what you study.**
2. **Let an AI convert your handbook.** The app gives you [instructions](public/studypack-prompt.md) to paste. Attach your PDFs, or let the AI look for them.
3. **Open the file in the app.** It checks every sum and reference and names what does not add up. You send that list back until it does.

The app itself knows nothing about any university. Everything comes from this one file, the **study pack**.

*Computer Science at Heidelberg was added this way. The app contains no code for it. The first file already passed the check. Comparing it with the PDF still turned up one module with the wrong credits, so always compare with your handbook.*

The file stays in your browser. If you want others to use it too, [contribute it](CONTRIBUTING.md).

## Try it with an example

```bash
npm install
npm run dev
```

Open http://localhost:3000. You start as Lena, a fictional student in Münster who has just failed Data Science 1. Find a semester for her second attempt. Next summer has room, but look at what builds on it.

## Included degrees

| University | Degree | Modules | Curriculum | Grade statistics | Dates |
|---|---|---|---|---|---|
| Münster | B.Sc. Betriebswirtschaftslehre, 2022 | 97 | yes | 47 modules | winter 2026/27 |
| Heidelberg | B.Sc. Informatik, 2015 (amended 2022) | 117 | yes | | |

## Will my degree fit?

It fits if it has semesters, credits per area, and numeric grades where lower is better. The two included degrees are the only ones tested so far.

It does not fit yet if it runs in trimesters or grades upwards. Some rules cannot be expressed so far: “choose one of these fields”, “one of these three modules first” and “at least 120 credits before the thesis”. Each pack lists the rules it leaves out, and the degree check shows them.

## What it does

| Page | Question it answers |
|---|---|
| Semester plan | Where does this module fit? By drag and drop, keyboard, or a menu on phones |
| Degree check | Which credits are still missing, and in which area? |
| Simulation | What does one grade do to my final grade? What do I need for my goal? |
| Modules | How did past exams go, and what builds on this module? |
| Dates | Which deadline is next? With calendar export |
| First semester | What do I have to do in the first weeks? |

![Exam statistics for Data Science 1 in Münster: 127 of 648 attempts failed in summer 2025](docs/exam-statistics.png)

![The degree check for Business in Münster shows passed, planned and missing credits per area](docs/degree-check.png)

Students in Münster can also load their transcript PDF. It is read in the browser and never uploaded.

## How it is built

- **Degrees are data, rules are pure functions.** [`lib/domain`](lib/domain) knows nothing about React, storage or any university. [`audit.ts`](lib/domain/audit.ts) takes a pack and a plan and returns findings. The tests run every bundled curriculum and expect no conflict.
- **One definition of the format.** [`lib/pack/schema.ts`](lib/pack/schema.ts) produces the validation, the TypeScript types and the JSON schema. The validator is only downloaded when someone imports a pack.
- **Hints, not bans.** Handbooks mostly *recommend* prerequisites. The app says so instead of blocking the move.
- **A retake is not a first attempt.** Exams usually run more often than lectures, so the rule about winter and summer only applies to first attempts.
- **Grades are weighted like the handbook says.** In Münster the thesis is 6.7 % of the credits but 11.7 % of the final grade.
- **No server.** The app is a static export. An imported pack is treated as untrusted: strict validation, no HTML, only http links.

Next.js 16, React 19, TypeScript, Tailwind CSS 4, dnd-kit, zod, pdf.js, Vitest. Built with AI coding agents.

```
packs/       one file per degree, and how the format works
lib/pack/    format and validation
lib/domain/  rules, grades, plan operations
lib/i18n/    all texts in German and English
components/  board, side panel, charts, import
app/         one folder per page
tests/       rules, grades, packs, transcript, storage
```

`npm run check` runs everything CI runs.

<details>
<summary>Where it comes from</summary>

Version 1 was a planner for one degree with accounts, a hosted database and pricing pages. It stopped working when the database went away. Version 2 was a rewrite without a server, cut down to what helps someone plan. Version 3 moved the degree out of the code.

| | Version 1 | Version 3 |
|---|---|---|
| TypeScript in app and libraries | 16,495 lines | 4,073 lines |
| JavaScript on the landing page | 318 kB | 199 kB |
| Automated tests | 0 | 81 |

JavaScript is the compressed transfer size of a production build in Chrome, including prefetched routes. Version 1 also had features that are gone on purpose: accounts, sync between devices, semesters abroad.

</details>

## Contributing

Degrees are the most welcome contribution, and you don't need to write code. See [CONTRIBUTING.md](CONTRIBUTING.md). The [product notes](docs/PRD.md) say what comes next.

## Licence

The code is under the [MIT licence](LICENSE). It does not cover the facts in `packs/`, which come from the universities' published documents listed in each file. This project is not affiliated with any university. Your exam regulations always take precedence.
