# Contributing

The most useful contribution is your own degree. You don't need to write code for it.

## Add a degree

1. Start the app, choose **Add another degree** and upload the module handbook, the regulations and the grade statistics. Or open this folder in Claude Code and type `/add-degree`, which also looks for the documents. Use public documents only.
2. **Compare at least ten modules with the handbook.** The app finds contradictions. It cannot see a number that was copied wrongly. In our own test the AI took 7 credits from a table where 4 were right, and every check passed.
3. Check every prerequisite of the type `required`. It has to quote a sentence that makes it a condition. A recommendation is `recommended`, however strong it sounds. Then read the regulations: if they say that modules have no admission requirements, they overrule the handbook.
4. Save the file as `packs/<id>.json`, run `npm run packs`, and open a pull request with all changed files.

No Git? Use the issue template “Request or offer a degree” and paste the file there.

### What belongs in a pack

Facts: names, credits, terms, prerequisites, numbers, dates and links to the sources. No descriptions copied from the handbook, no logos, no personal data. Never upload a transcript of records, not even as an example.

A pack must say in `limits` which rules of the degree the app does not check.

[`packs/README.md`](packs/README.md) explains the format.

## Change the code

```bash
npm install
npm run dev     # http://localhost:3000
npm run check   # everything CI runs
```

| Where | What |
|---|---|
| `lib/pack/schema.ts` | The format. JSON schema and types are derived from it |
| `lib/domain/` | Rules, grades and plan operations. Pure functions, no React, no texts |
| `lib/i18n/` | All texts. German is the source, TypeScript reports missing English ones |
| `lib/transcript/` | Readers for transcript PDFs. Münster has its own, everything else goes through `ai.ts` |
| `lib/server/` | Runs Claude Code for uploaded documents. Only reachable from the app itself |
| `lib/store.ts` | Everything the browser remembers |

A few things we hold on to:

- What students enter is stored in their browser. Nothing goes to an AI before the app has said so.
- Nothing about one university belongs in `lib/domain` or `components`. It goes into the pack.
- The app explains and never blocks a move. Red is for what keeps someone from the degree.
- A new rule needs a test and a finding text in both languages.

`node scripts/readme-images.mjs` renews the images in both READMEs. The comment at its top says how to start the app for it.
