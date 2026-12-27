# Context Engineering Implementation Guide

## Architecture

The course is a static vanilla HTML/CSS/JavaScript application with no runtime framework and no server-side component.

### Authoring and generated data

- `lessons/manifest.json` is the ordering authority. Its `levels` array contains level metadata and relative lesson JSON paths.
- `lessons/lesson.schema.json` and `scripts/validate-course.mjs` define and enforce the lesson/question contract. Default validation accepts partial courses; `--final` requires exactly 30 lessons and 242 questions.
- `scripts/build-course-data.mjs` validates manifest identity, order, paths, duplicates, and file drift, then deterministically writes `course-data.js`.
- The generated bundle assigns `globalThis.CONTEXT_COURSE` and includes all levels, lessons, questions, labs, and optional `capstone.json`. This supports HTTP, offline, and direct `file://` use.
- `npm run build:check` compares a fresh render with the committed bundle and never rewrites stale output.

### Runtime modules

| Module | Responsibility |
|---|---|
| `main.js` | DOM rendering, search, notes, glossary, theme, import/export, certificate dialog, and extension registry |
| `js/course.js` | Flattening, search, duration formatting, escaping, and conservative HTML allowlisting |
| `js/progress.js` | Local progress, pass-only completion, prerequisites, attempt bounds, review queue/schedule, and import validation |
| `js/navigation.js` | Hash parsing, adjacent lessons, and one guarded navigator for every navigation source |
| `js/quiz.js` | Deterministic sampling, all question-type scoring, review mode, and accessible quiz forms |
| `js/labs.js` | Twenty-eight lab configurations and a shared accessible form renderer |
| `js/tokenomics.js` | Attempt/trace tokens, cache subsets, latency, unit economics, and sensitivity analysis |
| `js/capstone.js` | Capstone score validation, risk rules, and independent-review self-audit |
| `js/study-tools.js` | Spaced review, due-review union, and local certificate model/renderer |
| `sw.js` | Versioned precache, old-cache cleanup, and offline fallback |

`window.ContextCourse.registerExtension(name, renderer)` connects quiz, lab, and capstone renderers without coupling them to the controller.

## Navigation and completion

`createNavigator.goTo` is the only lesson-opening path. Hash edits, sidebar clicks, search, previous/next, and startup all call the same `canAccess` callback. Unknown lessons return `unknown`; unmet prerequisites return `locked` and never render the target.

The first lesson is open. Every later lesson requires all prerequisites in `completedLessons`. `PHD-NANO` is a separate milestone earned through the Lesson 28 evidence-studio checklist, not an automatic consequence of opening that lesson. Progress percentage counts only real lessons, so the milestone does not inflate the denominator.

Only a passing quiz attempt completes a lesson. The pass comparison uses the raw earned/possible ratio, not the rounded display percentage; 59.5% does not pass a 60% threshold.

## Security and privacy

- Lesson HTML uses a conservative allowlist. Text is escaped, active blocks and unknown tags/attributes are dropped, and links require a strict single `https:` or `mailto:` href with no other attributes.
- Dynamic text is inserted with `textContent` wherever possible. No `eval`, remote script, runtime CDN, external AI API, or third-party analytics is used.
- Progress import validates format, course, version, lesson IDs, attempt shapes, notes, review schedule, and unsafe keys including `__proto__`, `prototype`, and `constructor`.
- Notes remain in textareas rather than being rendered as HTML. Import rejection leaves existing progress intact.
- Trace and certificate examples use fictional data. Real personal, confidential, or regulated data must not be entered.
- Service workers register only on HTTP(S), avoiding `file://` security errors. Direct file use remains available without offline installation.

## Assessment model

- Five questions are sampled with injectable RNG; bank order and answer keys are not mutated.
- Multiple-choice, exact-set multi-select, exact-order, numeric tolerance, and rubric-based constructed responses are supported.
- Constructed responses are formative self-assessments with model answers and visible labels. They are not independent assessment.
- Incorrect answers enter the review queue immediately. Correct answers advance 1/3/7-day intervals and can reappear when due.
- Capstone scoring validates all six criteria and enforces 18/24, no zero, C5 ≥ 2, and critical safety/privacy revision. `autoPassAllowed` is false.

## Labs and Token’omics

The 28-type registry covers every lesson. Shared form code supplies labelled native controls, submit actions, live result regions, and data/text alternatives. Evaluation uses fictional lesson data only.

Token’omics functions reconcile input/output/cache/tool categories and latency. Cached tokens are subsets, not additional tokens. Unit economics distinguishes model-bill cost per attempt, fully loaded cost per attempt, and cost per verified successful outcome. Zero successes returns `null`, not infinity. Current prices and charging semantics are excluded pending verification.

## Offline and deployment

`context-engineering-v1` precaches the shell, generated data, capstone, icon, manifest, and all runtime modules. Activation removes older `context-engineering-` caches. Navigation uses network-first with cached `index.html` fallback; other assets use cache-first with network update and fallback.

Deploy the repository to any static host. No application server, database, account system, or cloud sync is required. Export/import is the portability boundary.

## Accessibility

The field-manual theme uses semantic color tokens, editorial type, schematic grids, visible focus, 44px minimum controls, responsive drawers, reduced-motion rules, and print styles. Native labels, fieldsets, live regions, dialog names, skip links, and text alternatives are used throughout.

Automated axe scans cover ten desktop/mobile/dialog/theme states with zero reported violations. Manual screen-reader, dynamic-text, and mixed-audience reviews remain separate release gates.

## Known limits

- Labs are deterministic learning simulations, not live model or vendor integrations.
- There is no server-side progress sync, central certificate registry, or automated independent capstone grading.
- Automated tests do not replace human learner piloting, capstone calibration, legal/security/privacy review, or full manual accessibility review.
