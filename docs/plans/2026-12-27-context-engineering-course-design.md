# Context Engineering Course Design

**Date:** 2026-12-27  
**Status:** Round-four follow-up fix wave integrated and independently verified; 640-test gate passed, technical whole-branch review GO at `4292ba9`; human release gates remain open
**Repository:** `WibbleWorks/ContextEngineering`  
**Scope:** Course curriculum and a static interactive implementation. Whole-branch review fixes are in progress; see `docs/RELEASE_GATE.md` for current blockers.

## Purpose

Teach mixed business and technical learners to design, evaluate, secure, operate, and govern the information, instructions, memory, tools, state, and constraints supplied to AI systems.

“Context engineering” is used as an emerging term with an explicit working definition: designing the system that supplies the right context at the right time, including its organisational ownership, permissions, provenance, evaluation, and human accountability. It is not presented as settled universal doctrine or as a synonym for a larger prompt.

The course is the recommended successor to **Systems Thinking & Design**, but it is standalone and its capstone is independent.

## Validated decisions

| Decision | Agreement |
|---|---|
| Audience | Mixed business and technical learners |
| Depth | 101 through PhD |
| Size | 30 lessons; five levels of six |
| Estimated workload | Approximately 1,500 minutes, including exercises and capstone |
| Cases | Learner-selected logistics, healthcare, financial-services, or authorised sanitised case |
| Special thread | Two linked Token’omics lessons |
| Assessment | Independent Context System Design and Evaluation Dossier |
| Repository | Self-contained public project with local copies of shared documents |

## Level model

| Level | Purpose | Lessons |
|---|---|---|
| 101 — Foundations | Context language, contracts, quality, and failure analysis | 1–6 |
| 201 — Intermediate Practice | Budgets, retrieval, selection, memory, state, and tools | 7–12 |
| 301 — Advanced Decisions | Assembly, architecture options, Token’omics I, evaluation, and security | 13–18 |
| 401 — Expert Delivery | Production, Token’omics II, governance, pre-mortems, and strategy | 19–24 |
| PhD — Research & Capstone | Evidence, adaptation, frontier topics, interoperability, and independent design | 25–30 |

## Curriculum threads

- Prompt engineering versus context engineering.
- Context as a socio-technical system with task and context contracts.
- Relevance, authority, freshness, provenance, permissions, and absence behaviour.
- Context budgets, retrieval, chunking, metadata, ranking, reranking, and selection.
- Memory, history, operational state, tool schemas, tool outputs, and permissions.
- Assembly pipelines, grounded generation, and long-context/retrieval/fine-tuning options.
- Retrieval, context, generation, and business-task evaluation.
- Security, privacy, adversarial context, observability, reliability, and governance.
- Context pre-mortems with controls, owners, triggers, and decision changes.
- Organisational roles, market positioning, interoperability, and conditional commodity roadmaps.
- Research methods, adaptive context, multimodal/real-time/personalised context, and portable context.

## Token’omics thread

**Token’omics** is a course label for the economics of context consumption and value creation, not a settled academic discipline.

- **Lesson 16 — Token’omics I:** input/output/cached/tool-related categories to verify at implementation; window capacity versus usable context; instructions, retrieval, history, tool schemas/results, duplication, retries, and agent-loop multipliers; latency; and a trace-driven calculator lab.
- **Lesson 20 — Token’omics II:** cost per attempt versus verified successful outcome; acceptance, review, rework, and hidden costs; optimisation trade-offs; sensitivity analysis; showback/chargeback; falling-cost scenarios; and an investment-roadmap lab.

No current vendor prices are embedded in the blueprint.

## Lesson and assessment contract

Every lesson specifies stable ID, prerequisites, timing, 2–4 measurable outcomes, a concrete example, business and technical lenses, a why-focused worked example, progressive exercises, misconception checks, failure modes, an 8–10-item assessment-bank specification, and sources with currency-review requirements.

Five questions are sampled per attempt. Level pass marks are 60%, 70%, 75%, 80%, and 80%; only passing attempts complete lessons. The capstone uses six 0–4 criteria, requiring 18/24, no zero, and at least 2/4 on negative outcomes/security/accountability. Critical unsafe, unlawful, or privacy-violating recommendations require revision.

## Self-contained repository policy

`docs/curriculum/shared-case-packs.md` and `docs/curriculum/assessment-framework.md` are local copies so this repository does not depend on a parent workspace or sibling checkout. The Systems Thinking repository has its own copies. Changes to common rules or case facts should be reviewed deliberately for cross-course consistency rather than assumed to synchronise automatically.

## Existing course implementation reference

Review of the existing GenAI, PBAC, and Quantum projects identified reusable patterns and known pitfalls:

- **PBAC** is the strongest general-purpose static-shell reference: search, notes, glossary, multiple quiz types, PWA, validation, and accessibility tests.
- **Quantum** provides the better pass-only lesson-completion behavior and all-lesson progress denominator.
- **GenAI** provides JSON-authoring, code-block action, Pyodide-lab, and capstone presentation patterns that may be borrowed selectively.

Do not clone any course unchanged. Centralise prerequisite enforcement in the lesson controller rather than relying on sidebar locking; calculate progress against all lessons; use unique localStorage, export, service-worker, and optional cloud-sync namespaces; replace domain-specific tests and branding; and prevent the completion-logic and documentation drift found in the existing projects.

## Deferred implementation decisions

- Visual design, interactive labs, authoring format, and static-site structure.
- Optional accounts, certificates, and progress synchronisation.
- Current vendor prices, context limits, caching and tool-charging semantics, APIs, and standards status.
- Full quiz questions, numeric answer review, accessibility artifacts, security review, and learner pilots.

## Review gate

Implementation requires the gates in the blueprint and `docs/curriculum/validation-report.md`: coverage, assessment validity, Token’omics arithmetic and assumptions, security/privacy, case equivalence, source currency, accessibility, capstone calibration, and implementation readiness.

## Implementation resolution — 2026-12-27

- **Visual design:** implemented as a responsive technical field manual with light/dark themes, editorial type, schematic grids, and reduced-motion support.
- **Interactive labs:** implemented as 28 accessible lab types covering all 30 lessons with fictional data and text alternatives.
- **Authoring format:** JSON is the source of truth; deterministic generated `course-data.js` and classic IIFE `course-bundle.js` files support offline and direct `file://` use, with drift checks for both.
- **Static site:** implemented with vanilla HTML/CSS/JavaScript and no runtime dependencies or application server.
- **Accounts and synchronisation:** not implemented; they were optional. Local progress plus validated JSON export/import is the portability boundary. A local “Certificate of Coursework Completion” record is implemented for the 29 taught lessons plus recorded local capstone submission evidence, with independent capstone assessment left external/unverified; it is not a central credential.
- **Current vendor details:** prices, context limits, cache/tool-charging semantics, APIs, standards adoption, and market positioning remain excluded pending fresh primary-source review.
- **Assessment content:** all 242 questions are authored and numeric examples independently checked. Constructed responses are formative; the independent capstone is never auto-passed.
- **Accessibility and security:** automated security, browser, offline, and ten-state axe checks pass. Manual screen-reader, human security, legal/privacy, learner-pilot, and independent capstone-calibration gates remain open.
- **Round-four evidence:** `npm run check:final` passes 640 Node tests plus all browser, security, recording, recovery, offline-update, mobile-accessibility, keyboard-focus, direct-file, and accessibility suites. Independent technical whole-branch review returned GO at `4292ba9`; human release gates remain open. See `docs/VALIDATION.md` and `docs/RELEASE_GATE.md`.
