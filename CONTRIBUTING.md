# Contributing

The most useful contribution is your own degree. You don't need to write code for it.

## Add a degree

1. Get the module handbook and, if you can find them, the exam regulations and grade statistics. Use public documents only.
2. Open the app, go to **Degree** and copy the instructions. Send them to an AI model together with the PDFs. The instructions are also in [`public/studypack-prompt.md`](public/studypack-prompt.md).
3. Open the resulting file in the app. It lists everything that does not add up. Send that list back to the AI until the file opens.
4. **Compare at least ten modules with the handbook.** The app finds contradictions. It cannot see a number that was copied wrongly. In our own test the AI took 7 credits from a table where 4 were right, and every check passed.
5. Save the file as `packs/<id>.json`, run `npm run packs`, and open a pull request with all changed files.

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
| `lib/transcript/` | One reader per university for transcript PDFs. So far only Münster |
| `lib/store.ts` | Everything the browser remembers |

A few things we hold on to:

- The app has no server. What students enter never leaves their browser.
- Nothing about one university belongs in `lib/domain` or `components`. It goes into the pack.
- The app gives hints and explains them. It never blocks a move.
- A new rule needs a test and a finding text in both languages.

`node scripts/readme-images.mjs` renews the images in the README.
