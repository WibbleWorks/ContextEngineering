# Raw Source Index — Bootstrap 2027-01-01

Repo: `ContextEngineering`
Source commit: `bfd3d3aa6ef2706f3f2e95e3bb8b099f91216dc8`
Purpose: immutable record of files consulted when compiling the initial wiki.

## Files consulted

- `README.md` — project overview, run instructions, project map, authoring workflow, privacy/status.
- `package.json` — scripts (`validate`, `validate:final`, `build`, `build:check`, `check`, `check:final`) and dev dependencies.
- `docs/IMPLEMENTATION.md` — architecture, module responsibilities, navigation, security, assessment, labs, offline, accessibility, known limits.
- `docs/RELEASE_GATE.md` — technical GO status, evidence matrix, open human gates, release rule.
- `docs/VALIDATION.md` — recorded 640-test gate evidence, coverage, resolved defects, review boundary.
- `docs/curriculum/context-engineering-blueprint.md` — working definition, audience, levels, assessment and lesson conventions.
- `docs/curriculum/assessment-framework.md` — assessment principles, diagnostic, bank design.
- `docs/curriculum/coverage-matrix.md` — requirement-to-lesson traceability.
- `docs/curriculum/shared-case-packs.md` — fictional case packs and evolution stages.
- `docs/curriculum/validation-report.md` — structural curriculum validation record.
- `docs/plans/2026-12-27-context-engineering-course-design.md` — validated design decisions and scope.
- `docs/plans/2026-12-27-context-engineering-implementation.md` — implementation plan and global constraints.
- `docs/sources/authoring-contracts.md` — partial-course and fractional-rubric contract rulings.
- `docs/sources/source-register.md` — F1–F6 foundational source metadata.
- `docs/sources/verification-2026-12.md` — claim review matrix and exclusions.
- `docs/sources/topic-review-2026-12.md` — bounded topic review dispositions.
- `docs/sources/lesson-currency-matrix.md` — per-lesson currency status.
- `lessons/manifest.json` — course metadata, five levels, pass marks, lesson order.
- `lessons/lesson.schema.json` — lesson/question JSON Schema.
- `lessons/*/*.json` — lesson IDs, titles, minutes, lab types, question counts, prerequisites.
- `capstone.json` — dossier requirements, rubric criteria, pass rule, attestation settings.
- `nano-projects.json` — five nano-projects, anchors, artifact fields.
- `diagnostic.json` — ungraded diagnostic metadata.
- `scripts/validate-course.mjs` — validator and approved lesson table.
- `scripts/build-course-data.mjs` — deterministic data bundle builder.
- `scripts/build-browser-bundle.mjs` — esbuild IIFE runtime builder.
- `sw.js` — precache list, cache version, network-first and fallback logic.
- `js/*` and `main.js` — module names and responsibilities inspected for architecture notes.
- `.github/workflows/course.yml` — CI validation and gate steps.
- Git history (`git log`, commit `4292ba9`, merge `bfd3d3a`) — review references and branch status.

Last updated: 2027-01-01 | Sources: git commit bfd3d3aa6ef2706f3f2e95e3bb8b099f91216dc8
