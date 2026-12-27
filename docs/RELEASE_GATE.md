# Context Engineering Release Gate

**Decision date:** 2026-12-27  
**Decision:** **TECHNICAL RELEASE CANDIDATE — human release approval is still open.**

The interactive course and automated verification are complete. This is not approval to announce a human-reviewed learner release. The repository may be public, but the open gates below must not be represented as completed.

## Evidence matrix

| Design gate | Status | Evidence / remaining action |
|---|---|---|
| Curriculum coverage | **Complete — automated** | Strict final validation: 30 lessons, 242 questions, 1,500 minutes; all approved IDs/titles/prerequisites and five levels of six. |
| Full lesson and quiz authoring | **Complete — automated** | All lessons have substantive content, both lenses, exercises, failure modes, labs, and 8–10 full questions with explanations. |
| Assessment validity | **Complete — automated** | Sampling, all question types, raw-ratio pass boundary, review/retake, capstone 18/24/no-zero/C5 rules, ordinary-quiz capstone exclusion, non-passing self-audit, separate review-recording action, rubric-evidence validation, and attestation path tested. Human calibration remains open. |
| Token’omics arithmetic | **Complete — automated** | 44,000 input, 3,000 output, 7,500 ms, 1.0/1.6/2.0 cost denominators, cache subset, integer enforcement in pure and public lab evaluators, sensitivity, and zero-success behavior independently checked. |
| Security and privacy engineering | **Complete — automated** | Locked navigation, sanitisation, consistent stored/export/import evidence checks, raw score/pass validation, transactional recording/review updates, durable completion evidence, prerequisite closure, persisted attestation, invalid-storage backup/read-only export, note safety, no unexpected external requests, and offline reload passed. Local imports cannot prove reviewer identity or independence; human security review remains open. |
| Case equivalence | **Content present — human pilot open** | Northstar, Aster, and Meridian variants exist with equivalent outcomes. Mixed-case learner equivalence has not been piloted. |
| Source currency | **Verified with limits** | F1–F6 primary sources and exact URLs reviewed. Current prices, limits, APIs, standards adoption, and market positioning are explicitly excluded pending fresh review. |
| Accessibility engineering | **Complete — automated** | Ten deterministic axe states report 0 violations; keyboard controls, labels, focus restoration, responsive layouts, reduced motion, and text alternatives are present. Manual screen-reader review remains open. |
| Offline and PWA | **Complete — automated and Chromium** | Eighteen local assets including the classic IIFE bundle, install/activate cleanup, stale-asset revalidation, mocked offline fallback, direct `file://` rendering, and real offline reload passed. |
| Capstone calibration | **Open — human evidence required** | Rubric and defence artifacts exist, but no independent double-scored dossiers or defence recordings have been calibrated. |
| Learner piloting | **Open — human evidence required** | No mixed business/technical target-learner pilot has been performed. |
| Qualified human reviews | **Open — human evidence required** | Legal, regulatory, privacy, sector-safety, and human security reviews have not been performed. |
| Independent whole-branch review | **Open — required before integration** | Task 1 and the scoped runtime re-review at `3c58ca1` are clean for their stated scopes, with one documented Minor deferred. A separate whole-branch independent review has not yet completed; the scoped verdict is not integration or human approval. |
| Operator documentation | **Complete** | `README.md`, `docs/IMPLEMENTATION.md`, `docs/VALIDATION.md`, source register, and this gate are present. |

## Final command evidence

```text
npm run check:final

Valid final course: 30 lessons, 242 questions.
course-data.js is up to date: 30 lessons, 242 questions.
course-bundle.js is up to date.
tests 221
pass 221
fail 0
Capstone UI smoke passed: self-audit is non-passing and review recording is separate.
Recovery UI smoke passed: invalid storage is preserved and read-only saves are rejected.
Recording UI smoke passed: invalid attempts and export failures are rejected cleanly.
Security smoke passed: locked navigation, sanitisation, tamper rejection, note safety, offline reload, and certificate print.
Browser smoke passed: 30 lessons, 30 labs, 30 quizzes, review and retake flows.
Focus smoke passed: mobile drawer and ordering keyboard focus.
Accessibility smoke passed: 10 desktop/mobile/dialog/theme states, 0 violations.
```

## Required actions before human release approval

1. **Whole-branch independent review:** review the complete diff, architecture, security model, content fidelity, and test evidence; resolve Critical and Important findings with covering tests.
2. **Mixed-audience pilot:** have representative business and technical learners complete foundation, intermediate, advanced, and capstone samples across at least two case packs. Record completion, errors, accessibility issues, and changes made.
3. **Capstone calibration:** independently double-score sample dossiers and defence recordings using all six criteria. Resolve scoring drift and document calibration evidence.
4. **Qualified reviews:** obtain legal/regulatory/privacy/sector-safety and human security review appropriate to the deployment context.
5. **Manual accessibility review:** complete screen-reader, dynamic-text, keyboard-only, mobile, and print reviews; address any issues with regression checks.
6. **Currency review:** before publication and each material update, reverify any vendor price, context limit, cache/tool-charging rule, API feature, standard, or market claim that is added. Keep excluded claims excluded unless evidence is recorded.

## Release rule

Do not mark the course **approved for human release** until every required human gate has recorded evidence and all Critical/Important review findings are closed. Automated tests and AI-assisted reviews do not satisfy these human gates.
