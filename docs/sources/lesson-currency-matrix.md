# Lesson Claim and Currency Matrix

**Review date:** 2026-12-27  
**Status:** **OPEN — lesson-specific claim mapping and current-topic reviews are not complete.**

The F1–F6 register in `source-register.md` records central bibliographic evidence. It does not by itself prove that every lesson’s topic, current documentation, market claim, or vendor-specific statement was reviewed. This matrix makes the remaining work explicit. No row below is represented as a completed current-vendor, market, standards-adoption, or API review.

**Focused mandatory-topic review:** [topic-review-2026-12.md](topic-review-2026-12.md). Seven rows are **CLOSED — bounded topic review** only; this is not current vendor verification, qualified human review, whole-branch approval, or human release. Five prioritized rows remain OPEN, and every unreviewed row remains OPEN.

| Lesson | Required claim/topic review | Current evidence and limitation | Status |
|---|---|---|---|
| CE-101-01 | Context-system definition and categories | F1/F2 framing registered; lesson-specific claim mapping open. | OPEN |
| CE-101-02 | Context inventory, authority, and non-context examples | F2/F3 registered; current incident/example review open. | OPEN |
| CE-101-03 | Socio-technical actors, incentives, and escalation | F3/F5 registered; current incident and evaluation guidance open. | OPEN |
| CE-101-04 | Task/context contracts and human approval | F3/F4 registered; current contract/approval guidance open. | OPEN |
| CE-101-05 | Relevance, authority, freshness, provenance | F1/F2/F3 registered; current source-quality guidance open. | OPEN |
| CE-101-06 | Failure chains and evaluation | F3/F5 registered; current incident/evaluation review open. | OPEN |
| CE-201-07 | Context budgets, latency, attention, and cost | F1/F2 registered; provider-neutral measurement review open; no current prices claimed. | OPEN |
| CE-201-08 | Retrieval foundations and abstention | F1/F2 registered; current retrieval/evaluation research mapping open. | OPEN |
| CE-201-09 | **Chunking, metadata, and document processing research** | [T01–T03 and T34](topic-review-2026-12.md) directly reviewed: conditional chunk-size/structure findings and metadata patterns; no universal size, processing-efficacy, or permission-inheritance claim. | CLOSED — bounded topic review |
| CE-201-10 | **Ranking, reranking, and selection research** | [T04–T06](topic-review-2026-12.md) directly reviewed: candidate recall, reranking, set selection, position slices, and task utility are distinct; no universal ranker or position rule. | CLOSED — bounded topic review |
| CE-201-11 | Memory, history, correction, and expiry | F2/F5 registered; current memory/state guidance open. | OPEN |
| CE-201-12 | **Current OWASP GenAI and tool/agent documentation** | [T07–T12](topic-review-2026-12.md) directly reviewed: OWASP 2026 and MCP 2026-07-28 guidance; no control guarantee, recognised-standard status, adoption, or vendor-support claim. | CLOSED — bounded topic review |
| CE-301-13 | **Orchestration and assembly survey** | [T13–T14](topic-review-2026-12.md) directly reviewed as research taxonomies covering state, feedback, safety, cost, and evaluation; not proof of production practice or that more agents help. | CLOSED — bounded topic review |
| CE-301-14 | Grounding, citation, and abstention evaluation | F1/F2/F3 registered; current evaluation guidance open. | OPEN |
| CE-301-15 | **Long context, fine-tuning, retention, and current documentation** | [T15–T22](topic-review-2026-12.md) reviewed. **Blocker:** fresh long-context replication plus intended provider/model/endpoint limits, fine-tuning availability, retention/cache/application-state behaviour, and contractual terms still need dated human verification. | OPEN — current documentation/retention gate |
| CE-301-16 | **Provider-neutral billing, charging, context limits, cache, and measurement** | [T18–T26](topic-review-2026-12.md) reviewed: provider usage fields and cache categories differ, so no universal formula. **Blocker:** intended-provider tool charges, inclusion rules, limits, failed-request treatment, and actual exports/invoices remain unverified. | OPEN — charging/measurement gate; no vendor claims allowed |
| CE-301-17 | Evaluation slices, metrics, and human review | F2/F5 registered; current evaluation guidance open. | OPEN |
| CE-301-18 | **Current OWASP, NIST, and applicable privacy/security obligations** | [T07–T12](topic-review-2026-12.md) supply technical guidance only. **Qualified legal/regulatory/privacy/security/sector-safety obligations review remains human-open.** | OPEN — qualified human gate |
| CE-401-19 | **Observability and reliability guidance** | [T28–T30](topic-review-2026-12.md) directly reviewed: telemetry signals, correlated spans, SLI/SLOs, incomplete traces, clock skew, and telemetry privacy; no current release or vendor-stack claim. | CLOSED — bounded topic review |
| CE-401-20 | **Financial/technical docs; charging, caching, routing, hosting, fine-tuning** | [T16 and T21–T27](topic-review-2026-12.md) reviewed. **Blocker:** actual SKUs/rates/invoices, hosting/storage/egress/operations/labour costs, routing quality/privacy evidence, and current fine-tuning terms remain unverified; no current prices claimed. | OPEN — financial/technical gate |
| CE-401-21 | Governance, versioning, audit, and compliance | F4 registered; applicable obligations review open. | OPEN |
| CE-401-22 | Pre-mortem, owners, triggers, and verification | F3/F4/F5 registered; current risk guidance open. | OPEN |
| CE-401-23 | Operating models, RACI, skills, and incentives | F4/F5 registered; current operating guidance open. | OPEN |
| CE-401-24 | **Current market, customer, and standards evidence; optional Wardley reference** | [T34–T38](topic-review-2026-12.md) reviewed, but Eurostat measures broad AI use only. **Blocker:** case-relevant independent customer/market evidence and an authoritative optional Wardley review are missing; no universal stage or commoditisation claim allowed. | OPEN — market/customer gate |
| CE-PHD-25 | Research methods, baselines, holdouts, and uncertainty | F1/F2/F5 registered; current methods review open. | OPEN |
| CE-PHD-26 | Adaptation, fine-tuning, and evidence portability | F1/F2/F5 registered; current adaptation review open. | OPEN |
| CE-PHD-27 | **Multimodal, real-time, memory, and personalisation research** | [T31–T33](topic-review-2026-12.md) directly reviewed: personalisation, streaming, and memory taxonomies with explicit freshness/consent/equity limits. F6 and the Lesson 27 citation were synchronised to the directly verified v2 on 2026-12-27. | CLOSED — bounded topic review |
| CE-PHD-28 | **Recognised standards-body documentation; status/scope/adoption/version** | [T34–T37](topic-review-2026-12.md) directly reviewed: exact W3C status/scope/version plus historical and December 2026 implementation evidence. Mixed/dated results are not universal or current market adoption; partner support remains case-specific. | CLOSED — bounded topic review |
| CE-PHD-29 | Shared assessment framework, case packs, and proposal evidence | Internal artifacts present; every external proposal claim needs dated review or assumption label. | OPEN |
| CE-PHD-30 | F1–F6 as relevant, shared cases/framework, and dossier claims | Internal artifacts present; every fast-moving/vendor claim needs dated review or assumption label. | OPEN |

## Completion rule

A row can move from OPEN only when its exact source title, URL, publication/version date where available, access date, supported claim, limitation, and reviewer are recorded here or in a linked review artifact. **CLOSED — bounded topic review** means only that the named research/guidance topic and its limitations were reviewed; it is not lesson approval, current vendor verification, standards-adoption verification, qualified human review, whole-branch approval, or human release. Current vendor prices, context limits, charging semantics, API support, standards adoption, and market positioning remain excluded until that evidence exists and any required human gate is complete. Qualified legal/regulatory/privacy/sector-safety review and independent human source review remain separate release gates. See [topic-review-2026-12.md](topic-review-2026-12.md) for the evidence catalog, direct-fetch/search-lead distinctions, and precise OPEN blockers.
