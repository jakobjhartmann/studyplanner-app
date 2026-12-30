# StudyPlanner

**English** | [Deutsch](README.de.md)

A degree planner that knows your module handbook. It shows what you have passed, what is missing and whether your plan adds up to graduation.

![The semester plan: one column per semester, modules stacked by credits. Passed modules are filled, planned ones are white. A failed exam waits on the right for its next attempt.](docs/en/plan.png)

- **Works for any university.** Upload your module handbook, and the app learns the rules of your degree.
- **Reads your transcript** and compares its totals with those of the exam office.
- **Runs on your own computer.** There is no account and no website. Your plan is stored in your browser.

The pictures show an invented student of Business Administration in Münster (exam regulations 2022). The app is available in English and German; module names stay as they are in the handbook.

## Start it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
git clone https://github.com/jakobjhartmann/studyplanner-app.git
cd studyplanner-app
npm install
npm start
```

The app opens at http://localhost:3000. The first start takes a little longer because the app builds itself. No Git? Choose **Code**, then **Download ZIP** at the top of this page, unpack it and run the last two commands in the folder.

If you use [Claude Code](https://claude.com/claude-code), you can also open the folder with it and say where and what you study. It then looks for your handbook and sets everything up.

## How it works

### 1. Choose your degree or upload your handbook

Two degrees are included. For any other, upload the module handbook and, if you have them, the regulations and grade statistics as PDF.

<img src="docs/en/upload.png" width="640" alt="The upload form with fields for university and degree and buttons for the module handbook, the regulations and the grade statistics">

Claude Code on your computer reads the documents. That took about five minutes for Psychology in Leipzig (81 pages). All 28 modules had the right name and credits. Afterwards you see what was read and compare it with your handbook, because an AI can copy a number wrongly.

You don't have Claude Code? Copy the instructions into ChatGPT or another AI and open the file you get back.

### 2. Upload your transcript

You see every line before it goes into your plan. The app puts its totals next to the ones the exam office printed, so you notice if something was read wrongly.

<img src="docs/en/transcript.png" width="640" alt="After reading the example transcript: 45 credits on the transcript, 45 credits read, then every single result">

For Münster the app reads the PDF from the exam portal ("Datenblatt") itself, and nothing leaves your browser. For other universities Claude Code can read it, but only after you have seen the text and agreed. You can also start without a transcript and tick off what you have passed.

### 3. Plan your semesters

A module is as tall as its credits, so you see at a glance when a semester gets too full. Drag modules where you want them, or use the keyboard. Here a failed exam finds its next attempt, and the plan adds up again:

![Dragging the failed exam into the summer semester completes the plan](docs/en/retake.gif)

### 4. Check what is missing

The degree check goes through every area of your degree: passed, planned, still open.

![The degree check: one bar per area with passed and planned modules, and the credits that are missing](docs/en/degree-check.png)

### 5. Know what you are getting into

Each module shows how others did in the exam, if your university publishes that. Next to it stands what the handbook says about earlier modules, in its own words and with the page. A recommendation is marked as one and never counts as a mistake in your plan.

![The page of the module Controlling: grade distribution, and a quote from the handbook marked as a recommendation](docs/en/module.png)

### 6. Try out grades

Move the sliders and see what a grade does to your final grade, or what you need for your goal. Modules you have not planned yet count too, and the page says where it had to assume a grade.

![The simulation: a slider for each open module and the expected final grade](docs/en/simulation.png)

## What it checks

| | Shown as |
|---|---|
| Credits per area and in total | missing credits |
| A failed exam without a next attempt | problem |
| A module whose required modules or credits are missing before it | problem |
| A semester with more credits than the model curriculum | note |
| A module planned outside the term it is offered in | note |
| A past module without a result, or more credits than an area needs | note |

**What it cannot check yet:** rules like "choose one of these fields" or "at least three electives from business". Each degree lists what it leaves out, and the app links to that list next to every result. A degree needs semesters, credits per area, and numeric grades where lower is better. Scanned PDFs without text cannot be read.

| Included | Modules | Model curriculum | Grade statistics | Dates |
|---|---|---|---|---|
| Münster, B.Sc. Betriebswirtschaftslehre, PO 2022 (start until summer 2026) | 100 | yes | 47 modules | winter 2026/27 |
| Heidelberg, B.Sc. Informatik, 2015 (amended 2022) | 117 | yes | no | no |

Yours is missing? [Add it](CONTRIBUTING.md), and the next student can choose it from the list.

## Where your data goes

- Your plan is stored in your browser and sent nowhere.
- The server only runs on your computer and only answers the app.
- Handbooks you upload go to Anthropic through your own Claude Code. It can read and write in one temporary folder, and has no commands and no internet, because an uploaded PDF could contain instructions.
- A transcript goes there only if you agree. Lines that look like a name, student number, date of birth or address are removed first. That does not catch everything, so you see and edit the exact text before it is sent.

## Who made this

I'm [Jakob](https://github.com/jakobjhartmann), a business student in Münster. I build my own software with AI coding agents, and Claude Code wrote most of this code.

Two mistakes shaped it. An earlier version treated every recommendation in the handbook as a prerequisite and warned about plans that were fine. In Münster the regulations demand no module before another, only 90 credits before the thesis. And an AI once copied 7 credits from a table where 4 were right, while every automatic check passed. That is why the app quotes the handbook and shows you what was read before it uses it.

## Under the hood

A degree is a JSON file in [`packs/`](packs). [`lib/pack/schema.ts`](lib/pack/schema.ts) defines the format once and produces the validation, the types and the JSON schema. The rules in [`lib/domain`](lib/domain) are pure functions: [`audit.ts`](lib/domain/audit.ts) takes a degree and a plan and returns what stands out. [`lib/transcript`](lib/transcript) reads transcripts, [`lib/server`](lib/server) runs Claude Code.

Next.js 16, React 19, TypeScript, Tailwind CSS 4, dnd-kit, zod, pdf.js, Vitest.

```bash
npm run dev     # for working on the code
npm run check   # everything CI runs
```

More: [contributing](CONTRIBUTING.md), [the format of a degree file](packs/README.md), [product notes](docs/PRD.md).

## Licence

The code is under the [MIT licence](LICENSE). It does not cover the facts in `packs/`, which come from the universities' published documents listed in each file. This project is not affiliated with any university. Your exam regulations always take precedence.
