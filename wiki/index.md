# ContextEngineering — Knowledge Wiki Index

**ContextEngineering** is a self-contained, local-first interactive course of 30 lessons in five levels (101–PhD) that teaches mixed business and technical learners to design, evaluate, secure, operate, and govern the information, instructions, memory, tools, state, and constraints supplied to AI systems. The repo ships authored lesson JSON, a vanilla HTML/CSS/JS runtime, generated offline bundles (`course-data.js`, `course-bundle.js`), an independent capstone, and Node/Playwright verification tooling. It is the recommended successor to SystemsThinking, though standalone. Public docs claim a 640-test technical gate and an independent technical whole-branch GO at `4292ba9`; human release gates remain open.

## Concepts

| Entity | Description |
|---|---|
| [Course Overview](entities/concepts/course-overview.md) | Purpose, audience, five-level structure, case packs, and course status |
| [Content Model](entities/concepts/content-model.md) | Manifest, lesson JSON schema, capstone/nano/diagnostic inputs, generated bundles |
| [Lesson Structure](entities/concepts/lesson-structure.md) | Required lesson fields, lenses, exercises, labs, source notes, and question banks |
| [Assessment and Capstone](entities/concepts/assessment-capstone.md) | Quiz sampling/scoring, nano-projects, PHD-NANO, and independent capstone rubric |
| [Progress and Evidence](entities/concepts/progress-evidence.md) | Local progress model, strict validation, export/import, review queue, recovery |
| [PWA and Offline](entities/concepts/pwa-offline.md) | Service-worker cache, network-first strategy, and `file://` support |
| [Validation and Release Gates](entities/concepts/validation-release-gates.md) | Validator, drift checks, test gate, and open human release gates |

## Tools

| Entity | Description |
|---|---|
| [Build and Authoring Scripts](entities/tools/build-scripts.md) | `validate-course.mjs`, `build-course-data.mjs`, `build-browser-bundle.mjs`, npm scripts |
| [Test Harness](entities/tools/test-harness.md) | Node tests, Playwright/axe smokes, CI workflow, and security/offline coverage |

## People

No named individuals or roles are documented in the repository; authorship/ownership is not recorded in repo files.

## Open questions / gaps

- Human release gates (learner piloting, capstone calibration, legal/privacy/security review, manual accessibility review, currency review, blueprint wording decision) are explicitly **open** in `docs/RELEASE_GATE.md`.
- Current vendor prices, limits, API/cache semantics, and market claims are deliberately excluded pending primary-source verification.
- No person/owner mapping for curriculum authority or content review exists in the repo.
- `docs/plans/2026-12-27-context-engineering-course-design.md` carries stale “fixes are in progress” wording (see [Validation and Release Gates](entities/concepts/validation-release-gates.md)).

Last updated: 2027-01-01 | Sources: README.md, docs/IMPLEMENTATION.md, docs/RELEASE_GATE.md, docs/VALIDATION.md, package.json
