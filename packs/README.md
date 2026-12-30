# Study packs

A study pack is one JSON file that describes one degree. The app contains no other knowledge about universities.

The format is `studypack/1`, defined in [`lib/pack/schema.ts`](../lib/pack/schema.ts). For editors there is a generated [JSON schema](studypack.schema.json).

| Field | Required | Content |
|---|---|---|
| `university`, `degree`, `short`, `regulation` | yes | Names and the version of the regulations |
| `credits` | yes | Total, recommended per semester, sum of the grade weights if it differs |
| `areas` | yes | Up to 12 groups with their required credits. Together they add up to the total |
| `modules` | yes | Name, credits, area, and if known: term, prerequisites, grade weight |
| `sources`, `retrieved` | yes | Where the data comes from and when it was read |
| `english` | | University, degree, short name and regulations in English, for the English app |
| `validFor` | | First and last semester in which students started under these regulations |
| `grades` | | Passing grades and the failing grade. Default: 1.0 to 4.0 and 5.0. `cut: true` if the final grade keeps one decimal and the rest is cut off |
| `curriculum` | | Official model plan by start term. Lets students prefill their plan |
| `statistics` | | Grade distributions by module |
| `deadlines`, `checklist` | | Dates, and steps for the first semester. Without them the app hides the page |
| `demo` | | A fictional student |
| `transcript` | | Name of a built-in reader for transcript PDFs. Without one, Claude Code reads the transcript if the student agrees |
| `limits` | | Rules the app does not check for this degree |

`requires` is what the handbook says about earlier modules. `required` if it is a condition for taking the module, `recommended` if the entry only recommends or asks for knowledge. `attendance: true` if having attended is enough. Add `quote` with the exact words and `page`. The app treats only `required` with `modules` as a rule. `note` explains a quote that would mislead on its own.

`minCredits` is the number of credits a student needs before the module, for example 120 before the thesis. It also takes `quote` and `page`.

`nameEn` is the English module title, if the handbook prints one. `name` stays as printed, because transcripts are matched by it. `quoteEn` is a translation of the quote; the English app shows it and says that it is one.

Texts that students read can be a string or `{ "de": "…", "en": "…" }`.

```bash
npm run packs                    # validate all packs, renew registry.ts and the schema
npm run packs -- path/to/file    # validate a single file
```

## What is checked

References between modules, sums per area, enough modules in every area, grade distributions of the right length, date order, links, unknown fields. The check does not know the handbook. A wrong number that fits everywhere passes, so compare with the source.

## What the format cannot express yet

- "Choose one of these fields": tracks, minors and focus areas
- Alternatives among prerequisites ("one of these three modules")
- Minimums within an elective area ("at least three of these from business")
- Trimesters, and grades where higher is better

## Bundled packs

**Münster, B.Sc. Betriebswirtschaftslehre.** 100 modules from the module handbook of December 2022, corrected by the exam regulations in the version of July 2023: three modules were added, one was renamed, some numbers changed. The handbook calls Data Science 1 and 2 a requirement for "Empirische Wirtschaftsforschung", but § 9 (4) of the regulations demands no module before another, so the pack treats it as a recommendation. 173 grade distributions for 47 modules from the published exam statistics, winter 2022/23 to summer 2025. A distribution was only accepted if its counts add up to the published number of participants and reproduce the published average. Twelve rows failed that check and were left out. The required credits per area are derived from the two official curricula.

**Heidelberg, B.Sc. Informatik.** Converted by an AI model with the instructions in this repository, then revised after the instructions were improved. 14 modules were compared with the handbook in detail.
