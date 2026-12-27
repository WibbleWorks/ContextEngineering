# Context Engineering Course Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement the validated 30-lesson Context Engineering design as a complete, accessible, offline-capable static course with full content, 242 quiz questions, interactive labs, independent capstone assessment, source records, and automated verification.

**Architecture:** JSON files under `lessons/` are the authoring source of truth. A Node script validates them and generates a committed `course-data.js` bundle so the vanilla browser application also works from `file://` and offline. Pure JavaScript modules handle navigation, progress, quiz sampling/scoring, and Token’omics calculations; a small DOM controller renders the course. Playwright and axe-core are development-only browser/accessibility test tools.

**Tech Stack:** Vanilla HTML/CSS/JavaScript, JSON, Node.js built-in `node:test`, Playwright, `@axe-core/playwright`, service worker, localStorage. No runtime framework, account system, cloud database, or paid API.

**Spec:** `docs/plans/2026-12-27-context-engineering-course-design.md` and `docs/curriculum/context-engineering-blueprint.md`.

---

## Global Constraints

- Exactly 30 lessons in the approved order, five levels of six, preserving blueprint IDs, titles, prerequisites, and estimated minutes.
- Exactly 242 full quiz questions: 48 in Level 101, 48 in 201, 49 in 301, 49 in 401, and 48 in PhD. Lessons CE-301-16 and CE-401-20 have nine; every other lesson has eight.
- Five questions sampled per attempt. Pass marks: 60% (101), 70% (201), 75% (301), 80% (401), 80% (PhD). Only passing attempts complete lessons.
- Every bank has at least two recall, three application, one analysis/trade-off, one misconception/failure, and one artifact/numeric item. Every question has an explanation, concept tag, and difficulty.
- Centralise prerequisite enforcement in the navigation controller, including direct hash, search, previous/next, and review links. Progress denominator includes all 30 lessons.
- Use `contextEngineeringCourseProgress` for localStorage, `context-engineering-progress.json` for exports, and `context-engineering-v1` for the service-worker cache.
- Business and technical lenses, concrete examples, worked examples, progressive exercises, misconceptions/self-checks, failure modes, labs, and sources are required in every lesson.
- Token’omics examples must reconcile arithmetically. Do not invent current vendor prices, context limits, charging semantics, API support, or standards status.
- Use fictional/sanitised case data only. Notes and imported progress must be treated as untrusted input; lesson HTML is allowlisted/sanitised before rendering.
- Keyboard operation, visible focus, 44×44px touch targets, text alternatives, reduced motion, responsive layouts, and WCAG AA contrast are release requirements.
- Visual direction: technical field manual — warm paper, dark ink, editorial display type, schematic grids, restrained teal/orange signals, no emoji icons or generic purple-gradient dashboard styling.
- No real human learner pilot or capstone calibration may be claimed without evidence. If that remains the only gate, report it explicitly rather than fabricating completion.

## Pre-flight Interface Rows

| Producer | Consumer | Interface/check |
|---|---|---|
| Task 1 schema/validator | Tasks 2–7 | Manifest and lesson JSON shape, question distribution, partial-course validation |
| Task 2 build pipeline | Tasks 3–13 | Manifest ordering and generated `course-data.js`; `--check` drift detection |
| Tasks 3–7 content | Tasks 8–13 | Stable lesson IDs and structured fields consumed by runtime, labs, quizzes, and browser tests |
| Task 8 navigation/progress | Tasks 9–13 | Pure helpers plus DOM controller hooks; centralized prerequisite decisions |
| Task 9 quiz engine | Tasks 11–13 | Sampling, scoring, review, missed-question queue, pass-only completion |
| Task 10 labs | Tasks 11–13 | Lab type registry and accessible controls using lesson `lab` data |
| Task 12 source audit | Task 13 | Dated claims register and any content corrections covered by tests |

## Task 1: Lesson schema, validator, and test harness

**Files:**
- Create: `package.json`
- Create: `lessons/lesson.schema.json`
- Create: `scripts/validate-course.mjs`
- Create: `tests/validate-course.test.mjs`
- Create: `tests/fixtures/valid-lesson.json`
- Modify: `.gitignore`

**Step 1: Write failing validator tests**

Cover valid partial courses, duplicate IDs, noncontiguous numbers, invalid prerequisites, wrong level pass marks, missing lesson fields, invalid question types, wrong correct-answer counts, and invalid cognitive distribution. Include a `--final` assertion for exactly 30 lessons and 242 questions.

**Step 2: Run tests and verify RED**

Run: `node --test tests/validate-course.test.mjs`
Expected: FAIL because the validator/module does not exist.

**Step 3: Implement schema, validator, and package scripts**

Use Node built-ins only. Support partial authoring by default and strict final validation with `--final`. Add `test`, `validate`, `validate:final`, and `check` scripts. Ignore `.superpowers/`, `node_modules/`, test results, and local secrets.

**Step 4: Run tests and verify GREEN**

Run: `npm test`
Expected: PASS, 0 failures.

**Step 5: Commit**

`git add package.json lessons/lesson.schema.json scripts/validate-course.mjs tests/validate-course.test.mjs tests/fixtures/valid-lesson.json .gitignore && git commit -m "test: add course schema and validator"`

## Task 2: Manifest and generated data bundle

**Files:**
- Create: `lessons/manifest.json`
- Create: `scripts/build-course-data.mjs`
- Create: `course-data.js` (generated)
- Create: `tests/build-course-data.test.mjs`

**Step 1: Write failing build tests**

Cover manifest order, level metadata, deterministic output, partial courses, malformed JSON, and `--check` drift detection.

**Step 2: Run and verify RED**

Run: `node --test tests/build-course-data.test.mjs`
Expected: FAIL because the builder does not exist.

**Step 3: Implement builder and initial manifest**

Create all five level definitions with empty `lessons` arrays for incremental authoring. Generate `globalThis.CONTEXT_COURSE` deterministically from JSON. Add `build` and `build:check` package scripts.

**Step 4: Run and verify GREEN**

Run: `npm run validate && npm run build && npm run build:check && npm test`
Expected: PASS, 0 failures; generated file contains zero lessons initially.

**Step 5: Commit**

`git add lessons/manifest.json scripts/build-course-data.mjs course-data.js tests/build-course-data.test.mjs package.json && git commit -m "feat: add course data build pipeline"`

## Tasks 3–7: Author full lesson levels

For each level, write the level test first and watch it fail because the six lesson files are absent. Then author the JSON and append manifest entries in blueprint order. Run the level test, validator, builder, drift check, and complete Node suite before committing.

Every lesson must contain structured outcomes, opening example, business/technical lenses, substantive `content` HTML, why-focused worked example, guided/variation/transfer exercise, misconception/self-check, failure modes, an accessible lab specification with fictional data, sources/currency notes, and the full question bank. Use only the schema question types from Task 1. Preserve the exact blueprint title, ID, prerequisites, and minutes.

### Task 3: Level 101 — Lessons 1–6

**Files:**
- Create: `lessons/101/CE-101-01.json` through `lessons/101/CE-101-06.json`
- Create: `tests/content-101.test.mjs`
- Modify: `lessons/manifest.json`
- Modify: `course-data.js` (generated)

Author Lessons 1–6 exactly as specified in blueprint Level 101. Require 48 full questions and 200 total minutes.

Run: `node --test tests/content-101.test.mjs` → RED before authoring; then `npm run validate && npm run build && npm run build:check && npm test` → PASS.

Commit: `git add lessons/101 lessons/manifest.json course-data.js tests/content-101.test.mjs && git commit -m "content: author context engineering foundations"`

### Task 4: Level 201 — Lessons 7–12

**Files:**
- Create: `lessons/201/CE-201-07.json` through `lessons/201/CE-201-12.json`
- Create: `tests/content-201.test.mjs`
- Modify: `lessons/manifest.json`
- Modify: `course-data.js` (generated)

Author Lessons 7–12 exactly as specified in blueprint Level 201. Require 48 new full questions, 235 level minutes, and 96 cumulative questions.

Run: `node --test tests/content-201.test.mjs` → RED before authoring; then `npm run validate && npm run build && npm run build:check && npm test` → PASS.

Commit: `git add lessons/201 lessons/manifest.json course-data.js tests/content-201.test.mjs && git commit -m "content: author intermediate context practices"`

### Task 5: Level 301 — Lessons 13–18

**Files:**
- Create: `lessons/301/CE-301-13.json` through `lessons/301/CE-301-18.json`
- Create: `tests/content-301.test.mjs`
- Modify: `lessons/manifest.json`
- Modify: `course-data.js` (generated)

Author Lessons 13–18 exactly as specified in blueprint Level 301. Require 49 new full questions, including nine in Token’omics I, 270 level minutes, and 145 cumulative questions. Independently verify the 44,000-input-token and 3,000-output-token example.

Run: `node --test tests/content-301.test.mjs` → RED before authoring; then `npm run validate && npm run build && npm run build:check && npm test` → PASS.

Commit: `git add lessons/301 lessons/manifest.json course-data.js tests/content-301.test.mjs && git commit -m "content: author advanced context architecture"`

### Task 6: Level 401 — Lessons 19–24

**Files:**
- Create: `lessons/401/CE-401-19.json` through `lessons/401/CE-401-24.json`
- Create: `tests/content-401.test.mjs`
- Modify: `lessons/manifest.json`
- Modify: `course-data.js` (generated)

Author Lessons 19–24 exactly as specified in blueprint Level 401. Require 49 new full questions, including nine in Token’omics II, 265 level minutes, and 194 cumulative questions. Independently verify the 160/80 = 2.0 successful-outcome example.

Run: `node --test tests/content-401.test.mjs` → RED before authoring; then `npm run validate && npm run build && npm run build:check && npm test` → PASS.

Commit: `git add lessons/401 lessons/manifest.json course-data.js tests/content-401.test.mjs && git commit -m "content: author expert context operations and strategy"`

### Task 7: PhD — Lessons 25–30 and capstone

**Files:**
- Create: `lessons/phd/CE-PHD-25.json` through `lessons/phd/CE-PHD-30.json`
- Create: `capstone.json`
- Create: `tests/content-phd.test.mjs`
- Modify: `lessons/manifest.json`
- Modify: `course-data.js` (generated)

Author Lessons 25–30 exactly as specified in blueprint PhD. Require 48 new full questions, 530 level minutes, and 242 cumulative questions. Encode the 12 dossier requirements, six 0–4 rubric criteria, 18/24 pass rule, no-zero rule, C5 risk minimum of 2, defence checklist, and business/technical artifact options in `capstone.json`.

Run: `node --test tests/content-phd.test.mjs` → RED before authoring; then `npm run validate:final && npm run build && npm run build:check && npm test` → PASS with exactly 30 lessons and 242 questions.

Commit: `git add lessons/phd capstone.json lessons/manifest.json course-data.js tests/content-phd.test.mjs && git commit -m "content: author research track and independent capstone"`

## Task 8: Application shell, navigation, and progress

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `main.js`
- Create: `js/course.js`
- Create: `js/progress.js`
- Create: `js/navigation.js`
- Create: `tests/progress.test.mjs`
- Create: `tests/navigation.test.mjs`
- Create: `tests/shell.test.mjs`

**Step 1: Write failing tests**

Cover all-lesson progress denominator, pass-only completion, export/import validation, unique storage key, contiguous prerequisites, direct-hash/search bypass attempts, locked-lesson rendering, previous/next behavior, resume, and required accessible shell landmarks.

**Step 2: Run and verify RED**

Run: `node --test tests/progress.test.mjs tests/navigation.test.mjs tests/shell.test.mjs`
Expected: FAIL because modules/shell do not exist.

**Step 3: Implement minimal shell and pure modules**

Build the technical-field-manual responsive shell, level sidebar, lesson pane, search, mobile drawer, theme toggle, and local progress controller. Sanitise/allowlist lesson HTML and treat imported progress as untrusted. Wire the generated data bundle.

**Step 4: Run and verify GREEN**

Run: `npm test`
Expected: PASS, 0 failures.

**Step 5: Commit**

`git add index.html styles.css main.js js tests/progress.test.mjs tests/navigation.test.mjs tests/shell.test.mjs && git commit -m "feat: add accessible course shell and progress"`

## Task 9: Quiz engine and capstone assessment

**Files:**
- Create: `js/quiz.js`
- Create: `js/capstone.js`
- Create: `tests/quiz.test.mjs`
- Create: `tests/capstone.test.mjs`
- Modify: `main.js`
- Modify: `index.html`
- Modify: `styles.css`

**Step 1: Write failing tests**

Cover deterministic sampling with injectable RNG, five-question sampling, shuffling, multiple-choice/multi-select/ordering/numeric scoring, level pass marks, explanations, review mode, missed-question queue clearing, retakes, pass-only completion, and capstone 18/24/no-zero/C5≥2 rules.

**Step 2: Run and verify RED**

Run: `node --test tests/quiz.test.mjs tests/capstone.test.mjs`
Expected: FAIL because the engines do not exist.

**Step 3: Implement quiz and capstone engines and accessible UI**

Use pure functions for logic and DOM rendering for controls/feedback. Include constructed-response rubric guidance where specified; do not pretend automated grading can assess a defence.

**Step 4: Run and verify GREEN**

Run: `npm test`
Expected: PASS, 0 failures.

**Step 5: Commit**

`git add js/quiz.js js/capstone.js tests/quiz.test.mjs tests/capstone.test.mjs main.js index.html styles.css && git commit -m "feat: add adaptive quizzes and capstone assessment"`

## Task 10: Interactive context labs

**Files:**
- Create: `js/labs.js`
- Create: `js/tokenomics.js`
- Create: `tests/labs.test.mjs`
- Create: `tests/tokenomics.test.mjs`
- Modify: `main.js`
- Modify: `styles.css`

**Step 1: Write failing tests**

Cover lab registry resolution for every lesson, accessible names/instructions, context-budget arithmetic, retry/duplication/loop amplification, cache double-count prevention, cost per verified outcome, sensitivity calculations, and invalid-input handling.

**Step 2: Run and verify RED**

Run: `node --test tests/labs.test.mjs tests/tokenomics.test.mjs`
Expected: FAIL because lab modules do not exist.

**Step 3: Implement lab registry and reusable interactive labs**

Implement context mapping, quality/authority comparison, retrieval selection, assembly stepper, architecture options, trace-driven Token’omics calculator, evaluation slices, threat/pre-mortem register, observability trace review, and conditional roadmap labs as needed by lesson data. Every control needs a keyboard-accessible label and text alternative.

**Step 4: Run and verify GREEN**

Run: `npm test`
Expected: PASS, 0 failures; all 30 lesson lab types resolve.

**Step 5: Commit**

`git add js/labs.js js/tokenomics.js tests/labs.test.mjs tests/tokenomics.test.mjs main.js styles.css && git commit -m "feat: add interactive context and tokenomics labs"`

## Task 11: Learning tools, export, and offline PWA

**Files:**
- Create: `js/study-tools.js`
- Create: `sw.js`
- Create: `manifest.webmanifest`
- Create: `icon.svg`
- Create: `tests/study-tools.test.mjs`
- Create: `tests/pwa.test.mjs`
- Modify: `main.js`
- Modify: `index.html`
- Modify: `styles.css`

**Step 1: Write failing tests**

Cover notes persistence, glossary search, missed-question review scheduling, progress export/import schema validation, print/certificate eligibility, service-worker asset coverage, cache version, and offline fallback.

**Step 2: Run and verify RED**

Run: `node --test tests/study-tools.test.mjs tests/pwa.test.mjs`
Expected: FAIL because the modules do not exist.

**Step 3: Implement learning tools and PWA**

Add local notes, glossary, review queue, JSON export/import, print stylesheet, client-side completion certificate, install manifest, and offline service worker. No account or cloud sync is introduced; export/import is the portability boundary.

**Step 4: Run and verify GREEN**

Run: `npm test`
Expected: PASS, 0 failures.

**Step 5: Commit**

`git add js/study-tools.js sw.js manifest.webmanifest icon.svg tests/study-tools.test.mjs tests/pwa.test.mjs main.js index.html styles.css && git commit -m "feat: add study tools and offline support"`

## Task 12: Source verification and content audit

**Files:**
- Create: `docs/sources/source-register.md`
- Create: `docs/sources/verification-2026-12.md`
- Create: `tests/sources.test.mjs`
- Modify: lesson JSON only where a verified correction is required
- Modify: `course-data.js` (generated)

**Step 1: Write failing source-audit tests**

Require every lesson source ID to resolve, every fast-moving claim to have a dated review or an explicit exclusion, and Token’omics numeric examples to have independent checks.

**Step 2: Run and verify RED**

Run: `node --test tests/sources.test.mjs`
Expected: FAIL because the source register does not exist.

**Step 3: Verify sources and correct content**

Use primary sources for RAG/long-context/evaluation, OWASP GenAI security, NIST AI RMF/GenAI Profile, memory/agent research, and any named interoperability standard. Record exact title, URL, publication/version date where available, access date, supported claim, limitations, and reviewer. Use Context7 before making framework/protocol API claims. Exclude current vendor prices rather than inventing them. Apply any content correction with a covering test.

**Step 4: Run and verify GREEN**

Run: `npm run validate:final && npm run build && npm run build:check && npm test`
Expected: PASS, 0 failures.

**Step 5: Commit**

`git add docs/sources tests/sources.test.mjs lessons course-data.js && git commit -m "docs: verify course sources and claims"`

## Task 13: Browser, accessibility, integration, and operator documentation

**Files:**
- Create: `tests/browser-smoke.mjs`
- Create: `tests/a11y.mjs`
- Create: `tests/security.test.mjs`
- Create: `README.md` (replace)
- Create: `docs/IMPLEMENTATION.md`
- Create: `docs/VALIDATION.md`
- Modify: `package.json`
- Modify: application files only for test-proven defects

**Step 1: Write failing browser/security checks**

Using the current Playwright and AxeBuilder APIs checked through Context7, cover every lesson render, every quiz attempt/review/retake, direct prerequisite bypass, search/navigation, notes/export/import, every lab, mobile drawer, keyboard operation, offline reload, untrusted HTML/import handling, and axe WCAG A/AA scans at desktop and mobile sizes.

**Step 2: Run and verify RED**

Run: `node tests/browser-smoke.mjs` and `node tests/a11y.mjs`
Expected: FAIL on missing behavior or accessibility defects; record the actual output.

**Step 3: Fix defects with covering tests and complete docs**

Add development-only `playwright` and `@axe-core/playwright` dependencies and lockfile. Document setup, HTTP/file use, build/validation commands, architecture, source policy, privacy, known limitations, and the difference between automated checks and human learner/capstone pilots.

**Step 4: Run full verification**

Run: `npm run check:final`
Expected: PASS, 0 failures; output includes 30 lessons, 242 questions, all labs, browser smoke, security checks, and desktop/mobile axe scans.

**Step 5: Commit**

`git add package.json package-lock.json tests README.md docs/IMPLEMENTATION.md docs/VALIDATION.md index.html styles.css main.js js sw.js course-data.js lessons && git commit -m "test: verify complete course and document operation"`

## Task 14: Release-gate ledger

**Files:**
- Create: `docs/RELEASE_GATE.md`
- Modify: `docs/plans/2026-12-27-context-engineering-course-design.md`
- Modify: `docs/curriculum/validation-report.md`

**Step 1: Write the evidence matrix**

Map every design gate to command output, file evidence, reviewer evidence, or an explicit external blocker. Update status only to the level supported by evidence.

**Step 2: Run final verification**

Run: `npm run check:final && git status --short`
Expected: PASS, 0 failures; only intentional release-gate document changes are uncommitted before the final commit.

**Step 3: Commit**

`git add docs/RELEASE_GATE.md docs/plans/2026-12-27-context-engineering-course-design.md docs/curriculum/validation-report.md && git commit -m "docs: record course release gate evidence"`

## Review Focus

- Direct prerequisite bypass and progress-import manipulation.
- XSS through lesson HTML, notes, glossary, lab data, and imported JSON.
- Quiz sampling/scoring correctness and pass-only completion.
- Token’omics arithmetic, cache handling, and unverified vendor claims.
- Keyboard/screen-reader behavior, contrast, mobile layout, and reduced motion.
- Offline cache completeness and stale generated-data drift.
- Content fidelity to all 30 blueprint lessons and the independent capstone.
- Clear separation between automated evidence and unavailable human learner/capstone calibration.
