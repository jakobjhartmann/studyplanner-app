# StudyPlanner

Upload your transcript and your module handbook. StudyPlanner shows what you have passed, what is missing and whether your plan adds up to graduation. It runs on your own computer, in German and English.

![The semester plan: modules stacked by credits, one column per semester. Passed modules are filled, planned ones are white. A failed exam waits on the right for its next attempt.](docs/plan.png)

The pictures show an invented student of Business Administration in Münster (exam regulations 2022).

## Start it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
git clone https://github.com/jakobjhartmann/studyplanner-app.git
cd studyplanner-app
npm install
npm start
```

The app opens at http://localhost:3000. The first start takes a little longer because the app builds itself.

If you use [Claude Code](https://claude.com/claude-code), you can also open the folder with it and say where and what you study. It then looks for your handbook and sets everything up.

## Use your own documents

**Transcript.** For Münster the app reads the PDF from the exam portal ("Datenblatt") in your browser, and nothing is sent anywhere. Before anything is added to your plan, you see every line, and the app compares its totals with the ones the exam office printed. Courses from a semester abroad stay in as your own entries.

![After reading the example transcript, the app shows 45 credits on the transcript and 45 credits read, then every single result](docs/transcript.png)

**Module handbook, regulations, grade statistics.** If your degree is not in the list, upload the PDFs. Claude Code on your computer turns them into a file the app understands. That took about five minutes for Psychology in Leipzig (81 pages). All 28 modules had the right name and credits, and the app told conditions from recommendations. Compare the result with your handbook anyway. For universities without a reader of their own, Claude Code can read the transcript too, but only after you have seen the text and agreed.

Without Claude Code you can copy the instructions into ChatGPT or another AI and open the file you get back.

## What it checks

| | Shown as |
|---|---|
| Credits per area and in total | missing credits |
| A failed exam without a next attempt | problem |
| A module the regulations do not admit you to yet | problem |
| A semester with more credits than the model curriculum | note |
| A module planned outside the term it is offered in | note |

What the handbook recommends is not on this list. The module page quotes it with the page number, and you decide.

![Dragging the failed exam into the summer semester completes the plan](docs/story.gif)

There is also a [degree check](docs/degree-check.png) by area, a simulation of the final grade, [grade statistics](docs/exam-statistics.png) for each module, and the deadlines of the semester.

| Included | Modules | Model curriculum | Grade statistics | Dates |
|---|---|---|---|---|
| Münster, B.Sc. Betriebswirtschaftslehre, 2022 | 97 | yes | 47 modules | winter 2026/27 |
| Heidelberg, B.Sc. Informatik, 2015 (amended 2022) | 117 | yes | no | no |

A degree fits if it has semesters, credits per area, and numeric grades where lower is better. Rules like "choose one of these fields" or "at least 120 credits before the thesis" cannot be checked yet. Each degree lists the rules it leaves out, and the degree check shows them.

## Where your data goes

- Your plan stays in your browser.
- The server only runs on your computer and only answers the app.
- Handbooks you upload go to Anthropic through your own Claude Code. It can read and write in one temporary folder, and has no commands and no internet, because an uploaded PDF could contain instructions.
- A transcript goes there only if you agree. Lines with name, student number, date of birth and address are removed first, and you can edit the text.

## Who made this

I'm [Jakob](https://github.com/jakobjhartmann), a business student in Münster. I build my own software with AI coding agents, and Claude Code wrote most of this code.

Two mistakes shaped it. An earlier version treated every recommendation in the handbook as a prerequisite and warned about plans that were fine. The Münster handbook has 97 modules and one real prerequisite. Now every such statement carries the handbook's own words and the page. And an AI once copied 7 credits from a table where 4 were right, while every automatic check passed. So the app asks you to compare what was read, and the exam office's totals are always next to its own.

## How it works

A degree is a JSON file in [`packs/`](packs). [`lib/pack/schema.ts`](lib/pack/schema.ts) defines the format once and produces the validation, the types and the JSON schema. The rules in [`lib/domain`](lib/domain) are pure functions: [`audit.ts`](lib/domain/audit.ts) takes a degree and a plan and returns what stands out. [`lib/transcript`](lib/transcript) reads transcripts, [`lib/server`](lib/server) runs Claude Code.

Next.js 16, React 19, TypeScript, Tailwind CSS 4, dnd-kit, zod, pdf.js, Vitest.

```bash
npm run dev     # for working on the code
npm run check   # everything CI runs
```

More: [contributing](CONTRIBUTING.md), [the format of a degree file](packs/README.md), [product notes](docs/PRD.md).

## Licence

The code is under the [MIT licence](LICENSE). It does not cover the facts in `packs/`, which come from the universities' published documents listed in each file. This project is not affiliated with any university. Your exam regulations always take precedence.
