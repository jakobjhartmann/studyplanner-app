![StudyPlanner. Does your degree still add up?](docs/banner.png)

StudyPlanner checks your study plan against the main rules of your degree: credits, order, workload, and winter or summer term. You move modules between semesters and see at once what no longer fits.

**[Try it in your browser](https://jakobjhartmann.github.io/studyplanner-app/)**, without an account or installation, in English or German.

![A failed exam is planned for the winter term, which then sticks out above the 30-credit line. Moving one module to the summer fixes the plan.](docs/story.gif)

You fail an exam. When do you retake it? That depends on which modules build on it and how full the next semesters are. The answers sit in a module handbook, a website and a stack of PDFs. Here they are on one board: the taller a module, the more credits it has, and the line marks how much fits into a semester.

The example is Business Administration in Münster, exam regulations 2022. You can [add your own degree](#add-your-own-degree).

## Who made this

I'm [Jakob](https://github.com/jakobjhartmann), a business student in Münster. I build my own software with AI coding agents, and Claude Code wrote most of this code. The product decisions are mine:

- **No accounts.** The first version had logins, a hosted database and a pricing page. When the database went away, nobody could open it any more. Now everything runs in the browser.
- **Any degree, as a file.** The first version knew one degree in Münster. Now a degree is one file that students can create, check and share without a server.
- **Warn, never block.** Handbooks mostly recommend prerequisites, so the app explains the problem and leaves the decision to you.

**What the AI got wrong.** To test the import, an AI converted the handbook for Computer Science in Heidelberg. The file passed every automatic check, but one module had 7 credits instead of 4. Only a comparison with the PDF showed it. That is why the setup compares at least ten modules with the handbook.

## What you can do with it

| Page | Question it answers |
|---|---|
| Semester plan | Where does this module fit? Drag it, use the keyboard, or pick a semester on your phone |
| Degree check | Which credits are still missing, and in which area? |
| Simulation | What does one grade do to my final grade? What do I need for my goal? |
| Modules | How did past exams go, and what builds on this module? |
| Dates | Which deadline is next? |
| First semester | What do I have to do in the first weeks? |

![Exam statistics for Data Science 1 in Münster: 127 of 648 attempts failed in summer 2025](docs/exam-statistics.png)

![The degree check for Business Administration in Münster shows passed, planned and missing credits per area](docs/degree-check.png)

Students in Münster can also load their transcript PDF. It is read in the browser and never uploaded.

## Add your own degree

**In the app.** Open [Degree](https://jakobjhartmann.github.io/studyplanner-app/programs), enter your university and what you study, and copy the instructions into ChatGPT, Claude or another AI. Attach your module handbook and grade statistics, or let the AI look for them. You get a file back. Open it in the app, which lists everything that does not add up.

**With Claude Code.** You need [Claude Code](https://code.claude.com/docs) on your computer. Download this repository (green button **Code**, then **Download ZIP**), unpack it, open a terminal in the folder and run:

```bash
claude "/add-degree"
```

Claude asks where and what you study, offers to find the documents, builds and checks the file, and opens the app. Other coding agents find the same steps in [AGENTS.md](AGENTS.md).

| Included | Modules | Model curriculum | Grade statistics | Dates |
|---|---|---|---|---|
| Münster, B.Sc. Betriebswirtschaftslehre, 2022 | 97 | yes | 47 modules | winter 2026/27 |
| Heidelberg, B.Sc. Informatik, 2015 (amended 2022) | 117 | yes | no | no |

Your degree fits if it has semesters, credits per area, and numeric grades where lower is better. Trimesters do not work yet, and neither do rules like “choose one of these fields” or “at least 120 credits before the thesis”. Each file lists the rules it leaves out, and the degree check shows them.

If others at your university should have it too, [contribute the file](CONTRIBUTING.md). You don't need to write code.

## How it works

A degree is a JSON file in [`packs/`](packs). [`lib/pack/schema.ts`](lib/pack/schema.ts) defines the format once and produces the validation, the TypeScript types and the JSON schema. The rules in [`lib/domain`](lib/domain) are pure functions: [`audit.ts`](lib/domain/audit.ts) takes a degree and a plan and returns what is wrong. The tests plan every included degree by its official curriculum and expect no conflict. Imported files are treated as untrusted.

Two rules took some thought. Retakes can go into any semester, because exams usually run more often than lectures. And grades count the way the handbook says: in Münster the thesis is 6.7 % of the credits but 11.7 % of the final grade.

Next.js 16 (static export), React 19, TypeScript, Tailwind CSS 4, dnd-kit, zod, pdf.js, Vitest.

```bash
npm install
npm run dev     # http://localhost:3000
npm run check   # everything CI runs
```

More: [contributing](CONTRIBUTING.md), [the format of a degree file](packs/README.md), [product notes and what comes next](docs/PRD.md).

## Licence

The code is under the [MIT licence](LICENSE). It does not cover the facts in `packs/`, which come from the universities' published documents listed in each file. This project is not affiliated with any university. Your exam regulations always take precedence.
