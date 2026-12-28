# Context Engineering Release Gate

**Decision date:** 2026-12-28
**Decision:** **ROUND-FOUR FOLLOW-UP FIX WAVE INTEGRATED — 640-test gate passed; fresh whole-branch verdict and human release approval remain open.**

The interactive course is implemented and the current gate passes 640 tests. Earlier critical and Important fixes landed at `ad8983d`, `5a400f5`, and `d175122`; a further whole-branch review at `d175122` confirmed persistence, offline-fallback, pricing, and prior lab/redaction fixes were closed but returned NO-GO for diagnostic option-support indexing, repeated-placeholder lab inputs, conflicting-source selection, a misleading contract-builder warning, and an unclear proposal-review lock. Those fixes are now integrated: diagnostic support indexes the actual option value, placeholder-token and repeated-text checks are stronger, quality-register requires the governing and conflicting source, complete contract-builder stress submissions pass, and proposal review is visibly locked after capstone evidence. A fresh independent verdict is required; this is not approval to integrate or announce a human-reviewed learner release, and the open gates below must not be represented as completed.

## Evidence matrix

| Design gate | Status | Evidence / remaining action |
|---|---|---|
| Curriculum coverage | **Complete — automated** | Strict final validation: 30 lessons, 242 questions, 1,500 minutes; all approved IDs/titles/prerequisites and five levels of six. |
| Full lesson and quiz authoring | **Round-four follow-up fixes integrated — re-review pending** | Structural totals, repaired bank mappings/model answers, exercise datasets, five nano-artifact workflows, opening examples, option-specific diagnostic support, case selection, corrected no-answer outcome labels, correlated trace IDs/parent spans, and genuine numeric X1 items pass focused and integrated tests. Independent fidelity review and learner piloting remain open. |
| Assessment validity | **Round-four follow-up fixes integrated — re-review pending** | Objective-only completion, strict chronology/evidence, authoritative stored-candidate validation, retake-safe completion evidence, locked downstream case/proposal/nano evidence, authoritative nano/capstone rules, meaningful artifact placeholder rejection, proposal/nano artifacts, review-schedule consistency, non-passing formative review wording, and answer-bias suites pass. Independent human review, learner piloting, and capstone calibration remain open. |
| Token’omics arithmetic | **Integrated fixes verified — re-review pending** | Published controls remain correct. Actual trace links, cross-reference accounting, tool/failure costs, outcome remainders, sensitivity variants, cached-subset charging, non-negative rates, duplicate-ID rejection, and 220 focused lab/Token’omics tests pass. Lesson 16 vendor pricing remains excluded and reports costAvailable:false. |
| Security and privacy engineering | **Integrated checks verified — independent review open** | Strict imported/recorded evidence, meaningful artifact checks, validated candidate persistence, transactional updates, import quota/read-only restoration, prerequisite/proposal checks, sanitisation, recovery, and coursework-record boundary regressions pass in the 640-test gate. Independent whole-branch and human security reviews remain open. Local attestation is not proof of identity or independence. |
| Case equivalence | **Content present — human pilot open** | Northstar, Aster, and Meridian variants exist with equivalent outcomes. Mixed-case learner equivalence has not been piloted. |
| Source currency | **OPEN — bounded reviews recorded; other gates remain** | F1–F6 and 38 topic sources are registered with limitations. Seven mandatory rows have bounded topic closure; five prioritized vendor/market/obligations rows and other lesson-specific reviews remain OPEN. No unperformed vendor, market, API, or adoption review is claimed. |
| Curriculum authority | **OPEN — blueprint wording decision required** | Blueprint line 368 says “retries three times,” while line 372 calculates three total attempts. Lesson data follows the arithmetic (one initial plus two retries); the authority owner must reconcile the wording. The discrepancy is preserved in `docs/sources/authoring-contracts.md`. |
| Accessibility engineering | **Automated fixes verified — manual review open** | Ten deterministic axe states and mobile drawer/reflow/contrast/target regressions pass in the integrated gate. Manual screen-reader, dynamic-text, keyboard/mobile, and print reviews remain open. |
| Offline and PWA | **Round-four fallback fix integrated — review pending** | Twenty-three precache assets, shell-route-only offline HTML fallback (uncached non-shell navigations fail instead of receiving HTML), real Chromium online-update/offline-navigation, HTTP 503 fallback, 204/206 non-caching, non-navigation shell protection, and isolated direct `file://` IIFE tests pass. Whole-branch re-review remains open. |
| Capstone calibration | **Open — human evidence required** | Rubric and defence artifacts exist, but no independent double-scored dossiers or defence recordings have been calibrated. |
| Learner piloting | **Open — human evidence required** | No mixed business/technical target-learner pilot has been performed. |
| Qualified human reviews | **Open — human evidence required** | Legal, regulatory, privacy, sector-safety, and human security reviews have not been performed. |
| Independent whole-branch review | **OPEN — fresh whole-branch verdict required** | Whole-branch review at `d175122` confirmed prior persistence, persistence-failure, offline-fallback, pricing, and lab/redaction fixes were closed but returned NO-GO for off-by-one diagnostic option support, repeated-placeholder lab bypasses, missing conflicting-source enforcement, a valid-contract-builder warning, and the irreversible/misleading proposal lock. Those follow-up fixes are integrated with a 640-test gate. A fresh independent whole-branch verdict is required. |
| Operator documentation | **Complete** | `README.md`, `docs/IMPLEMENTATION.md`, `docs/VALIDATION.md`, source register, and this gate are present. |

## Current round-three command evidence (fresh whole-branch review pending)

```text
npm run check:final

Valid final course: 30 lessons, 242 questions.
course-data.js is up to date: 30 lessons, 242 questions.
course-bundle.js is up to date.
tests 640
pass 640
fail 0
Capstone UI smoke passed: self-audit is non-passing; complete local evidence is required and remains unverified.
Recovery UI smoke passed: invalid storage is preserved and read-only saves are rejected.
Recording UI smoke passed: validation, export, quota atomicity, later-save isolation, and backup-failure recovery.
Mobile accessibility smoke passed: drawer focus, reflow, placeholder, and summary targets.
Offline update smoke passed: online revalidation updates Cache Storage and offline reload uses it.
Targeted quiz smoke passed: fixed-question helpers are formative, non-passing, and non-completing.
Capstone guidance UI smoke passed: scale, artifact routes, case safety, and data rule render.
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
7. **Blueprint authority decision:** reconcile line 368’s “retries three times” with line 372’s three-total-attempt arithmetic. Until that decision is recorded, lesson data follows the arithmetic and the discrepancy remains OPEN in `docs/sources/authoring-contracts.md`.

## Release rule

Do not mark the course **approved for human release** until every required human gate has recorded evidence and all Critical/Important review findings are closed. Automated tests and AI-assisted reviews do not satisfy these human gates.
