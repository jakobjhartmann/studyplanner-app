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
- **Red means: this keeps you from the degree.** Everything else is a note. A plan without problems is quiet.
- **Never claim more than the source.** A recommendation is quoted, with its page, and never treated as a rule. Every pack lists the rules it does not cover.
- **Never take over something unseen.** Every line of a transcript is shown first, next to the totals of the exam office.
- **Keep data private.** The app runs on the student's computer. Plans stay in the browser. What goes to an AI is said before it goes.

## What the plan is checked against

| Rule | Comes from | Severity |
|---|---|---|
| Required credits per area and in total | `areas`, `credits` | missing credits |
| Failed modules need another attempt | the student's plan | problem |
| Prerequisites that are a condition | `requires`, type `required` | problem |
| Credits needed before a module, such as the thesis | `minCredits` | problem, or a note if it can still work out |
| Load above the fullest semester of the model curriculum | `curriculum` | note |
| First attempts in the term the module is offered | `term` | note |
| Results for semesters that are over | the student's plan | note |
| More credits in an area than it needs | `areas` | note |

Load and term are notes because more than 30 credits are allowed, and many exams also run in the other term.

## Why it runs on the student's computer

Reading any handbook needs an AI. A hosted version would need accounts, an AI bill and a place for other people's transcripts. On the student's computer, their own Claude Code does the reading, and there is nothing to host or to leak. The result is still a file that can be checked, corrected and shared.

## Deliberately left out

Accounts, payments, sync, automatic planning.

## Next

1. Tracks and minors ("choose one of these fields"). The Heidelberg pack shows why this matters most.
2. Alternatives among prerequisites.
3. More transcript readers.
