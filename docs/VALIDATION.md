# Context Engineering Validation Report

**Verification date:** 2026-12-27  
**Command:** `npm run check:final`  
**Result:** **PASS — 0 failures**

## Exact final output

| Gate | Evidence | Result |
|---|---|---|
| Strict content validation | `Valid final course: 30 lessons, 242 questions.` | Pass |
| Generated-data drift | `course-data.js is up to date: 30 lessons, 242 questions.` | Pass |
| Node test suite | `tests 194`, `pass 194`, `fail 0` | Pass |
| Security smoke | `Security smoke passed: locked navigation, sanitisation, tamper rejection, note safety, offline reload, and certificate print.` | Pass |
| Browser smoke | `Browser smoke passed: 30 lessons, 30 labs, 30 quizzes, review and retake flows.` | Pass |
| Accessibility smoke | `Accessibility smoke passed: 10 desktop/mobile/dialog/theme states, 0 violations.` | Pass |

The final-totals test also confirms **1,500 estimated minutes**. Source audit tests confirm every F1–F6 ID and exact URL resolves with review metadata and current-state exclusions.

## Environment

- Platform: macOS (`darwin`)
- Node.js: v26.15.1 (project declares Node >=20)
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

### Browser and interaction

- All 30 lesson titles and lab forms render in Chromium.
- Every lab submits and returns a non-empty result.
- Every quiz is completed with answer-key-driven inputs; retakes are exercised.
- Ordering questions are rearranged with keyboard-accessible controls and verified option IDs.
- Constructed responses include model-answer review and formative labels.
- Missed-question review clears after a later correct answer; retake flow passes.
- The Lesson 28 checklist earns `PHD-NANO`, after which Lesson 29 opens.

### Security and privacy

- Direct locked hashes cannot bypass prerequisites and display an explanatory fallback.
- Script, event-handler, unknown-tag, and `javascript:` payloads are neutralised.
- Prototype-pollution and unknown-lesson imports are rejected.
- Note HTML remains text and is not rendered.
- No unexpected external requests were observed.
- Offline reload renders the course and lab module from `context-engineering-v1`.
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

- Sixteen local precache assets exist; no runtime CDN is required.
- Mocked install calls `cache.addAll` and activation deletes `context-engineering-v0`.
- Mocked offline navigation returns `offline index` with status 200.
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

## Review boundary

Task 1 received an independent review and fix re-review with no remaining Critical or Important findings. Several later independent reviewers stalled and were interrupted; those tasks have explicit controller reviews and full test evidence, not claimed independent approvals. A whole-branch independent review is still required before integration.

The following human gates remain open and are not claimed by this report:

- Mixed business and technical learner piloting.
- Independent capstone calibration and double-scored dossiers/defences.
- Qualified legal, regulatory, privacy, and sector-safety review.
- Human security review and adaptive red-team execution.
- Full manual screen-reader, dynamic-text, and keyboard/mobile accessibility review.
- Real-world vendor price, API, cache/tool-charging, context-limit, and standards-adoption verification.

See `docs/RELEASE_GATE.md` for the release decision and required evidence.
