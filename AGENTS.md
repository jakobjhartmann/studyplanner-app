# StudyPlanner

A degree planner that students run on their own computer. Each degree is one JSON file in `packs/`. The app contains no knowledge about any university.

## When someone opens this repository

Most people who download it want to plan their own degree. If they greet you, ask what this is, ask how it works, or say where they study, explain it in two sentences and offer to set it up for them: ask which university they are at and what they study, and offer to find the module handbook and grade statistics for them. Then follow `.claude/skills/add-degree/SKILL.md`.

If they come with a programming task, skip this and work on the task.

## Working on the code

- "Start StudyPlanner" means: `npm install` if `node_modules` is missing, then `npm start` in the background. It builds if needed and opens http://localhost:3000. Keep the port, because the browser stores plans per address.
- `npm run dev` is for working on the code, `npm run check` runs everything CI runs.
- `lib/domain/` holds pure functions. No React, no texts, nothing about a single university.
- `lib/pack/schema.ts` is the only definition of the format. Run `npm run packs` after changing it or any pack, and commit the generated files.
- Texts live in `lib/i18n/de.ts` and `en.ts`. Every text needs both.
- What a handbook recommends is not a requirement. Only what the regulations refuse may show up as a problem in a plan. If handbook and regulations disagree, the regulations win.
- The local server (`lib/server/`) does one thing: it has Claude Code read documents the student uploads. It answers only the app itself, and Claude Code gets one temporary folder and no other tools than reading and writing there.
- What students enter is stored in their browser. A transcript only goes to Claude Code after they have seen the text and agreed.
- Never commit transcripts, handbooks or anything personal.

`CONTRIBUTING.md` has the details, `packs/README.md` explains the format.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
