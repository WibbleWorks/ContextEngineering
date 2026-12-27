# Context Engineering Implementation Guide

## Architecture

The course is a static vanilla HTML/CSS/JavaScript application with no runtime framework and no server-side component.

### Authoring and generated data

- `lessons/manifest.json` is the ordering authority. Its `levels` array contains level metadata and relative lesson JSON paths.
- `lessons/lesson.schema.json` and `scripts/validate-course.mjs` define and enforce the lesson/question contract. Default validation accepts partial courses; `--final` requires exactly 30 lessons and 242 questions.
- `scripts/build-course-data.mjs` validates manifest identity, order, paths, duplicates, and file drift, then deterministically writes `course-data.js`.
- The generated data bundle assigns `globalThis.CONTEXT_COURSE` and includes all levels, lessons, questions, labs, and optional `capstone.json`.
- `browser-entry.js` is the single runtime entry point. `scripts/build-browser-bundle.mjs` uses esbuild to generate the committed classic IIFE `course-bundle.js`, avoiding Chromium's native-module CORS restriction on direct `file://` pages.
- `npm run build` regenerates both files; `npm run build:check` compares fresh output with both committed bundles and never rewrites stale output.

### Runtime modules

| Module | Responsibility |
|---|---|
| `main.js` | DOM rendering, search, notes, glossary, theme, import/export, certificate dialog, and extension registry |
| `js/course.js` | Flattening, search, duration formatting, escaping, and conservative HTML allowlisting |
| `js/progress.js` | Local progress, durable completion evidence, pass-only completion, prerequisites, bounded attempt history, review queue/schedule, and consistent load/export/import validation |
| `js/navigation.js` | Hash parsing, adjacent lessons, and one guarded navigator for every navigation source |
| `js/quiz.js` | Deterministic sampling, all question-type scoring, review mode, and accessible quiz forms |
| `js/labs.js` | Twenty-eight lab configurations and a shared accessible form renderer |
| `js/tokenomics.js` | Attempt/trace tokens, cache subsets, latency, unit economics, and sensitivity analysis |
| `js/capstone.js` | Capstone self-audit and independent-review attestation UI |
| `js/capstone-shared.js` | Pure six-criterion rubric evaluation and capstone-evidence validation |
| `js/study-tools.js` | Spaced review, due-review union, and local certificate model/renderer |
| `sw.js` | Versioned precache, old-cache cleanup, and offline fallback |

`window.ContextCourse.registerExtension(name, renderer)` connects quiz, lab, and capstone renderers without coupling them to the controller.

## Navigation and completion

`createNavigator.goTo` is the only lesson-opening path. Hash edits, sidebar clicks, search, previous/next, and startup all call the same `canAccess` callback. Unknown lessons return `unknown`; unmet prerequisites return `locked` and never render the target.

The first lesson is open. Every later lesson requires all prerequisites in `completedLessons`. `PHD-NANO` is a separate milestone earned through the Lesson 28 evidence-studio checklist, not an automatic consequence of opening that lesson. Progress percentage counts only real lessons, so the milestone does not inflate the denominator.

Only a passing quiz attempt completes an ordinary lesson. Recording requires matching lesson context and validates the attempt before mutation or persistence. Review-queue and schedule changes are computed on the same cloned next-progress object and assigned only after all validation succeeds, so rejected attempts leave memory and storage unchanged. The pass comparison uses the raw earned/possible ratio, not the rounded display percentage; 59.5% does not pass a 60% threshold. Strict export errors are reported in the UI rather than escaping as uncaught page errors. An ordinary Lesson 30 quiz never completes `CE-PHD-30`: completion requires a separate attested independent-review record satisfying the capstone rubric. Certificate eligibility uses that same capstone evidence check. Imports also require passing-attempt evidence and prerequisite closure; invalid stored data is backed up and placed in read-only mode rather than silently overwritten.

## Security and privacy

- Lesson HTML uses a conservative allowlist. Text is escaped, active blocks and unknown tags/attributes are dropped, and links require a strict single `https:` or `mailto:` href with no other attributes.
- Dynamic text is inserted with `textContent` wherever possible. No `eval`, remote script, runtime CDN, external AI API, or third-party analytics is used.
- Progress load, export, and import validate format, course, version, lesson IDs, attempt shapes, raw score/pass consistency, nested concept scores, durable completion evidence, notes, review schedule, milestone/capstone evidence and attestation, prerequisite closure, and unsafe keys including `__proto__`, `prototype`, and `constructor`. The latest passing attempt is retained outside the rolling 50-attempt history; legacy passing attempts migrate into that evidence record.
- Capstone evidence includes all six scores, no-zero and critical-issue state, reviewer metadata, a persisted independent-attestation marker, and rubric-consistent totals. This is structural/evidence validation, not cryptographic proof of reviewer identity or independence; the local attestation must not be represented as verified human approval.
- Notes remain in textareas rather than being rendered as HTML. Import rejection leaves existing progress intact.
- Trace and certificate examples use fictional data. Real personal, confidential, or regulated data must not be entered.
- Service workers register only on HTTP(S), avoiding `file://` security errors. Direct file use remains available without offline installation.

## Assessment model

- Five questions are sampled with injectable RNG; bank order and answer keys are not mutated.
- Multiple-choice, exact-set multi-select, exact-order, numeric tolerance, and rubric-based constructed responses are supported.
- Constructed responses are formative self-assessments with model answers and visible labels. They are not independent assessment.
- Incorrect answers enter the review queue immediately. Correct answers advance 1/3/7-day intervals and can reappear when due.
- Capstone scoring validates all six criteria and enforces 18/24, no zero, C5 ≥ 2, and critical safety/privacy revision. `autoPassAllowed` is false. Self-audit alone does not record a pass; the separate **Record independent review** action requires reviewer metadata and independent attestation before recording local review evidence, which remains subject to human calibration and verification.

## Labs and Token’omics

The 28-type registry covers every lesson. Shared form code supplies labelled native controls, submit actions, live result regions, and data/text alternatives. Evaluation uses fictional lesson data only.

Token’omics functions reconcile input/output/cache/tool categories and latency. Token counts and latency components are non-negative integers in both pure functions and public lab evaluators. Cached tokens are subsets, not additional tokens. Unit economics distinguishes model-bill cost per attempt, fully loaded cost per attempt, and cost per verified successful outcome. Zero successes returns `null`, not infinity. Current prices and charging semantics are excluded pending verification.

## Offline and deployment

`context-engineering-v1` precaches eighteen local assets: the shell, generated data and classic runtime bundle, capstone, icon, manifest, and runtime modules. Activation removes older `context-engineering-` caches. Navigation and other same-origin GET assets use network-first with cached fallback, so returning online users receive updated files while offline users retain the last cached version. Direct `file://` use loads the classic bundle and does not register a service worker.

Deploy the repository to any static host. No application server, database, account system, or cloud sync is required. Export/import is the portability boundary.

## Accessibility

The field-manual theme uses semantic color tokens, editorial type, schematic grids, visible focus, 44px minimum controls, responsive drawers, reduced-motion rules, and print styles. Native labels, fieldsets, live regions, dialog names, skip links, and text alternatives are used throughout.

Automated axe scans cover ten desktop/mobile/dialog/theme states with zero reported violations. Manual screen-reader, dynamic-text, and mixed-audience reviews remain separate release gates.

## Known limits

- Labs are deterministic learning simulations, not live model or vendor integrations.
- There is no server-side progress sync, central certificate registry, or automated independent capstone grading.
- Legacy passing attempts migrate into durable evidence, but older completed IDs without supporting attempts are rejected into read-only recovery rather than silently trusted; users need an evidence-bearing export or must re-complete the affected lessons.
- Automated tests do not replace human learner piloting, capstone calibration, legal/security/privacy review, or full manual accessibility review.
