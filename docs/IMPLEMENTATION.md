# Context Engineering Implementation Guide

## Architecture

The course is a static vanilla HTML/CSS/JavaScript application with no runtime framework and no server-side component.

### Authoring and generated data

- `lessons/manifest.json` is the ordering authority. Its `levels` array contains level metadata and relative lesson JSON paths.
- `lessons/lesson.schema.json` and `scripts/validate-course.mjs` define and enforce the lesson/question contract. Default validation accepts partial courses; `--final` requires exactly 30 lessons, 242 questions, 1,500 minutes, the approved blueprint order/titles/prerequisites/durations/lab types, six lessons per level, and the approved per-bank question counts.
- `scripts/build-course-data.mjs` validates manifest identity, order, paths, duplicates, and file drift, then deterministically writes `course-data.js`.
- The generated data bundle assigns `globalThis.CONTEXT_COURSE` and includes all levels, lessons, questions, labs, and optional `capstone.json`, `nano-projects.json`, and `diagnostic.json`.
- `browser-entry.js` is the single runtime entry point. `scripts/build-browser-bundle.mjs` uses esbuild to generate the committed classic IIFE `course-bundle.js`, avoiding Chromium's native-module CORS restriction on direct `file://` pages.
- `npm run build` regenerates both files; `npm run build:check` compares fresh output with both committed bundles and never rewrites stale output. Check scripts run validation/drift checks before tests, and bundle tests build into isolated directories so they cannot repair committed drift.

### Runtime modules

| Module | Responsibility |
|---|---|
| `main.js` | DOM rendering, search, notes, glossary, theme, import/export, certificate dialog, and extension registry |
| `js/course.js` | Flattening, search, duration formatting, escaping, and conservative HTML allowlisting |
| `js/progress.js` | Durable attempt/completion evidence, proposal and nano artifacts, selected case, prerequisites, bounded history, and consistent load/export/import validation |
| `js/evidence-dates.js` | Strict ISO calendar/timestamp parsing, real-date checks, and future-evidence rejection |
| `js/evidence-text.js` | Meaningful artifact text checks and repeated-character/placeholder rejection |
| `js/review.js` | Review schedule validation, repetition/interval/due-date consistency, spaced intervals, and due-review selection |
| `js/navigation.js` | Hash parsing, adjacent lessons, and one guarded navigator for startup, direct edits, and every other navigation source |
| `js/quiz.js` | Deterministic sampling, all question-type scoring, review mode, and accessible quiz forms |
| `js/labs.js` | Twenty-eight lab configurations and a shared accessible form renderer |
| `js/tokenomics.js` | Attempt/trace tokens, cache subsets, latency, unit economics, and sensitivity analysis |
| `js/capstone.js` | Capstone self-audit and independent-review attestation UI |
| `js/capstone-shared.js` | Pure six-criterion rubric evaluation and capstone-evidence validation |
| `js/study-tools.js` | Strict shared-normalizer coursework-record eligibility and local record model/renderer |
| `sw.js` | Versioned precache, old-cache cleanup, and offline fallback |

`window.ContextCourse.registerExtension(name, renderer)` connects quiz, lab, and capstone renderers without coupling them to the controller.

## Navigation and completion

`createNavigator.goTo` is the only lesson-opening path. Hash edits, sidebar clicks, search, previous/next, and startup all call the same `canAccess` callback. Unknown lessons return `unknown`; unmet prerequisites return `locked` and never render the target.

The first lesson is open. Every later lesson requires all prerequisites in `completedLessons`. `PHD-NANO` requires the Lesson 28 artifact-based evidence studio, and Lesson 30 additionally requires an approved/revised Lesson 29 proposal record. Five nano-project artifact records are required for coursework-record eligibility but do not create extra lesson gates for Levels 101–401. Progress percentage counts only real lessons, so milestones do not inflate the denominator. Local capstone evidence never completes `CE-PHD-30`; independent capstone review remains external and unverified.

Only a passing quiz attempt completes an ordinary lesson. Recording requires matching lesson context, accessible prerequisites, five unique known question IDs, valid dates, and question-derived totals before mutation or persistence. Retaking an already completed lesson appends attempt history without moving its original completion evidence or invalidating downstream chronology. Recording case changes, proposal updates, or nano-project overwrites that would invalidate existing downstream evidence fails closed. Every controller persistence path validates the complete candidate with the strict loader before writing; failed quota/validation saves leave memory and storage unchanged and never report success, including read-only import recovery. Fixed-question and missed-question review helpers are formative, labelled as non-passing/not recorded toward completion, and cannot create completion evidence. Review-queue and schedule changes are computed on the same cloned next-progress object and assigned only after all validation succeeds, so rejected attempts leave memory and storage unchanged. The pass comparison uses the raw earned/possible ratio, not the rounded display percentage; 59.5% does not pass a 60% threshold. Strict export errors are reported in the UI rather than escaping as uncaught page errors. An ordinary Lesson 30 quiz never completes `CE-PHD-30`, and local capstone evidence never marks it complete locally: independent capstone review is external and unverified. Coursework-record eligibility requires all 29 taught lessons, all five nano-project artifacts, proposal evidence, and valid local capstone evidence satisfying the authoritative rubric; its model is titled “Certificate of Coursework Completion” and explicitly states that independent capstone assessment remains external. Artifact/detail evidence in proposal, nano, and capstone fields must contain meaningful non-placeholder text. Imports also require passing-attempt evidence and prerequisite closure; invalid stored data is backed up and placed in read-only mode rather than silently overwritten.

## Security and privacy

- Lesson HTML uses a conservative allowlist. Text is escaped, active blocks and unknown tags/attributes are dropped, and links require a strict single `https:` or `mailto:` href with no other attributes.
- Dynamic text is inserted with `textContent` wherever possible. No `eval`, remote script, runtime CDN, external AI API, or third-party analytics is used.
- Progress load, export, and import validate format, course, version, lesson IDs, five unique known question IDs, valid dates, raw score/pass consistency and question-derived totals, nested concept scores, durable completion evidence, notes, known review IDs/schedule, exact nano artifacts, proposal evidence, selected case, capstone evidence and attestation, prerequisite closure, and unsafe keys including `__proto__`, `prototype`, and `constructor`. The latest passing attempt is retained outside the rolling 50-attempt history; legacy passing attempts migrate into that evidence record.
- Capstone evidence includes all six scores, no-zero and critical-issue state, reviewer metadata, an explicit unverified-local attestation marker, `independentVerification: external-required`, meaningful dossier/defence/feedback/revision detail, and rubric-consistent totals checked against the authoritative 18/24, no-zero, C5 ≥ 2, critical-revision rule. This is structural/evidence validation, not cryptographic proof of reviewer identity or independence; the local attestation must not be represented as verified human approval.
- Notes remain in textareas rather than being rendered as HTML. Import rejection leaves existing progress intact.
- Trace and certificate examples use fictional data. Real personal, confidential, or regulated data must not be entered.
- Service workers register only on HTTP(S), avoiding `file://` security errors. Direct file use remains available without offline installation.

## Assessment model

- Five questions are sampled with injectable RNG; bank order and answer keys are not mutated. The Lesson 1 diagnostic is ungraded, offers option-specific support for each selected response, and never gates content or completion.
- Multiple-choice, exact-set multi-select, exact-order, numeric tolerance, and rubric-based constructed responses are supported.
- Constructed responses are formative self-assessments with model answers and visible labels. They are not independent assessment.
- Incorrect answers enter the review queue immediately. Correct answers advance 1/3/7-day intervals and can reappear when due.
- Capstone scoring validates all six criteria and the authoritative 18/24, no-zero, C5 ≥ 2, and critical safety/privacy revision pass rule. `autoPassAllowed` is false. Self-audit alone does not record a pass; the separate **Record local review evidence (unverified)** action requires dossier/defence/feedback/revision evidence and local attestation before recording local review evidence, which remains unverified and subject to external human calibration and verification.

## Labs and Token’omics

The 28-type registry covers every lesson. Shared form code supplies labelled native controls, submit actions, live result regions, and data/text alternatives. Evaluation uses fictional lesson data only.

Token’omics functions reconcile actual attempt/call records, input/output/cache/tool categories, linkage, outcomes, and latency without double counting cross-references. Token counts and latency components are non-negative integers in both pure functions and public lab evaluators. Cached tokens are subsets, not additional tokens. Unit economics includes model, review, rework, oversight, tool, and failure costs, derives unclassified outcome remainders, and distinguishes cost per attempt from cost per verified successful outcome. Zero successes returns `null`, not infinity. Current prices and charging semantics are excluded pending verification.

## Offline and deployment

`context-engineering-v1` precaches twenty-three local assets: the shell, generated data and classic runtime bundle, capstone, five nano-project specs, diagnostic, icon, manifest, review scheduling, evidence validation helpers, and runtime modules. Activation removes older `context-engineering-` caches. Navigation and other same-origin GET assets use network-first with cache writes awaited inside the response lifetime and `response.ok` checks. HTTP/errors fall back to the requested cached asset; HTML fallback is navigation-only. Returning online users receive updated files while offline users retain the last cached version. Direct `file://` use loads the classic bundle and does not register a service worker.

Deploy the repository to any static host. No application server, database, account system, or cloud sync is required. Export/import is the portability boundary.

## Accessibility

The field-manual theme uses semantic color tokens, editorial type, schematic grids, visible focus, 44px minimum controls and summaries, responsive drawers, reduced-motion rules, and print styles. Closed mobile drawers are inert; open drawers trap focus and make background regions inert. Preformatted alternatives wrap or scroll within their containers, and placeholders retain full opacity. Native labels, fieldsets, live regions, dialog names, skip links, and text alternatives are used throughout.

Automated axe scans cover ten desktop/mobile/dialog/theme states with zero reported violations. Manual screen-reader, dynamic-text, and mixed-audience reviews remain separate release gates.

## Known limits

- Labs are deterministic learning simulations, not live model or vendor integrations.
- There is no server-side progress sync, central certificate registry, or automated independent capstone grading. Proposal, nano-project, case-protection, and capstone attestations are local unverified records, not independent human approval.
- Seven mandatory source topics have bounded AI-assisted review closure; five prioritized vendor/market/obligations rows and other lesson-specific reviews remain OPEN in `docs/sources/lesson-currency-matrix.md`.
- Structurally valid legacy passing attempts migrate into durable evidence; rounded-only records lacking required question evidence and older completed IDs without supporting attempts are rejected into read-only recovery rather than silently trusted. Users need an evidence-bearing export or must re-complete the affected lessons.
- Automated tests do not replace human learner piloting, capstone calibration, legal/security/privacy review, or full manual accessibility review.
