# Content Model

Authoring sources are JSON under `lessons/` plus three root specification files; browser files are generated, never hand-edited.

## Source files

- **`lessons/manifest.json`** — ordering authority: course title/version and storage key (`contextEngineeringCourseProgress`), plus five levels (`101`, `201`, `301`, `401`, `PhD`) each with name, passing score, and six relative lesson paths.
- **`lessons/lesson.schema.json`** — JSON Schema contract for a lesson (required fields, question type conditionals, source/non-empty constraints). See [Lesson Structure](lesson-structure.md).
- **`lessons/{101,201,301,401,phd}/*.json`** — 30 authored lessons (`CE-101-01` … `CE-PHD-30`).
- **`capstone.json`** — independent capstone definition: 12 dossier requirements D1–D12, six rubric criteria C1–C6, pass rule, defence checklist, business/technical artifact options, case safety minimums; `assessmentMode: independent-human-review-required`, `autoPassAllowed: false`.
- **`nano-projects.json`** — five artifact-based integrative projects anchored to lessons CE-101-06, CE-201-12, CE-301-18, CE-401-24, and CE-PHD-28; each has checklist, failure signatures, extension, evidence options, required artifact fields.
- **`diagnostic.json`** — ungraded, non-locking starting diagnostic with four areas.

## Generated artifacts

- **`course-data.js`** — deterministic data bundle emitted by `scripts/build-course-data.mjs`; assigns `globalThis.CONTEXT_COURSE` including levels, lessons, questions, labs, and optional capstone/nano/diagnostic data. Header warns “DO NOT EDIT”.
- **`course-bundle.js`** — minified classic IIFE runtime built from `browser-entry.js` via esbuild (`scripts/build-browser-bundle.mjs`). Classic format avoids native-module CORS restrictions on `file://`.

## Validation modes

`scripts/validate-course.mjs` accepts prerequisite-closed sparse partial courses by default (with level-local numbering) and enforces exact final totals with `--final`: 30 lessons, 242 questions, 1,500 minutes, approved IDs/titles/prerequisites/durations/lab types, six lessons per level, and per-bank question counts. Both builders support `--check` drift detection without rewriting. See [Build and Authoring Scripts](../tools/build-scripts.md) and [Progress and Evidence](progress-evidence.md).

Last updated: 2027-01-01 | Sources: lessons/manifest.json, lessons/lesson.schema.json, capstone.json, nano-projects.json, diagnostic.json, docs/IMPLEMENTATION.md, docs/sources/authoring-contracts.md
