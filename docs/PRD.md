# Product requirements

## Who it is for

Students who have passed some modules, failed one or two, and plan the rest in their heads or in a spreadsheet. The first version was built for Business in Münster. Since version 3 the app takes any degree that fits the study pack format.

## Jobs

1. After a failed exam, find the semester for the next attempt.
2. Know at any time whether the plan still leads to a complete degree, and when.
3. See what a grade means for the final grade before the exam, not after.
4. Not miss a registration deadline.
5. Bring a degree the app does not know yet, without writing code.

## Principles

- **Show the load, don't describe it.** Height is credits. No scores, no badges.
- **Speak up only when something is wrong.** Red is reserved for conflicts. A plan without problems is quiet.
- **Explain every hint.** Each finding names the modules involved and what to do.
- **Never claim more than the source.** Recommendations are called recommendations. Every pack lists the rules it does not cover.
- **Keep data private.** Transcripts, plans and imported packs stay in the browser. There is no server.

## What the plan is checked against

| Rule | Comes from |
|---|---|
| Required credits per area and in total | `areas`, `credits` |
| Recommended load per semester | `credits.perSemester` |
| Prerequisites come first | `requires`, as recommended or required |
| First attempts only in the term the module is offered | `term` |
| Failed modules need another attempt | the student's plan |

If the official curriculum contradicts one of the handbook's own recommendations, the curriculum wins. The same goes for the load: a semester counts as too full once it exceeds the fullest one in the curriculum.

## Why a file and not an upload

Reading any handbook automatically would need a server, an AI provider and an answer to what happens when it reads something wrong. A file moves that step to a tool students already have. The app does what it can do reliably: check the result and name every contradiction. The file can be reviewed, corrected and shared.

## Deliberately left out

Accounts, payments, sync, automatic planning.

## Next

1. Tracks and minors ("choose one of these fields"). The Heidelberg pack shows why this matters most.
2. Alternatives among prerequisites.
3. More transcript readers.
