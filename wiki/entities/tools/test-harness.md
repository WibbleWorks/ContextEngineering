# Test Harness

Verification combines Node’s built-in test runner with Playwright/axe browser smokes and a GitHub Actions workflow.

## Node tests

`npm test` runs `node --test tests/*.test.mjs` over ~50 test files covering content fidelity, authoring contracts, assessment, labs, Token’omics, sources/currency, progress, security, offline/PWA, and build gates. The recorded gate in `docs/VALIDATION.md` reports **640 tests passed, 0 failed**. Tests use `node:assert` style contracts, shared helpers (`content-helpers.mjs`, `server-helper.mjs`), and fixtures.

## Browser and accessibility smokes

- `tests/browser-smoke.mjs` (`npm run test:browser`) — Playwright Chromium flows through all 30 lessons, 30 labs, 30 quizzes, review and retake loops, nano/proposal/capstone, direct `file://`, and offline updates.
- `tests/security.test.mjs` (`npm run test:security`) — hostile navigation, sanitisation/XSS payloads, tampered imports, note safety, certificate print, offline reload.
- `tests/focus.test.mjs` (`npm run test:focus`) — mobile drawer and ordering keyboard focus.
- `tests/a11y.mjs` (`npm run test:a11y`) — axe WCAG A/AA scans across 10 desktop/mobile/dialog/theme states, recorded 0 violations, raw JSON under ignored `test-results/`.
- Additional smokes (capstone UI, recovery UI, recording UI, mobile accessibility, offline update, targeted quiz, capstone guidance) are invoked by `npm run check:final`.

## Dependencies and CI

`devDependencies` are `playwright`, `@axe-core/playwright`, and `esbuild`; the runtime has none and requires Node `>=22.12.0`. `.github/workflows/course.yml` triggers on push/PR, installs Chromium with deps, runs `validate:final`, both drift checks, and `npm run check:final`. Isolated bundle tests avoid repairing committed drift.

See [Validation and Release Gates](../concepts/validation-release-gates.md), [Build and Authoring Scripts](build-scripts.md), and [PWA and Offline](../concepts/pwa-offline.md).

Last updated: 2027-01-01 | Sources: package.json, docs/VALIDATION.md, README.md, .github/workflows/course.yml, tests/
