# Context Engineering Validation Report

**Verification date:** 2026-12-28
**Command:** `npm run check:final`  
**Result:** **PASS — round-three Important fix wave, 0 failures; fresh whole-branch review and human release gates remain open.**

## Current round-three gate output

| Gate | Evidence | Result |
|---|---|---|
| Strict content validation | `Valid final course: 30 lessons, 242 questions.` | Pass |
| Generated-data drift | `course-data.js is up to date: 30 lessons, 242 questions.` | Pass |
| Generated-runtime drift | `course-bundle.js is up to date.` | Pass |
| Node test suite | `tests 632`, `pass 632`, `fail 0` | Pass |
| Capstone UI smoke | `Capstone UI smoke passed: self-audit is non-passing; complete local evidence is required and remains unverified.` | Pass |
| Recovery UI smoke | `Recovery UI smoke passed: invalid storage is preserved and read-only saves are rejected.` | Pass |
| Recording UI smoke | `Recording UI smoke passed: validation, export, quota atomicity, later-save isolation, and backup-failure recovery.` | Pass |
| Mobile accessibility smoke | `Mobile accessibility smoke passed: drawer focus, reflow, placeholder, and summary targets.` | Pass |
| Offline update smoke | `Offline update smoke passed: online revalidation updates Cache Storage and offline reload uses it.` | Pass |
| Targeted quiz smoke | `Targeted quiz smoke passed: fixed-question helpers are formative, non-passing, and non-completing.` | Pass |
| Capstone guidance UI smoke | `Capstone guidance UI smoke passed: scale, artifact routes, case safety, and data rule render.` | Pass |
| Security smoke | `Security smoke passed: locked navigation, sanitisation, tamper rejection, note safety, offline reload, and certificate print.` | Pass |
| Browser smoke | `Browser smoke passed: 30 lessons, 30 labs, 30 quizzes, review and retake flows.` | Pass |
| Keyboard-focus smoke | `Focus smoke passed: mobile drawer and ordering keyboard focus.` | Pass |
| Accessibility smoke | `Accessibility smoke passed: 10 desktop/mobile/dialog/theme states, 0 violations.` | Pass |

The final-totals test also confirms **1,500 estimated minutes**. Source audit tests confirm every F1–F6 ID and exact URL resolves with review metadata and current-state exclusions.

## Environment

- Platform: macOS (`darwin`)
- Node.js: v26.15.1 (project declares Node >=22.12.0, matching @axe-core/playwright)
- Playwright: ^1.66.1, headless Chromium
- `@axe-core/playwright`: ^4.14.1
- Test tags: `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`
- Runtime: vanilla HTML/CSS/JavaScript; no runtime package dependencies

## Coverage evidence

### Content and assessment

- Exact IDs, titles, prerequisites, level order, and timings for all 30 lessons.
- Exactly 242 full questions with five sampled per attempt and required cognitive distribution.
- Multiple-choice, multi-select, ordering, numeric, and constructed-response scoring.
- Raw-ratio pass comparison: 119/200 = 59.5% displays 60% but fails a 60% threshold.
- Formative self-assessment metadata survives export/import and rejects non-boolean values.
- Capstone rules: 18/24, no zero, C5 ≥ 2, critical revision, and `autoPassAllowed: false`.
- Ordinary Lesson 30 quiz passage does not complete `CE-PHD-30`, and local capstone evidence cannot complete it either; the coursework record requires the 29 taught lessons plus valid local capstone evidence and explicitly leaves independent capstone assessment external and unverified.
- The self-audit submit action never persists a pass; the separate **Record local review evidence (unverified)** action requires D1–D12 dossier references, defence artifact/duration, reviewer feedback, revision log, reviewer metadata, and explicit local attestation; it records unverified local evidence without completing `CE-PHD-30`.
- Capstone imports validate all six scores, authoritative rubric consistency, rubric-consistent aggregate evidence, meaningful dossier/defence/feedback/revision text, and the unverified-local attestation plus `external-required` verification marker; prerequisite closure is required for imported completions.
- Durable `completionEvidence` preserves the latest passing attempt outside the rolling 50-attempt history; legacy passing attempts migrate into it during validation.
- Ordinary attempt validation checks raw earned/possible ratios and pass flags, while preserving the documented rounded-score boundary and supporting legacy rounded-only attempts. Recording requires matching lesson context and validates before mutation; review updates are transactional, and strict Export failures are handled without uncaught page errors. Rejected attempts leave completion, review queue, schedule, and storage unchanged.
- `PHD-NANO` requires Lesson 28 and milestone evidence in full and partial course slices; calculator and pure latency paths reject fractional or negative values.
- Stored loading, export, import, and coursework-record eligibility apply ordinary completion evidence, prerequisite closure, milestone evidence, meaningful artifact text, and capstone local-evidence validation consistently.
- Nested concept-score objects survive real quiz export, reload, and import without progress loss; invalid stored JSON is backed up and reported.
- Read-only recovery rejects quiz/review writes rather than displaying an unsaved success, disables misleading empty exports, and preserves the original invalid value plus its backup.

### Browser and interaction

- All 30 lesson titles and lab forms render in Chromium.
- Every lab submits and returns a non-empty result.
- Every quiz is completed with answer-key-driven inputs; retakes are exercised.
- Ordering questions are rearranged with keyboard-accessible controls and verified option IDs.
- Constructed responses include model-answer review and formative labels.
- Missed-question review clears after a later correct answer; retake flow passes.
- The Lesson 28 artifact evidence studio earns `PHD-NANO`, after which Lesson 29 opens; checkbox-only completion is rejected.
- Direct `file://` rendering loads the shell and all 30 lesson links, the first lesson’s lab, and a five-question quiz without module CORS errors. The test uses an isolated generated bundle and does not rewrite the committed file.
- Real answer-key-driven quiz export/reload/import preserves attempts and completion.
- Mobile drawer Escape/scrim closure restores menu focus; ordering moves preserve or redirect keyboard focus.
- Quiz-form, ordering, and constructed-response axe scans target exact question IDs rather than random samples.

### Security and privacy

- Direct locked hashes cannot bypass prerequisites and display an explanatory fallback.
- Script, event-handler, unknown-tag, and `javascript:` payloads are neutralised.
- Prototype-pollution and unknown-lesson imports are rejected.
- Note HTML remains text and is not rendered.
- No unexpected external requests were observed.
- Offline reload renders the course and lab module from `context-engineering-v1`.
- Online asset requests revalidate and replace stale cached responses; offline requests fall back to cached assets.
- Token’omics and the public token-budget evaluator reject fractional counts; cached-token subsets cannot exceed input.
- Certificate print mode hides the app shell and shows the certificate; screen mode restores controls.

### Accessibility

Axe reported **0 violations** in these ten states:

1. Desktop light lesson and lab.
2. Mobile light lesson and lab.
3. Mobile navigation drawer open.
4. Quiz form.
5. Glossary dialog.
6. Dark theme.
7. Ordering question.
8. Constructed-response form.
9. Capstone dossier and self-audit.
10. Certificate dialog.

Raw axe results are written to ignored `test-results/*.json` files during the run.

### Offline and PWA

- Twenty-three local precache assets exist, including `course-bundle.js`, `js/capstone-shared.js`, `js/evidence-dates.js`, `js/evidence-text.js`, `js/review.js`, `nano-projects.json`, and `diagnostic.json`; no runtime CDN is required.
- Mocked install calls `cache.addAll` and activation deletes `context-engineering-v0`.
- Mocked offline navigation returns `offline index` with status 200.
- Mocked online asset fetch returns and caches the fresh response instead of an indefinitely stale cached response.
- Real Chromium offline reload also renders the course and lab module.

## Defects found and resolved during verification

- Missing lab DOM helper caused `element is not defined`; added the local helper.
- Quiz smoke queried before render and used hash-only navigation; added explicit fieldset waits and full reloads.
- Retake and review paths now restart from the correct intro and use the correct sample count.
- Ordering items lacked option IDs, and list replacement removed the updated list; both were fixed at the renderer root cause.
- The controller’s `navigator` constant shadowed `window.navigator`, preventing service-worker registration; browser global access is now explicit.
- Locked direct-link fallback now displays an explanation.
- `PHD-NANO` had no completion path and was rejected on import; a validated milestone and Lesson 28 checklist were added.
- Certificate printing now uses `beforeprint`; print-layout testing simulates that state explicitly because headless Chromium fires `afterprint` immediately.
- Axe reset now navigates to the origin before clearing localStorage, and certificate auditing restores desktop viewport before opening the dialog.
- Direct-file module CORS failure was resolved with a generated classic IIFE runtime and a Chromium `file://` regression.
- Focused independent runtime review found progress-loss, capstone auto-completion, import-evidence, Token’omics invariant, stale-cache, focus, and nondeterministic-axe defects. Each has a covering regression; capstone rubric tampering and prerequisite-closure bypasses were added in the same fix wave.
- A capstone/progress module cycle discovered during browser verification was removed by separating pure rubric evaluation into `js/capstone-shared.js`.
- Scoped re-review found rolling-history evidence loss, impossible pass flags, missing persisted attestation, inconsistent stored/export validation, a fractional token-budget evaluator path, and a random quiz-form axe state. Regressions now cover durable completion evidence, raw ratios, attestation, strict load/export/certificate checks, evaluator invariants, partial-course closure, and deterministic scans.

## Review boundary

Task 1 received an independent review and fix re-review with no remaining Critical or Important findings. Several later independent reviewers stalled and were interrupted; those tasks have explicit controller reviews and full test evidence, not claimed independent approvals. Focused independent runtime reviews then identified release-blocking defects. At clean HEAD `3c58ca1`, the scoped independent re-review closed every previously reported Critical/Important runtime finding and found no remaining Critical or Important issue in those paths. Its “ready” verdict is limited to that scope, not whole-branch integration or human release. A separate whole-branch independent review at `6d05421` subsequently returned **NO-GO**, with a reproducible persistent completion/certificate bypass and Important curriculum, runtime, lab, offline, accessibility, source, and CI-evidence findings. Those findings supersede any implication of integration readiness; fixes and a fresh whole-branch verdict are required.

Integrated candidate verification subsequently passed **632/632 Node tests** with all 30 browser lesson/lab/quiz flows, security, recording, recovery, offline update, mobile accessibility, targeted quiz, direct-file, and 10 axe states with zero violations. This is command evidence for the integrated fix candidate, not a fresh whole-branch verdict or human approval; independent whole-branch re-review remains required.

Fresh whole-branch review at `febf5b8` subsequently returned **NO-GO**, reproducing chronology/capstone-evidence bypasses and additional Important review, storage, lab, reflow, source, and CI findings. The 632-test result above is historical evidence only; another fix cycle, complete gate, and independent verdict are required.

A further whole-branch review at `be23f08` confirmed the strict ISO date fix but returned **NO-GO** for unattainable objective evidence, local self-attestation treated as independent capstone completion, non-navigation shell caching, and additional Important findings. Round-three fixes now reject unattainable objective totals, block non-navigation/204/206 shell replacement, enforce future/export chronology, make notes/theme/navigation persistence transactional, and separate local capstone submission from independent completion. The remaining Important wave adds authoritative nano/capstone validation and meaningful-artifact placeholder rejection, firm validator blueprint mapping, non-passing formative review wording, review-schedule consistency, correlated trace IDs/valid parents, corrected no-answer labels, genuine numeric X1 items, answer-cue/source-traceability repairs, and fail-closed/redacted lab and Token’omics semantics. Current gate: **632/632 Node tests** plus all browser/security/focus/axe suites. A fresh independent whole-branch verdict is required and human gates are not claimed.

Resolved Minor: the ordering-focus fallback now targets `.ordering-list[data-question-id]` directly and has a standalone-list regression. Normal direction-button and fallback focus paths pass. An optional immutable `getProgress()` snapshot remains a hardening consideration, not a claimed requirement.

The following human gates remain open and are not claimed by this report:

- Mixed business and technical learner piloting.
- Independent capstone calibration and double-scored dossiers/defences.
- Qualified legal, regulatory, privacy, and sector-safety review.
- Human security review and adaptive red-team execution.
- Full manual screen-reader, dynamic-text, and keyboard/mobile accessibility review.
- Real-world vendor price, API, cache/tool-charging, context-limit, and standards-adoption verification.

See `docs/RELEASE_GATE.md` for the release decision and required evidence.
