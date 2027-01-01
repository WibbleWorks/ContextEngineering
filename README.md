# Context Engineering

**Project knowledge wiki:** [`wiki/index.md`](wiki/index.md) — compiled architecture and domain context.

A working, local-first **30-lesson Context Engineering course** for mixed business and technical learners, from **101 to PhD**.

> **Status:** Round-four follow-up fix wave integrated and verified. The 640-test gate passes and an independent technical whole-branch review at `4292ba9` returned **GO** with no remaining Critical, Important, or Minor findings. Human release gates (learner piloting, capstone calibration, qualified legal/privacy/security review, manual accessibility review, currency verification, and blueprint wording decision) remain open and are not claimed; see `docs/RELEASE_GATE.md`.

## Run the course

No runtime package install or build step is required.

### Option 1 — direct file

Open `index.html` in a modern browser. `course-data.js` contains every lesson, question, lab definition, and the capstone, while `course-bundle.js` provides the classic IIFE runtime. Direct `file://` rendering is covered by a Chromium test, including a five-question quiz.

### Option 2 — local HTTP with offline install

```bash
python3 -m http.server 8765
```

Open <http://localhost:8765/index.html>. HTTP enables the service worker and offline precache. Any static host with correct JavaScript, JSON, SVG, and manifest MIME types can deploy the course.

## What is included

- **30 full lessons** in five levels of six, totalling **1,500 estimated minutes**.
- **242 authored quiz questions**, with five sampled per attempt and level pass marks of 60/70/75/80/80%.
- **28 interactive lab types** using fictional Northstar Logistics, Aster Health, and Meridian Financial data.
- Business and technical lenses, worked examples, progressive exercises, misconception checks, failure controls, and dated source notes in every lesson.
- Deterministic quiz sampling, multiple-choice, multi-select, ordering, numeric, and clearly labelled formative constructed responses.
- Pass-only lesson completion, centralized prerequisite enforcement, and an all-30-lesson progress denominator.
- Missed-question review with immediate remediation and 1/3/7-day spaced review.
- An artifact-earned `PHD-NANO` milestone before the proposal defence; checkbox-only completion is rejected.
- An independent capstone dossier with twelve requirements, six rubric criteria, and mandatory safety revision rules. Self-audit never records a pass; a separate explicit reviewer-attestation action records local evidence and is never represented as verified human certification.
- Search, glossary, private notes, light/dark themes, JSON progress export/import, a local coursework completion record, and offline PWA support.
- Responsive field-manual design with keyboard controls, visible focus, reduced-motion support, text alternatives, and mobile navigation.

## Project map

```text
index.html                 Application shell
styles.css                 Responsive field-manual theme
main.js                    DOM controller and extension registry
course-data.js             Generated offline data bundle — do not edit directly
course-bundle.js           Generated classic IIFE runtime — do not edit directly
browser-entry.js           Runtime entry point for the IIFE build
capstone.json              Independent dossier and rubric source
nano-projects.json         Five artifact-based integrative project specifications
diagnostic.json            Ungraded, non-blocking starting diagnostic
lessons/
  manifest.json            Course and level ordering
  lesson.schema.json       Lesson/question authoring contract
  101/ 201/ 301/ 401/ phd/  Authored lesson JSON
js/
  course.js                Data helpers, search, and HTML allowlist renderer
  progress.js              Durable evidence, prerequisites, proposal/nano artifacts, import/export
  evidence-dates.js        Strict ISO calendar/timestamp evidence validation
  evidence-text.js         Meaningful artifact text and placeholder rejection
  review.js                Review scheduling and due-review selection
  navigation.js            Central guarded navigation
  quiz.js                  Sampling, scoring, and quiz UI
  labs.js                  28-type accessible lab registry
  tokenomics.js            Token, latency, and unit-economics calculations
  capstone.js              Independent capstone review UI
  capstone-shared.js       Pure capstone rubric and evidence validation
  study-tools.js           Strict coursework-record eligibility and local record rendering
sw.js                      Offline precache and fallback
manifest.webmanifest       Install metadata
scripts/                   Validator and deterministic data/browser builders
tests/                     Node, browser, focus, security, PWA, and axe checks
docs/
  curriculum/              Validated curriculum blueprint and case packs
  plans/                   Design and implementation plans
  sources/                 Source register and claim verification
  IMPLEMENTATION.md        Architecture and security notes
  VALIDATION.md            Exact verification evidence
  RELEASE_GATE.md          Release evidence and open human gates
```

## Author content

Edit lesson JSON, `lessons/manifest.json`, `capstone.json`, `nano-projects.json`, or `diagnostic.json`; never edit `course-data.js` or `course-bundle.js` directly. Then regenerate both bundles and verify:

```bash
npm run validate:final
npm run build
npm run build:check
npm test
```

The data builder expands manifest paths in order and includes `capstone.json` when present. The browser builder uses esbuild to create a classic IIFE runtime for direct-file compatibility. `build:check` fails on drift in either generated file. The validator supports partial authoring by default and strict final totals with `--final`.

## Verify everything

Development-only dependencies are Playwright, `@axe-core/playwright`, and esbuild; the course runtime has no package dependencies.

```bash
npm ci
npx playwright install chromium
npm run check:final
```

Individual commands:

```bash
npm test                 # Node unit, content, source, and PWA tests
npm run test:security    # Hostile navigation, imports, XSS, offline, certificate
npm run test:browser     # Every lesson, lab, quiz, review, and retake in Chromium
npm run test:focus       # Mobile drawer and ordering keyboard focus
npm run test:a11y        # Axe WCAG A/AA scans in 10 UI states
npm run bundle           # Rebuild only the classic IIFE runtime
```

Round-four follow-up fix gate: **640 Node tests passed, all 30 browser lessons/labs/quizzes passed, security, recording, recovery, offline-update, mobile-accessibility and keyboard-focus smoke passed, and 10 axe states reported 0 violations**. Independent technical whole-branch review at `4292ba9` returned **GO**; human release gates remain open. See `docs/VALIDATION.md` and `docs/RELEASE_GATE.md`.

## Privacy and progress

- No account, tracking, analytics, cloud database, or external AI service is used.
- Progress and notes stay in `localStorage` under `contextEngineeringCourseProgress`.
- Use **Export** regularly to download `context-engineering-progress.json`; **Import** validates structure, durable passing-attempt evidence, raw score/pass consistency, prerequisite closure, and capstone rubric/attestation evidence before replacing local progress. Stored loading and export apply the same rules. It cannot prove the identity or independence of a reviewer; capstone attestation is a local declaration, not verified human approval.
- Notes can contain sensitive information. Use fictional or sanitised cases and do not enter real personal, confidential, or regulated data.
- Structurally valid legacy passing attempts migrate into durable completion evidence; rounded-only records lacking required question evidence are rejected. Completed IDs without supporting evidence are not silently trusted: invalid stored progress is preserved in a `contextEngineeringCourseProgress:invalid-backup` entry and put in read-only mode until a valid import; clearing browser data removes local progress unless you exported a backup.
- The printable “Certificate of Coursework Completion” is a local record of the 29 taught lessons plus recorded local capstone submission evidence. It is not a centrally verifiable credential, does not mark the independent capstone complete, and explicitly states that independent capstone assessment remains external and unverified.

## Sources and current claims

`docs/sources/source-register.md` records F1–F6 with exact URLs, publication details, access dates, supported claims, and limitations. `docs/sources/verification-2026-12.md` records the claim matrix and exclusions. `docs/sources/lesson-currency-matrix.md` tracks all 30 lesson-specific reviews and explicitly marks unperformed topic/current-state reviews OPEN.

Current vendor prices, context-window limits, cache/tool-charging semantics, API support, standards adoption, and current market positioning are deliberately excluded pending fresh primary-source review. Economic examples use illustrative units.

## Accessibility and human review

Automated checks cover keyboard-accessible native controls, labels, focus, responsive layouts, reduced motion, text alternatives, and axe WCAG A/AA rules in ten desktop/mobile/dialog/theme states. They do not replace manual screen-reader testing, mixed business/technical learner piloting, independent capstone calibration, or qualified legal/security/privacy review. Those gates remain explicitly open in `docs/RELEASE_GATE.md`.
