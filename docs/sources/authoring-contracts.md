# Authoring, Validation, and Progress Contract Ruling

**Status:** Contract ruling for implementation owners; this is not final-course approval, learner calibration, whole-branch approval, or human release.

## 1. Partial courses are valid authoring artifacts, not completion evidence

Default validation accepts an empty course and **prerequisite-closed sparse partial courses** containing otherwise complete lessons. Empty levels may occur before, between, or after authored levels, matching the course builder’s structural support.

Within each nonempty level, lesson numbers start at that level’s approved starting number and remain contiguous in manifest order. Lesson ID, level, and number must agree. This is level-local authoring order, not a requirement that every partial array begin again at Lesson 1. Gaps within a nonempty level remain invalid.

A partial slice must be prerequisite-closed: every ordinary prerequisite is present on an earlier lesson, apart from the explicitly governed `PHD-NANO` milestone rule. An external or unknown prerequisite is not silently waived. The builder’s ability to emit a structural slice does not prove that the slice passes content validation or that a learner may complete it.

Final validation remains separate and requires exactly 30 lessons in the approved order, six per level, and 242 questions. Progress recording and import likewise require prerequisite closure; partial-course support must never bypass an absent prerequisite or certify course completion.

**Validator owner action:** replace global array-index numbering in default mode with the level-local rule above while preserving final validation and prerequisite checks. `tests/content-authoring-contracts.test.mjs` supplies the sparse Lesson 13 regression.

## 2. Fractional formative rubric points are valid; capstone scores remain integer-only

Constructed-response lesson items are formative and self-assessed. Their rubric criteria may assign any positive finite number of points, including **fractional points**, when weighted evidence requires them. Neither JSON Schema nor course validation may reject those points merely because they are fractional.

Quiz progress evidence must preserve the same arithmetic:

- `earned` and `possible` may be finite fractional numbers, with `0 <= earned <= possible` and `possible > 0`;
- sampled `possible` must equal the sum of the sampled questions’ point values;
- `score` is the rounded value of `100 * earned / possible`;
- `passed` is determined from the unrounded ratio and the lesson threshold;
- nested concept-score evidence follows the same ratio rules; and
- rounded-only legacy evidence must not be used to disguise an impossible raw ratio when question metadata is available.

Do not enumerate attainable scores with `Array.from({ length: possible + 1 })` or require integer raw totals: both reject valid fractional rubrics. Implementation must instead validate the supplied raw ratio directly and, when needed, derive attainable increments from the actual rubric points.

The independent capstone is a different instrument. Its six criterion scores remain integers from 0–4, with the existing 18/24, no-zero, C5-minimum, and critical-revision rules. Fractional formative lesson rubrics do not relax that capstone contract.

**Progress owner action:** preserve and validate fractional raw evidence rather than rejecting it as non-integer. `tests/content-authoring-contracts.test.mjs` supplies valid 4.75/4.75 evidence and a contradictory-pass regression that must fail for ratio reasons, not merely because the values are fractional.

## 3. Evidence boundary

These rules align authoring, building, validation, and progress evidence without treating partial authoring as release evidence. They do not establish source currency, learner calibration, independent capstone calibration, whole-branch approval, or human release.

## 4. OPEN authority reconciliation — binding blueprint preserved

The blueprint was not edited. The following notes keep authority-versus-data discrepancies visible instead of silently rewriting either side.

### CE-201-12 — OPEN missing-observation-time contract verification

- **Binding authority:** Blueprint line 270 says the route tool’s schema omits the observation time. Defining `observedAt` in `resultSchema` and setting the baseline value to `null` is a different contract.
- **Data reconciliation:** Lesson JSON now has `resultSchema: { "status": "string" }` and baseline `result: { "status": "available" }`; neither contains `observedAt`. The opening and worked example use the missing-field scenario.
- **Negative variants:** `malformed`, `denied`, `stale`, and `adversarial` records remain. The baseline exercises missing metadata, the malformed variant supplies invalid metadata, and the stale variant supplies an old timestamp. `decisionTime: "2026-12-27T10:00:00Z"` and `maxObservationAgeMs: 604800000` make the seven-day freshness rule machine-readable.
- **OPEN gate:** The lab owner must preserve warnings for both missing and invalid observation metadata and for timestamps older than the policy maximum. Authority review remains open; this note does not approve the renderer or the blueprint.

### CE-301-16 — OPEN blueprint opening/arithmetic discrepancy

- **Binding discrepancy:** Blueprint line 368 says “retries three times,” which literally suggests one initial attempt plus three retries. Blueprint line 372 instead calculates **three total attempts**: `3 × 12,000 + 2 × 4,000 = 44,000` input tokens and `3 × 1,000 = 3,000` output tokens.
- **Data reconciliation:** The lesson opening now says **“three total attempts (one initial plus two retries)”**. `attemptSemantics` is `{ "totalAttempts": 3, "initialAttempts": 1, "retryAttempts": 2 }`, matching the three attempt records, two retry links, and published arithmetic.
- **OPEN gate:** The authority owner must reconcile the blueprint’s opening wording with its arithmetic. Do not silently rewrite the blueprint, inflate the attempt count, or change the published totals to match the ambiguous opening.

## 5. Resolved authority-versus-data gaps and remaining integration

### RESOLVED — CE-401-20 sensitivity

- **Data reconciliation:** `lab.data.sensitivity.retrievalSize` now models 6,000 → 12,000 retrieval tokens per attempt with 6,000 other input tokens. Its exact result is 18,000 input tokens per attempt, model cost 150, total cost **210**, **2.1/attempt**, and **2.625/verified success**. `sensitivity.retries` models a 20% retry rate: 20 retries, 120 total attempts, total cost **180**, **1.5/attempt**, **2.25/verified success**, and outcomes `80 + 2 + 38 + 0 = 120`.
- **Required extensions:** `sensitivity.extensions` now contains both `demand-shock` (**445 total**, **2.225/attempt**, **3.178571…/verified success**, 40 unclassified) and `regulation-driven-review-increase` (**190 total**, **1.9/attempt**, **2.375/verified success**). The regulation variant increases review cost from 30 to 60.
- **Published controls preserved:** Core scenario and roadmap IDs remain `acceptance-drop`, `price-drop`, and `demand-shock`; the baseline remains 160 and `optimisationGuardrails` is unchanged. The new records are separate from those three core scenarios.
- **Evidence:** `Lesson 20 sensitivity covers retrieval size, retries, demand shock, and regulation-driven review without changing core controls` recomputes every result with `calculateUnitEconomics` and checks the formulas and outcome populations.
- **Renderer integration:** implemented and covered by `tests/labs-sensitivity.test.mjs`; the renderer consumes `sensitivity.retrievalSize`, `sensitivity.retries`, and `sensitivity.extensions` without adding them to the three core roadmap scenarios. Independent human review remains open.

### RESOLVED — CE-301-16 and CE-401-20 X1/X2

- **Lesson 16:** Q5 is the application/A3 loop-diagnosis item; Q6 is the artifact/X2 latency-cost trace critique; Q8 remains the failure item; Q9 is a true numeric/X1 calculator check with `type: numeric`, answer **3,000 output tokens**, and independent input of `3 × 1,000 + 2 × 0`. Its explanation reconciles the separate **44,000 input / 3,000 output** arithmetic. Q9 is no longer a multiple-choice recognition item.
- **Lesson 20:** Q5 is the failure/F1 hidden-cost and perverse-incentive item; Q6 remains application/A3; Q8 is the artifact/X2 showback-investment roadmap critique; Q9 is a true numeric/X1 model check with `type: numeric`, answer **1.6 fully loaded cost per attempt**, and an explanation reconciling **1.0** model-bill and **2.0** per-verified-success arithmetic. Q9 is no longer a multiple-choice recognition item.
- **Counts and IDs:** both banks retain nine stable question IDs and the blueprint-required distribution `{ recall: 2, application: 3, analysis: 1, failure: 1, artifact: 1, numeric: 1 }`. Converting CE-301-16-Q5 and CE-401-20-Q5 to multiple-choice while restoring Q9 to `type: numeric` in both banks leaves the full-bank single-choice census at **184** and numeric items at **8**; the course total remains **242 questions**.
- **Evidence:** the `distinct blueprint X1/X2 items with required tags` tests require `type: numeric`, answer/tolerance/unit fields, absence of options, and preserved arithmetic for both X1 items. The census diagnostic also rejects first-position concentration and extreme per-bank length cues; distractor rewrites and option reordering preserve IDs, answer keys, and correct semantics. This is machine-checked concurrence with the cited requirements, not independent human assessment approval.
- **Remaining authority decision:** none for these item/tag counts after the recorded reconciliation. Independent assessment-authority review remains unclaimed. No additional renderer fields are required for the quiz tags; sensitivity renderer integration is covered by focused tests while independent human review remains open.
