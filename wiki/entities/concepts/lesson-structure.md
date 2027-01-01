# Lesson Structure

Each lesson is a single JSON document validated against `lessons/lesson.schema.json`; the schema forbids unknown fields, so the contract is exact.

## Required authoring fields

Every lesson declares `id` (`CE-{101|201|301|401|PHD}-NN`), `number` 1–30, `level`, `title`, `subtitle`, `estimatedMinutes`, `difficulty`, `prerequisites`, and 2–4 `outcomes` plus `concepts`. Pedagogical blocks are:

- `openingExample`, `businessLens`, `technicalLens` — short framing for mixed audiences.
- `content` — at least one `{heading, body}` section.
- `workedExample` — `{scenario, steps, result}`.
- `exercise` — progressive `guided`, `variation`, and `transfer` step lists.
- `misconception` — `{claim, selfCheck}`.
- `failureModes` — `{mode, signal, response}` entries.
- `lab` — `{type, title, description, data}` referenced by the shared lab renderer.
- `quiz` — `passingScore`, `sampleSize: 5`, and 8–10 questions.
- `sources` — at least one `{id, title, url?, reviewedAt?}`.
- `casePacks` — at least one case-pack slot (Northstar/Aster/Meridian).

## Question contract

Question `type` is `multiple-choice` (one correct option), `multi-select` (≥2 correct), `ordering` (exact `correctOrder`), `numeric` (`answer`, `tolerance`, `unit`), or `constructed-response` (`modelAnswer`, `rubric` criteria with positive, possibly fractional points; formative/self-assessed). Each question carries `id`, `cognitiveLevel` (`recall`, `application`, `analysis`, `failure`, `artifact`, `numeric`), `question`, `explanation`, `difficulty`, and `concept`.

## Authoring rules

Lesson banks normally hold 8 questions, except CE-301-16 and CE-401-20 with 9 (242 total). Final validation fixes approved IDs, titles, prerequisites, minutes, lab types, and per-bank counts. Constructed responses are labelled formative in the UI and never enter the scored sample. Sources must match `docs/sources/source-register.md` (F1–F6) or `docs/sources/topic-review-2026-12.md` (T-entries) by canonical URL and `reviewedAt`.

Labs are deterministic simulations using fictional case data, rendered by `js/labs.js` (28 types); Token’omics calculations live in `js/tokenomics.js`. See [Content Model](content-model.md) and [Assessment and Capstone](assessment-capstone.md).

Last updated: 2027-01-01 | Sources: lessons/lesson.schema.json, lessons/manifest.json, docs/IMPLEMENTATION.md, docs/sources/authoring-contracts.md, js/labs.js, js/tokenomics.js
