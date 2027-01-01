# Build and Authoring Scripts

Three Node ESM scripts under `scripts/` implement validation and deterministic generation; `package.json` wires them to npm commands.

## `scripts/validate-course.mjs`

- Exports `APPROVED_LESSONS` (IDs, levels, numbers, titles, minutes, prerequisites, lab types, question counts) and enforces the lesson/question contract.
- Default mode validates prerequisite-closed partial/sparse authoring slices with level-local numbering; `--final` requires exact final totals (30 lessons, 242 questions, 1,500 minutes), approved order/titles/prerequisites/durations/lab types, six lessons per level, and approved bank question counts.
- Run via `npm run validate` / `npm run validate:final`.

## `scripts/build-course-data.mjs`

- Defines level metadata (IDs `101`–`PhD`, names, passing scores 60/70/75/80/80, start numbers) and validates manifest identity, order, paths, duplicates, and duplicates across lesson files.
- Expands manifest paths in order and writes the deterministic `course-data.js` bundle assigning `globalThis.CONTEXT_COURSE` (levels, lessons, questions, labs, optional capstone/nano/diagnostic data). The header warns not to edit it.
- `--check` compares fresh output to the committed file and fails on drift; it never rewrites.

## `scripts/build-browser-bundle.mjs`

- Uses esbuild on `browser-entry.js` to emit a minified classic IIFE (`platform: browser`, `target: es2020`) at `course-bundle.js`; `COURSE_BUNDLE_OUTFILE` overrides the output path for isolated tests.
- `--check` verifies committed bundle drift without writing.

## Authoring workflow

Edit lesson JSON, `lessons/manifest.json`, `capstone.json`, `nano-projects.json`, or `diagnostic.json`; never edit generated bundles. Then run `npm run validate:final`, `npm run build`, `npm run build:check`, and `npm test` (see `README.md`). Rebuild both outputs whenever authored data changes, and keep tests from repairing committed drift. Related: [Content Model](../concepts/content-model.md), [Test Harness](test-harness.md), [Validation and Release Gates](../concepts/validation-release-gates.md).

Last updated: 2027-01-01 | Sources: scripts/validate-course.mjs, scripts/build-course-data.mjs, scripts/build-browser-bundle.mjs, package.json, README.md, docs/IMPLEMENTATION.md
