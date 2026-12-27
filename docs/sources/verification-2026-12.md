# Context Engineering Verification Record — 2026-12

**Access date:** 2026-12-27  
**Reviewer:** Inline implementation controller, with executable source and content tests.  
**Evidence boundary:** This record verifies sources and internal consistency. It is not a human learner pilot, legal opinion, security certification, or independent capstone calibration.

## Method

- Directly fetched primary papers and official pages for F1–F6; search results were used only for discovery.
- Compared every lesson `sources[].id` and `sources[].url` with `source-register.md` using `tests/sources.test.mjs`.
- Checked all 30 lessons for source presence, exact URL consistency, review metadata, and real ISO `reviewedAt` dates when present.
- Used Context7 for Playwright and `@axe-core/playwright` APIs before writing browser-test configuration. Relevant documentation: https://playwright.dev/docs/library and https://github.com/dequelabs/axe-core-npm/blob/develop/packages/playwright/README.md.
- Tavily CLI was unavailable because its stored OAuth refresh failed with HTTP 401 `invalid_grant`. No interactive login was attempted; the built-in web-search integration and direct fetches were used instead.

## Claim review matrix

| Claim area | Evidence and status | Permitted course wording | Limit / action |
|---|---|---|---|
| Context engineering definition | Course design plus F1/F6; **teaching definition, not universal doctrine** | “In this course, context engineering means designing the system that supplies the right information, instructions, memory, tools, state, and constraints at the right time.” | Emerging term; do not attribute universal consensus or a single vendor definition. |
| Retrieval and grounding | F1; **verified foundational paper with limits** | Indexing, query formulation, retrieval, and claim grounding are distinct stages. | Original RAG results do not prove every implementation is grounded or permissioned. |
| Long context versus retrieval | F2 and LaRA supplementary evidence; **conditional comparison** | The better option depends on task, model, data, context length, retrieved chunks, and cost. | No universal winner, current vendor ranking, or capacity-equals-attention claim. |
| Memory and adaptation | F6; **author taxonomy with limits** | History, persistent memory, external state, and parameter adaptation have different lifecycles. | Taxonomy is not an efficacy or safety guarantee; writes need correction, expiry, permission, and rollback. |
| Evaluation and judges | F5; **reliability challenges verified** | Automatic evaluation needs bias, robustness, disagreement, and human/domain review. | No automated capstone grade and no judge-only high-stakes assessment. |
| Prompt injection and adversarial context | F3; **current official 2026 guidance fetched** | Use defense-in-depth, deterministic controls, least privilege, approval, memory-write controls, and adaptive tests. | Prompt-only controls are insufficient; incident statistics are not independently replicated here. |
| Governance and compliance | F4; **official NIST publication verified** | AI RMF and its GenAI Profile inform governance, measurement, risk, and oversight. | Voluntary framework; not legal advice or proof of compliance. Qualified review is required. |
| Interoperability and standards | No named standard is required by lesson JSON; **current-state claims excluded** | Portability includes data, behaviour, tools, memory, identity, and semantics; round-trip enforcement must be tested. | Verify status, scope, version, and adoption before naming a standard or claiming support. |
| Multimodal, real-time, personalised context | Design guidance informed by F3–F6; **no universal efficacy claim** | Align timestamps, identity, consent, accessibility, freshness, and fallback. | Do not claim that more signals or personalisation always improves outcomes or legitimacy. |
| Market and commoditisation | Course strategy framework; **hypotheses only** | Product value and infrastructure can evolve differently; roadmaps need signposts and alternatives. | No current market positioning, market share, customer adoption, or inevitable-commodity claim. |

## Excluded from numeric or current-state content

The following are deliberately excluded until a fresh primary-source review is recorded:

- **vendor prices:** no price-per-million-token values, discounts, or price forecasts;
- **context-window limits:** no current maximums and no inference that capacity proves relevance or attention;
- **cache and tool-charging semantics:** no universal cached-token discount, free tool call, or provider-independent billing rule;
- **API support:** no claim that a current model, vendor, or platform supports a particular feature;
- **standards adoption:** no claim that a standard is current, universally adopted, or sufficient for safety;
- **current market positioning:** no current market share, vendor rank, customer adoption figure, or deterministic commoditisation forecast.

Lesson 16 pricing fields are `null` with an implementation-time verification note. Economic examples use illustrative units, not vendor prices.

## Token’omics arithmetic verification

All formulas were independently recomputed and are covered by `tests/tokenomics.test.mjs`, content tests, and lab default-input smoke tests.

| Check | Formula | Verified result |
|---|---|---:|
| One attempt input | 2,000 + 6,000 + 1,000 + 3,000 | **12,000 tokens** |
| Three attempts plus two extra retrieval calls | 3 × 12,000 + 2 × 4,000 | **44,000 input tokens** |
| Output across three attempts | 3 × 1,000 | **3,000 output tokens** |
| Latency components | 900 + 200 + 4,200 + 700 + 300 + 1,200 | **7,500 ms** |
| Model-bill cost per attempt | 100 / 100 | **1.0** |
| Total service cost | 100 + 30 + 20 + 10 | **160** |
| Fully loaded cost per attempt | 160 / 100 | **1.6** |
| Cost per verified success | 160 / 80 | **2.0** |
| Sensitivity: price drop | (60 + 30 + 20 + 10) / 80 | **1.5** |
| Sensitivity: acceptance drop | (100 + 45 + 35 + 10) / 60 | **3.1667** (rounded) |
| Quiz pass boundary | 119/200 = 59.5% | Displays **60%** but **does not pass** a 60% threshold |

Cached tokens are treated as a subset of input and are never added twice. Zero verified successes returns `null`, not infinity. Harmful and unresolved cases are reported separately and are not counted as successes.

## Schema and content audit

- Strict final validation passes: **30 lessons, 242 questions, 1,500 minutes**.
- Every bank has 8–10 questions with five sampled and the required cognitive distribution.
- `PHD-NANO` is accepted only for Lesson 29; other lessons and unknown milestones remain invalid.
- `reviewedAt` now requires a real ISO calendar date, including rejection of impossible dates such as 2026-02-30.
- JSON Schema and the handwritten validator now both reject whitespace-only required strings.
- The generated offline bundle includes all lessons, questions, and `capstone.json`; `build:check` detects drift.

## Human review still required

The following gates are **not performed or claimed** by this record:

- Mixed business and technical learner piloting with representative target users.
- Independent capstone calibration and double-scored sample dossiers or defence recordings.
- Qualified legal, regulatory, privacy, and sector-specific safety review.
- Human security review and adaptive red-team execution beyond the course’s synthetic examples.
- Full screen-reader review and manual keyboard/mobile accessibility evaluation.
- Real-world vendor price, API, cache/tool-charging, context-limit, and standards-adoption verification.

Automated tests and AI-assisted reviews are useful evidence but are not substitutes for these human gates. Task 13 must record browser and axe results separately, and `docs/RELEASE_GATE.md` must leave any unperformed human gate explicitly open.
