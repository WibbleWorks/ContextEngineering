# Validation and Release Gates

Automated verification is thorough but explicitly does not equal human release approval.

## Automated gates

- **Strict content validation:** `node scripts/validate-course.mjs --final` requires 30 lessons, 242 questions, 1,500 minutes, approved IDs/titles/prerequisites/minutes/lab types, six lessons per level, and approved bank counts.
- **Drift checks:** `build-course-data.mjs --check` and `build-browser-bundle.mjs --check` compare fresh output to committed `course-data.js` / `course-bundle.js` without rewriting.
- **Node tests:** `npm test` runs `node --test tests/*.test.mjs` (640 tests in the recorded gate) covering content, sources, assessment, runtime, security, PWA, and evidence.
- **Smokes:** Chromium browser/focus/security/accessibility flows using Playwright and `@axe-core/playwright`; recorded result is 30 lesson/lab/quiz flows and 10 axe states with 0 violations.
- **Composite commands:** `npm run check` = validate + build:check + test; `npm run check:final` adds `validate:final`, security, browser, focus, and a11y. CI (`.github/workflows/course.yml`) installs Chromium and runs validation, both drift checks, then `check:final`.

## Release gate status

`docs/RELEASE_GATE.md` (2026-12-28) records **TECHNICAL WHOLE-BRANCH REVIEW GO** at commit `4292ba9` and a passing 640-test gate, while keeping human gates **open**: human whole-branch release verdict, mixed-audience learner pilot, capstone calibration, qualified legal/privacy/security review, manual accessibility review, currency review, and the blueprint wording decision (line 368 “retries three times” vs line 372 three total attempts; lesson data follows the arithmetic).

⚠️ CONFLICT: `docs/plans/2026-12-27-context-engineering-course-design.md` still says “Whole-branch review fixes are in progress” while `README.md` and `docs/RELEASE_GATE.md` report the round-four fix wave integrated and technical GO. The plan document appears stale; `docs/VALIDATION.md` also labels its table “round-three” under a round-four result. See `wiki/contradiction_log.md`.

See [Test Harness](../tools/test-harness.md), [Build and Authoring Scripts](../tools/build-scripts.md), and [PWA and Offline](pwa-offline.md).

Last updated: 2027-01-01 | Sources: docs/RELEASE_GATE.md, docs/VALIDATION.md, docs/IMPLEMENTATION.md, docs/plans/2026-12-27-context-engineering-course-design.md, package.json, .github/workflows/course.yml
