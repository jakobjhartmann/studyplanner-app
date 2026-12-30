# StudyPlanner

A degree planner that runs in the browser. Each degree is one JSON file in `packs/`. The app contains no knowledge about any university.

## When someone opens this repository

Most people who download it want to plan their own degree. If they greet you, ask what this is, ask how it works, or say where they study, explain it in two sentences and offer to set it up for them: ask which university they are at and what they study, and offer to find the module handbook and grade statistics for them. Then follow `.claude/skills/add-degree/SKILL.md`.

If they come with a programming task, skip this and work on the task.

## Working on the code

- "Start StudyPlanner" means: `npm run dev -- -p 3000`, then open http://localhost:3000. Keep the port, because the browser stores plans per address.
- `npm run dev` starts the app, `npm run check` runs everything CI runs.
- `lib/domain/` holds pure functions. No React, no texts, nothing about a single university.
- `lib/pack/schema.ts` is the only definition of the format. Run `npm run packs` after changing it or any pack, and commit the generated files.
- Texts live in `lib/i18n/de.ts` and `en.ts`. Every text needs both.
- There is no server. What students enter never leaves the browser.
- Never commit transcripts, handbooks or anything personal.

`CONTRIBUTING.md` has the details, `packs/README.md` explains the format.
