# Mandatory Topic Primary-Source Review — December 2026

**Access date:** 2026-12-27  
**Reviewer for every entry:** AI-assisted primary-source review; human verification still required  
**Scope:** Mandatory gaps in `lesson-currency-matrix.md` and the binding source/currency notes in `docs/curriculum/context-engineering-blueprint.md`. `source-register.md` and `verification-2026-12.md` were read as evidence boundaries, not as proof these topic reviews had already occurred.

## Method and evidence boundaries

- **Direct fetch** means the cited page or paper was retrieved and read. **Context7 + direct fetch** means the required Context7 lookup occurred first for library/framework/cloud documentation, followed by an official-page fetch. **Search lead** means discovery only and is not admitted as evidence.
- ArXiv abstract pages establish titles, authors, versions, and submission dates. Full-text HTML was also read where noted. Acceptance comments are reported only when present on the abstract page; no peer-review status is inferred for other papers.
- Living vendor/project pages often display no publication date. This is recorded explicitly rather than inferred from a changelog, example API version, image path, or copyright footer.
- No current price, discount, price forecast, context-window number, or market-share figure is transcribed into the matrix. Vendor field names and charging categories are recorded only to show why trace semantics must be provider/API/model-specific; they are not universal rules or independent vendor verification.
- **CLOSED — bounded topic review** means the named research/guidance topic was reviewed and unsupported generalisations are excluded. It does **not** mean current vendor verification, qualified human review, whole-branch approval, or human release. **OPEN** means the stated blocker remains.

## Disposition summary

| Lesson | Disposition | Boundary / precise blocker |
|---|---|---|
| CE-201-09 | **CLOSED — bounded topic review** | Chunking/metadata evidence reviewed; no universal chunk size, permission-inheritance, or processing-efficacy claim. |
| CE-201-10 | **CLOSED — bounded topic review** | Ranking, reranking, set selection, recall, position, and task-utility evidence reviewed; no universal ranker or position rule. |
| CE-201-12 | **CLOSED — bounded topic review** | OWASP 2026 and MCP 2026-07-28 docs reviewed; no control guarantee, protocol adoption, or vendor-support claim. |
| CE-301-13 | **CLOSED — bounded topic review** | Orchestration surveys reviewed as research taxonomies, not proof of production practice. |
| CE-301-15 | **OPEN — current documentation/retention gate** | Fresh long-context replication plus intended provider/model/endpoint limits, fine-tuning availability, retention, cache/application-state, and contractual terms need dated human verification. |
| CE-301-16 | **OPEN — charging/measurement gate** | Public pages show different trace/charging categories; intended-provider tool charges, cache inclusion, limits, failed-request treatment, and actual exports remain unverified. |
| CE-301-18 | **OPEN — qualified human gate** | Applicable legal/regulatory/privacy/security/sector-safety obligations remain human-open; OWASP/NIST cannot determine them. |
| CE-401-19 | **CLOSED — bounded topic review** | Observability, tracing, SLI/SLO, incomplete-trace, and telemetry-privacy guidance reviewed; no current release or vendor-stack claim. |
| CE-401-20 | **OPEN — financial/technical gate** | Actual SKUs/rates, hosting/storage/egress/operations/labour costs, routing quality/privacy evidence, and current fine-tuning terms remain unverified. |
| CE-401-24 | **OPEN — market/customer gate** | Eurostat measures broad AI use, not context-engineering adoption/commoditisation. Case-specific independent evidence and an authoritative optional Wardley review remain missing. |
| CE-PHD-27 | **CLOSED — bounded topic review** | Multimodal personalisation, streaming, and memory research reviewed; no real-time correctness, consent, equity, accessibility, or universal-benefit claim. |
| CE-PHD-28 | **CLOSED — bounded topic review** | W3C status/scope/version and dated implementation evidence reviewed; historical reports and mixed tests are not universal/current market adoption. |

Seven rows are closed only for bounded topic review. Five rows, including CE-301-18, remain OPEN. All unreviewed matrix rows remain OPEN.

---

## Source catalog

### A. Chunking, document structure, ranking, and selection

### T01 — Fixed-size chunking across datasets and embedding models

- **Title:** Sinchana Ramakanth Bhat, Max Rudat, Jannis Spiekermann, and Nicolas Flores-Herr, *Rethinking Chunk Size For Long-Document Retrieval: A Multi-Dataset Analysis*
- **URL:** https://arxiv.org/abs/2505.21700; full text: https://arxiv.org/html/2505.21700v2
- **Publication/version:** arXiv:2505.21700v2; submitted 27 May 2025, revised 29 May 2025. The HTML body separately displays “August 24, 2026”; that discrepancy is preserved rather than resolved by assumption.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract and full-text HTML.
- **Supported claim:** In the studied fixed-size retrieval experiments, the better chunk size varied with dataset characteristics and embedding model. Smaller chunks worked better for some concise fact-based answers and larger chunks for some dispersed/broader-context answers. This supports evaluation rather than one prescribed size.
- **Limitations:** The study measures retrieval recall, not downstream task quality, metadata correctness, permission inheritance, or production outcomes. It uses string matching and some synthetic/stitched datasets. The date discrepancy and numerical narrative inconsistencies require human bibliographic/replication review before citing exact results.

### T02 — Structure-aware chunking in financial reports

- **Title:** Antonio Jimeno Yepes, Yao You, Jan Milczek, Sebastian Laverde, and Renyu Li, *Financial Report Chunking for Effective Retrieval Augmented Generation*
- **URL:** https://arxiv.org/abs/2402.05131
- **Publication/version:** arXiv:2402.05131v3; submitted 5 February 2024, revised 16 March 2024.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** The authors propose chunking by document-element type rather than treating every paragraph alike and report improved RAG results in their financial-reporting experiments. This supports structure-aware chunking as a candidate to evaluate.
- **Limitations:** Evidence is domain- and pipeline-specific and depends on document-understanding element annotations. It does not establish a universal structural method, boundary-preservation guarantee, metadata schema, or permission model.

### T03 — Chunk metadata and parent/child implementation patterns

- **Title:** *Chunk documents for retrieval* (LangChain documentation)
- **URL:** https://docs.langchain.com/oss/python/langchain/chunking
- **Publication/version:** Living documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/langchain-ai/docs` consulted first, then direct official documentation fetch.
- **Supported claim:** The page describes recursive, token-based, structure-aware, and small-to-big chunking; carrying source/section/position metadata into chunks; storing parent references; and comparing strategies on a fixed evaluation set.
- **Limitations:** Project documentation is not independent efficacy or security evidence. Metadata carriage in a software object does not prove correct effective-date, authority, tenant-permission, or provenance enforcement. Recommendations and package maintenance status can change without a page version date.

### T04 — Set-wise passage selection

- **Title:** Dahyun Lee, Yongrae Jo, Haeju Park, and Moontae Lee, *Shifting from Ranking to Set Selection for Retrieval Augmented Generation*
- **URL:** https://arxiv.org/abs/2507.06838; full text: https://arxiv.org/html/2507.06838v2
- **Publication/version:** arXiv:2507.06838v2; submitted 9 July 2025, revised 10 July 2025; abstract page says accepted to ACL 2025 main as an oral presentation.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract and full-text HTML.
- **Supported claim:** SetR selects a subset from an existing candidate pool for collective relevance, coverage, and diversity rather than only ordering passages individually. The paper evaluates retrieval and end-to-end QA, supporting separation of candidate recall, selected-set quality, and task utility.
- **Limitations:** Experiments use particular multi-hop datasets, models, top-20 candidate pools, and teacher-generated training labels. SetR cannot recover evidence absent from the candidate pool. Results do not prove authority-, freshness-, duplicate-, or permission-aware selection, universal superiority, or production cost benefits.

### T05 — Foundational passage reranking

- **Title:** Rodrigo Nogueira and Kyunghyun Cho, *Passage Re-ranking with BERT*
- **URL:** https://arxiv.org/abs/1901.04085
- **Publication/version:** arXiv:1901.04085v5; submitted 13 January 2019, revised 14 April 2020.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** The paper describes query-based passage reranking with BERT and reports results on TREC-CAR and MS MARCO, providing a foundational example of a second-stage reranker over retrieved passages.
- **Limitations:** These are historical models, datasets, and leaderboards, not current state of the art. The paper does not evaluate context authority, freshness, tenant permissions, set-level diversity, or present-day model behaviour. Reranking remains constrained by first-stage recall.

### T06 — Position effects in long contexts

- **Title:** Nelson F. Liu, Kevin Lin, John Hewitt, Ashwin Paranjape, Michele Bevilacqua, Fabio Petroni, and Percy Liang, *Lost in the Middle: How Language Models Use Long Contexts*
- **URL:** https://arxiv.org/abs/2307.03172
- **Publication/version:** arXiv:2307.03172v3; submitted 6 July 2023, revised 20 November 2023; abstract page says accepted to TACL 2023.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** In the evaluated multi-document QA and key-value retrieval tasks, performance changed with the position of relevant information, often degrading in the middle of long contexts. This justifies position/slice evaluation rather than assuming window capacity proves use.
- **Limitations:** Results are model-, task-, and setup-specific and do not establish a universal position curve for current models or justify a fixed reranking rule. The paper does not evaluate source authority or permissions.

### B. Current OWASP, tool/agent documentation, and orchestration

### T07 — OWASP LLM Top 10 edition index

- **Title:** OWASP GenAI Security Project, *2026 Top 10 Critical Security Risks for LLM Applications*
- **URL:** https://genai.owasp.org/top-10-for-llm-applications-2026/
- **Publication/version:** 2026 edition; exact page publication day not displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of official project page.
- **Supported claim:** The official index presents the 2026 LLM list, including Prompt Injection, Excessive Agency, Unbounded Consumption, Hidden Context Exposure, and Improper Output Handling, and separates current 2026 material from 2025 and 2023/24 archives.
- **Limitations:** OWASP community guidance is not a recognised interoperability standard, certification, or proof that a control works. Some download-link labels on the fetched page still refer to 2025 resources, so link text was not treated as version evidence.

### T08 — Current prompt-injection guidance

- **Title:** OWASP GenAI Security Project, *LLM01:2026 Prompt Injection*
- **URL:** https://genai.owasp.org/llm2026/llm012026-prompt-injection/
- **Publication/version:** 2026 edition; exact page publication day not displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of official project page.
- **Supported claim:** Direct and indirect injection can arrive through user input, retrieved content, tool output, multimodal content, intermediate reasoning, and persistent memory. The page recommends defense-in-depth, deterministic application controls, least privilege, human confirmation for consequential actions, memory-write controls, and adaptive-attacker testing.
- **Limitations:** Incident examples and attack statistics were not independently replicated. Prompt-only filtering is not treated as a security boundary, and no control is represented as guaranteeing prevention.

### T09 — Current excessive-agency guidance

- **Title:** OWASP GenAI Security Project, *LLM03:2026 Excessive Agency*
- **URL:** https://genai.owasp.org/llm2026/llm032026-excessive-agency/
- **Publication/version:** 2026 edition; exact page publication day not displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of official project page.
- **Supported claim:** The page identifies excessive functionality, permissions, and autonomy as root causes and recommends minimising tools/permissions, strict input schemas, user-context authorisation, human approval for high-impact actions, complete mediation outside the model, monitoring, and rate limits.
- **Limitations:** This is community risk guidance, not evidence that every listed mitigation is sufficient or correctly implemented in a particular stack.

### T10 — Current agentic tool-misuse guidance

- **Title:** OWASP GenAI Security Project, *ASI02: Tool Misuse and Exploitation* (OWASP Top 10 for Agentic Applications 2026)
- **URL:** https://genai.owasp.org/agentic-applications-2026/asi02-tool-misuse-and-exploitation/
- **Publication/version:** 2026 edition; exact page publication day not displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of official project page.
- **Supported claim:** Legitimate tools can be misused within authorised privileges through injection, unsafe delegation, chaining, or ambiguous instructions. Controls include per-tool least privilege, action-level authentication/approval, sandbox/egress controls, policy-enforcement middleware, budgets, ephemeral access, and logging.
- **Limitations:** The page still cross-references “LLM06:2025” for Excessive Agency even though the fetched 2026 LLM page labels it LLM03:2026. Cross-edition mappings need human checking. Examples were not independently replicated.

### T11 — MCP tool schemas, results, and security considerations

- **Title:** Model Context Protocol, *Tools*, protocol revision 2026-07-28
- **URL:** https://modelcontextprotocol.io/specification/2026-07-28/server/tools
- **Publication/version:** Protocol revision 2026-07-28; no separate page publication date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/modelcontextprotocol_io_specification_2026-07-28` consulted first, then direct official specification fetch.
- **Supported claim:** Tool definitions can carry input and optional output schemas; results can be structured or unstructured; annotations are untrusted unless from a trusted server. The specification calls for input validation, access controls, rate limiting, output sanitisation, result validation, confirmation for sensitive operations, timeouts, and audit logging.
- **Limitations:** MCP is an open project protocol, not evidence of recognised standards-body status or universal implementation support. Schema conformance does not establish that a result is true, fresh, authorised, or safe.

### T12 — MCP version negotiation

- **Title:** Model Context Protocol, *Versioning and Compatibility*, protocol revision 2026-07-28
- **URL:** https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning
- **Publication/version:** Protocol revision 2026-07-28; no separate page publication date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/modelcontextprotocol_io_specification_2026-07-28` consulted first, then direct official specification fetch.
- **Supported claim:** Requests declare a protocol version; unsupported versions produce an error listing supported versions; modern and legacy behaviour differs. This supports explicit version/capability checks rather than assumed compatibility.
- **Limitations:** No client or server implementation was executed and no adoption or compatibility claim is inferred beyond the specification text.

### T13 — Multi-tool orchestration survey

- **Title:** Haoyuan Xu et al., *The Evolution of Tool Use in LLM Agents: From Single-Tool Call to Multi-Tool Orchestration*
- **URL:** https://arxiv.org/abs/2603.22862
- **Publication/version:** arXiv:2603.22862v2; submitted 24 March 2026, revised 2 April 2026.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** The survey distinguishes isolated tool calls from long-horizon multi-tool orchestration involving intermediate state, execution feedback, changing environments, safety, cost, and verifiability. It organises research around planning/execution, trajectory construction, safety/control, efficiency, open-environment capability, and evaluation.
- **Limitations:** This is a survey of a rapidly developing literature, not replicated evidence that a particular orchestration topology improves production reliability, safety, or cost. It does not prove that more agents help or that linear pipelines are always safest.

### T14 — Autonomous-agent construction and evaluation survey

- **Title:** Lei Wang et al., *A Survey on Large Language Model based Autonomous Agents*
- **URL:** https://arxiv.org/abs/2308.11432
- **Publication/version:** arXiv:2308.11432v7; submitted 22 August 2023, revised 2 March 2025.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** The survey proposes a unified framework for agent construction, reviews applications and evaluation strategies, and identifies challenges. It supplies a broader research map for assembly and evaluation concepts.
- **Limitations:** The authors’ framework is not a standard or proof of production efficacy. Version 7 dates from 2025 and is not represented as an exhaustive 2026 review.

### C. Architecture, retention, charging, hosting, and observability documentation

### T15 — Long-context versus retrieval comparison

- **Title:** Zhuowan Li, Cheng Li, Mingyang Zhang, Qiaozhu Mei, and Michael Bendersky, *Retrieval Augmented Generation or Long-Context LLMs? A Comprehensive Study and Hybrid Approach*
- **URL:** https://arxiv.org/abs/2407.16833
- **Publication/version:** arXiv:2407.16833v2; submitted 23 July 2024, revised 17 October 2024; EMNLP 2024 industry track.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** In the studied settings, long context outperformed RAG on average with sufficient resources while RAG retained a cost advantage; Self-Route was proposed to reduce computation with comparable performance.
- **Limitations:** Results depend on the evaluated models, datasets, resource assumptions, tasks, and cost model. They do not establish a universal architecture winner, current vendor ranking, or proof that capacity equals attention.

### T16 — Parameter-efficient adaptation

- **Title:** Edward J. Hu et al., *LoRA: Low-Rank Adaptation of Large Language Models*
- **URL:** https://arxiv.org/abs/2106.09685
- **Publication/version:** arXiv:2106.09685v2; submitted 17 June 2021, revised 16 October 2021.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** LoRA freezes pretrained weights and injects trainable rank-decomposition matrices, reducing trainable parameters in the authors’ experiments. This supports distinguishing parameter adaptation from supplying current external context.
- **Limitations:** Experiments and resource claims are model/task-specific and dated. The paper does not establish freshness, dynamic access control, retention behaviour, current fine-tuning availability, or production cost.

### T17 — OpenAI data controls and retention

- **Title:** *Data controls in the OpenAI platform*
- **URL:** https://developers.openai.com/api/docs/guides/your-data.md
- **Publication/version:** Living vendor documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/developers_openai_api` consulted first, then direct official documentation fetch.
- **Supported claim:** Retention and Zero Data Retention eligibility vary by endpoint, feature, organisation approval, and application-state requirements; some features retain state until deletion and third-party services have separate policies.
- **Limitations:** This is vendor documentation, not the customer’s contract, account configuration, legal determination, or independent verification. No universal retention period or ZDR coverage is inferred.

### T18 — Anthropic context-window accounting

- **Title:** *Context windows* (Claude Platform Docs)
- **URL:** https://docs.anthropic.com/en/docs/build-with-claude/context-windows (canonical page displayed at https://platform.claude.com/docs/en/build-with-claude/context-windows)
- **Publication/version:** Living vendor documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 resolve/query-docs for Anthropic returned SDK entries rather than official platform documentation; direct official documentation fetch followed.
- **Supported claim:** System prompts, messages, tool definitions/results, documents, and generated output can count toward the window; cache-read and cache-write tokens still occupy it; exact limits and behaviour are model-specific and must be checked in the model table and token-counting guidance.
- **Limitations:** Numerical limits are deliberately not imported. Vendor statements about degradation are not independent replication, and living documentation is not account- or contract-specific verification.

### T19 — Anthropic model capability and lifecycle table

- **Title:** *Models overview* (Claude Platform Docs)
- **URL:** https://platform.claude.com/docs/en/models/overview
- **Publication/version:** Living vendor documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 resolve/query-docs for Anthropic returned SDK entries rather than official platform documentation; direct official documentation fetch followed.
- **Supported claim:** The page provides model-specific context/output limits, capabilities, identifiers, knowledge cutoffs, and retirement information that must be checked for the intended model and platform rather than generalised.
- **Limitations:** Numerical limits and comparative vendor claims are not imported or independently validated. Partner-operated platforms can have different identifiers and lifecycle dates.

### T20 — Anthropic API and data retention

- **Title:** *API and data retention* (Claude Platform Docs)
- **URL:** https://docs.anthropic.com/docs/en/build-with-claude/zero-data-retention (canonical page displayed at https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)
- **Publication/version:** Living vendor documentation; no publication or version date displayed; the page labels one arrangement as beta.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 resolve/query-docs for Anthropic returned SDK entries rather than official platform documentation; direct official documentation fetch followed.
- **Supported claim:** Retention differs by feature, model, platform, data-processor role, and retention arrangement; stateful features, third-party integrations, flagged content, and legal holds require separate review.
- **Limitations:** This is not legal advice, a BAA, an account configuration, or proof of compliance. Contract terms and the intended platform’s current documentation remain necessary.

### T21 — OpenAI prompt caching and usage measurement

- **Title:** *Prompt caching* (OpenAI API)
- **URL:** https://developers.openai.com/api/docs/guides/prompt-caching.md
- **Publication/version:** Living vendor documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/developers_openai_api` consulted first, then direct official documentation fetch.
- **Supported claim:** For the documented Responses API example, ordinary input is calculated as `input_tokens - cached_tokens - cache_write_tokens`. Cached reads and writes are distinct usage categories. The page also describes prefix matching, cache-lifetime settings, routing, monitoring fields, and organisation cache boundaries.
- **Limitations:** Field inclusion rules and support are API/model/settings-specific, not provider-neutral laws. No prices, discounts, cache-hit guarantee, latency guarantee, or identical-output claim is inferred.

### T22 — OpenAI pricing categories and fine-tuning notice

- **Title:** *Pricing* (OpenAI API)
- **URL:** https://developers.openai.com/api/docs/pricing.md
- **Publication/version:** Living vendor documentation; no publication or version date displayed; individual notices carry their own effective dates.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/developers_openai_api` consulted first, then direct official documentation fetch.
- **Supported claim:** The page separates ordinary input, output, cached input, cache writes, built-in tool charges, fine-tuning, service tiers, and cloud-platform billing. It also displayed a notice that new self-serve fine-tuning jobs closed starting 15 December 2026 while existing fine-tuned models remained available until base-model shutdown.
- **Limitations:** No rates are transcribed. The fine-tuning notice is a dated vendor-page observation, not independently verified current availability; intended-model, account, region, and contractual checks remain open.

### T23 — Anthropic prompt caching and usage measurement

- **Title:** *Prompt caching* (Claude Platform Docs)
- **URL:** https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching (canonical page displayed at https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- **Publication/version:** Living vendor documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 resolve/query-docs for Anthropic returned SDK entries rather than official platform documentation; direct official documentation fetch followed.
- **Supported claim:** The documented usage relationship is `total_input_tokens = cache_read_input_tokens + cache_creation_input_tokens + input_tokens`. The page distinguishes cache reads/writes, describes refresh/lifetime behaviour and monitoring fields, and documents cache-representation retention and organisation isolation.
- **Limitations:** These semantics differ from OpenAI’s documented `input_tokens` example and must not be universalised. Support and retention vary by model, API, platform, and arrangement; no prices or savings are inferred.

### T24 — Anthropic pricing and tool-charging categories

- **Title:** *Pricing* (Claude Platform Docs)
- **URL:** https://docs.anthropic.com/en/docs/about-claude/pricing (canonical page displayed at https://platform.claude.com/docs/en/about-claude/pricing)
- **Publication/version:** Living vendor documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 resolve/query-docs for Anthropic returned SDK entries rather than official platform documentation; direct official documentation fetch followed.
- **Supported claim:** The page distinguishes model input/output, cache reads/writes, client-side tool token usage, additional server-side tool usage, long-context rules, and marketplace billing units. This supports itemising tool and platform charges instead of assuming all calls are free or token-only.
- **Limitations:** No prices, discounts, “free” claims, or savings are transcribed. The page itself points to another page for the most current pricing; actual SKU, region, platform, and invoice verification remains required.

### T25 — Google Cloud context-cache semantics

- **Title:** *Context caching overview* (Generative AI on Vertex AI)
- **URL:** https://cloud.google.com/vertex-ai/generative-ai/docs/context-cache/context-cache-overview.md
- **Publication/version:** Living cloud documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/cloud_google_vertex-ai_generative-ai_reference_rest_v1beta1` consulted first, then direct official documentation fetch.
- **Supported claim:** The page distinguishes implicit and explicit caching, reports cached input through `cachedContentTokenCount`, and says explicit caches can incur storage charges while implicit caching has no separate storage charge on that page. It also warns about interactions between explicit/implicit caching and retention controls.
- **Limitations:** Discounts, model-support lists, and numerical limits are not imported or treated as universal. Actual model/region support and data-governance settings were not executed or verified.

### T26 — Google Cloud model and feature charging

- **Title:** *Gemini platform pricing | Google Cloud*
- **URL:** https://docs.cloud.google.com/vertex-ai/generative-ai/pricing (redirected to https://cloud.google.com/model-garden/pricing)
- **Publication/version:** Living cloud pricing page; no publication or version date displayed; multiple promotional and future-effective notices appear.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/cloud_google_vertex-ai_generative-ai_reference_rest_v1beta1` consulted first, then direct official documentation fetch.
- **Supported claim:** Charging can depend on response status, modality, region, cache operation, grounding/tool usage, tuned endpoints, and service tier; the Live API section describes accumulated session-context billing. This reinforces the need for trace- and SKU-specific reconciliation.
- **Limitations:** The page is complex and time-sensitive. No rates, promotional claims, context limits, or future prices are imported; actual SKU and bill verification remains open.

### T27 — SageMaker hosting, training, and customisation charging

- **Title:** *Amazon SageMaker AI pricing* (AWS)
- **URL:** https://aws.amazon.com/sagemaker/ai/pricing/
- **Publication/version:** Living cloud pricing page; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/aws_amazon_sagemaker_dg` consulted first, then direct official pricing-page fetch.
- **Supported claim:** SageMaker examples include instance-time, storage, data-processing, training, real-time/asynchronous/serverless inference, and customisation charges. Some customisation examples use tokens/epochs while others use job time, demonstrating that hosting and fine-tuning economics are not necessarily token-only.
- **Limitations:** Public examples are service-, region-, and configuration-specific and are not a self-hosting total-cost model. No rates are transcribed; storage, egress, operations, security, labour, and utilisation require separate estimation.

### T28 — Observability signals and reliability measures

- **Title:** *Observability primer* (OpenTelemetry)
- **URL:** https://opentelemetry.io/docs/concepts/observability-primer/
- **Publication/version:** Living project documentation; no publication or version date displayed.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/websites/opentelemetry_io` and `/open-telemetry/opentelemetry-specification` consulted first, then direct official documentation fetch.
- **Supported claim:** Traces, metrics, and logs are distinct telemetry signals; spans represent operations and traces connect them across services. The primer defines reliability from user expectations and distinguishes SLIs from SLOs attached to business value.
- **Limitations:** This is conceptual project guidance, not a complete reliability, alerting, redaction, or retention prescription and not evidence for a particular vendor stack.

### T29 — OpenTelemetry trace data model

- **Title:** *Traces Data Model* (OpenTelemetry Specification, `specification/trace/data-model.md`)
- **URL:** https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/trace/data-model.md
- **Publication/version:** `main` branch at access; no fixed release version asserted; the document labels its status **Release Candidate**.
- **Accessed:** 2026-12-27
- **Evidence:** Context7 `/open-telemetry/opentelemetry-specification` consulted first, then direct official source fetch.
- **Supported claim:** Spans carry trace/span identifiers, parent relationships, timestamps, attributes, and status. The model distinguishes context propagation from export, describes incomplete traces and clock skew, and notes that propagation crosses trust boundaries.
- **Limitations:** A moving `main` branch and Release Candidate section are not a pinned current release or proof of implementation support. Traces can be incomplete and timestamps alone do not establish global causality.

### T30 — W3C trace-context status and telemetry privacy

- **Title:** W3C, *Trace Context Level 2*
- **URL:** https://www.w3.org/TR/trace-context-2/
- **Publication/version:** W3C Candidate Recommendation Draft, 28 March 2024.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of standards-body specification.
- **Supported claim:** The draft defines HTTP headers for propagating distributed-trace context. Its privacy section says `traceparent` and `tracestate` must not contain personally identifiable or otherwise sensitive information; security sections discuss information exposure and denial of service.
- **Limitations:** This is a Candidate Recommendation Draft and work in progress, not a W3C Recommendation or proof of current adoption/support. It does not make raw document content safe to log.

### D. Frontier research, recognised standards bodies, and market/context evidence

### T31 — Personalised multimodal models survey

- **Title:** Junda Wu et al., *Personalized Multimodal Large Language Models: A Survey*
- **URL:** https://arxiv.org/abs/2412.02142
- **Publication/version:** arXiv:2412.02142v1, submitted 3 December 2024.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** The survey organises personalised multimodal research by architecture, training method, application, evaluation metrics, and datasets, and identifies open challenges. It supports treating personalisation as a research taxonomy rather than a single technique.
- **Limitations:** A 2024 survey does not prove current model performance, benefit across populations, consent legitimacy, privacy, accessibility, or equity. Its taxonomy is the authors’ framework, not a standard.

### T32 — Streaming LLM taxonomy

- **Title:** Junlong Tong, Zilong Wang, YuJie Ren, Peiran Yin, Hao Wu, Wei Zhang, and Xiaoyu Shen, *From Static Inference to Dynamic Interaction: A Survey of Streaming Large Language Models*
- **URL:** https://arxiv.org/abs/2603.04592; full text: https://arxiv.org/html/2603.04592v3
- **Publication/version:** arXiv:2603.04592v3; submitted 4 March 2026, revised 19 April 2026; abstract page says accepted by ACL 2026 Findings.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract and full-text HTML.
- **Supported claim:** The survey distinguishes output-streaming, sequential-streaming, and concurrent-streaming systems and discusses incremental input, partial visibility, context/KV management, temporal alignment, interaction policy, and latency/performance trade-offs.
- **Limitations:** The taxonomy is the authors’ framework. Streaming input or output does not establish decision-time freshness, correctness, consent, safety, accessibility, or production benefit.

### T33 — Memory mechanisms survey, current version check

- **Title:** Yaxiong Wu, Sheng Liang, Chen Zhang, Yichao Wang, Yongyue Zhang, Huifeng Guo, Ruiming Tang, and Yong Liu, *From Human Memory to AI Memory: A Survey on Memory Mechanisms in the Era of LLMs*
- **URL:** https://arxiv.org/abs/2504.15965
- **Publication/version:** arXiv:2504.15965v2; submitted 22 April 2025, revised 23 April 2025.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of abstract page.
- **Supported claim:** The authors organise memory across object, form, and time dimensions and eight quadrants, supporting distinction among conversation history, external memory, operational state, and parameter adaptation.
- **Limitations:** This is an author taxonomy, not a universal standard or evidence of efficacy, safety, consent, or correctness. The register and Lesson 27 citation were synchronised to v2 after direct abstract-page verification on 2026-12-27.

### T34 — W3C provenance ontology scope and version

- **Title:** W3C, *PROV-O: The PROV Ontology*
- **URL:** https://www.w3.org/TR/prov-o/
- **Publication/version:** W3C Recommendation, 30 April 2013; the page links errata.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of standards-body specification.
- **Supported claim:** PROV-O provides classes, properties, and restrictions for representing and interchanging provenance across systems, including Entity, Activity, Agent, derivation, attribution, association, and time relationships.
- **Limitations:** The specification does not enforce tenant permissions, memory consent, or safe import and does not itself prove current implementation adoption. Errata and application-specific mappings require review.

### T35 — Historical PROV implementation evidence

- **Title:** W3C, *PROV Implementation Report*
- **URL:** https://www.w3.org/TR/2013/NOTE-prov-implementations-20130430/
- **Publication/version:** W3C Working Group Note, 30 April 2013.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of standards-body report.
- **Supported claim:** The report documents self-reported implementations and exchange pairs used for the 2013 exit criteria, including more than 40 reported PROV-O implementations and reported provenance exchange.
- **Limitations:** This is historical, self-reported implementation evidence, not current adoption, market share, or proof that present systems preserve context semantics. Publication as a Working Group Note does not imply W3C Membership endorsement.

### T36 — W3C Verifiable Credentials data model status and scope

- **Title:** W3C, *Verifiable Credentials Data Model v2.0*
- **URL:** https://www.w3.org/TR/vc-data-model-2.0/
- **Publication/version:** W3C Recommendation, 15 May 2025; the page links errata and an implementation report.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of standards-body specification.
- **Supported claim:** Version 2.0 defines an extensible data model for issuer/holder/verifier ecosystems, securing mechanisms, validity/status/schema relationships, and security/privacy considerations. It is a candidate only for the specific credential-provenance layer, not portable context as a whole.
- **Limitations:** Verifiability does not establish claim truth or fitness for purpose. The specification does not guarantee memory-consent, tool-permission, or assembly-semantics portability, universal support, or safety; errata remains relevant.

### T37 — Dated Verifiable Credentials interoperability results

- **Title:** *VC v2.0 Interoperability Report* — *Conformance Testing Results*
- **URL:** https://w3c.github.io/vc-data-model-2.0-test-suite/
- **Publication/version:** Living implementation report; the fetched results state that tests were run on 6 December 2026 at 5:24 am UTC.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of the report and HTML title.
- **Supported claim:** The fetched matrix contains passes, failures, and timeouts across tested implementations, providing dated evidence that implementation behaviour varies and must be tested rather than assumed.
- **Limitations:** No aggregate pass rate or implementation count is inferred from the wide table. This is test-suite evidence, not independent market adoption, production reliability, or universal conformance.

### T38 — Broad enterprise AI adoption, not context-market evidence

- **Title:** Eurostat, *1 in 3 EU businesses used AI in 2026*
- **URL:** https://ec.europa.eu/eurostat/en/web/products-eurostat-news/w/ddn-20261215-2
- **Publication/version:** News article dated 15 December 2026, using the 2026 EU survey on ICT usage and e-commerce in enterprises.
- **Accessed:** 2026-12-27
- **Evidence:** Direct fetch of official statistical-office news article and methodological notes.
- **Supported claim:** The article reports that 32.5% of EU enterprises with 10 or more employees used at least one listed AI technology in 2026 and describes the surveyed technology categories and population. It is evidence only about that broad survey measure.
- **Limitations:** It does not measure RAG, context engineering, customer outcomes, switching costs, margins, or commoditisation and cannot support those course claims. The 2025 comparison includes estimates following NACE Rev. 2.1 implementation. The related Statistics Explained page returned a temporary-unavailability notice, so only the news article and its notes were reviewed. The figure is not imported into lesson content.

---

## Lesson claim mapping and review outcome

### CE-201-09 — Chunking, metadata, and document processing

- **Evidence reviewed:** T01–T03; provenance mapping is further bounded by T34.
- **Supported course wording:** Chunk size and structure must be evaluated against the document, embedding model, query, and task. Structural candidates and parent/child links can preserve context, while source/version/effective-date/permission/provenance fields require explicit mapping and boundary tests.
- **Excluded claims:** No universal token size, overlap, structure method, metadata inheritance correctness, permission inheritance, table-preservation guarantee, or downstream quality improvement is claimed.
- **Disposition:** **CLOSED — bounded topic review.** Replication, exact numerical results, and case-specific document-processing validation remain outside this closure.

### CE-201-10 — Ranking, reranking, and context selection

- **Evidence reviewed:** T04–T06.
- **Supported course wording:** First-stage recall, second-stage ranking/reranking, and final set selection are distinct. Evaluation should include missing-at-recall cases, selected-set coverage/diversity, position slices, permissions, and downstream task utility.
- **Excluded claims:** Reranking cannot recover an unretrieved item; no ranker, top-k, position effect, or set-selection method is universally superior. Authority and freshness rules remain case policy rather than findings of these papers.
- **Disposition:** **CLOSED — bounded topic review.** Current model comparisons and production utility remain implementation-time evaluations.

### CE-201-12 — Tool schemas, outputs, permissions, OWASP, and agent documentation

- **Evidence reviewed:** T07–T12.
- **Supported course wording:** Tool schemas and results are untrusted context and control points. Use strict validation, least functionality/privilege, deterministic mediation, user-context authorisation, human approval for consequential actions, timeouts, budgets, and audit logs. Check protocol version and capabilities explicitly.
- **Excluded claims:** A successful call or valid schema does not prove truth, freshness, authorisation, or safety. OWASP guidance is not certification; MCP is not claimed as a recognised standard or universally supported.
- **Disposition:** **CLOSED — bounded topic review.** Adaptive security testing and actual implementation support remain open implementation work.

### CE-301-13 — Context assembly pipelines and orchestration

- **Evidence reviewed:** T13–T14, with tool controls bounded by T09–T12.
- **Supported course wording:** Orchestration research covers planning, intermediate state, execution feedback, tool chaining, safety, cost, and evaluation. Stage order, fallback, ownership, and completeness checks must be traced for each request and failure.
- **Excluded claims:** No evidence reviewed proves that more agents improve outcomes, that a linear pipeline is always safest, or that a survey taxonomy is proven production practice.
- **Disposition:** **CLOSED — bounded topic review.** Case-specific reliability and security validation remains required.

### CE-301-15 — Long context, fine-tuning, retention, and current documentation

- **Evidence reviewed:** T15–T22.
- **Supported course wording:** Long context, retrieval, and parameter adaptation are different mechanisms and require common-scenario evaluation. Fine-tuning does not itself supply dynamic authorised context. Vendor pages show that context accounting and retention vary by model, endpoint, feature, platform, and arrangement.
- **Precise blockers:** Fresh long-context benchmark replication is still needed. A dated human reviewer must also verify the intended provider/model/endpoint context and output limits, current fine-tuning availability, training/data-use terms, retention/ZDR eligibility, cache and application-state behaviour, third-party subprocessors, and contractual terms. Public living pages are not account verification.
- **Disposition:** **OPEN — current documentation/retention gate.** No numerical context limit, current fine-tuning availability, or retention claim is admitted.

### CE-301-16 — Provider-neutral billing, charging, context limits, cache, and measurement

- **Evidence reviewed:** T18–T26.
- **Supported course wording:** Preserve raw provider usage fields and reconcile them using the intended API’s documented semantics. OpenAI’s documented example subtracts cached reads and writes from `input_tokens`; Anthropic instead sums three input fields; Google reports a cached-content count and distinguishes explicit storage charging. These differences prohibit a universal cache formula. Cached content can still occupy the context window.
- **Precise blockers:** Verify intended-provider input/output/cache-read/cache-write inclusion, tool and built-in-service charges, context/output limits, failed-request charging, regional/tier/committed-use adjustments, and actual usage exports/invoices. Do not infer one provider’s fields or charging rules from another’s.
- **Disposition:** **OPEN — charging/measurement gate.** Illustrative arithmetic remains valid only with explicit trace assumptions; no current vendor price or universal charging semantics is admitted.

### CE-301-18 — Security, privacy, and applicable obligations

- **Evidence reviewed:** T07–T12 provide technical security guidance only; existing F4 NIST material remains a governance starting point.
- **Precise blockers:** Qualified legal, regulatory, privacy, security, and sector-safety reviewers must identify the obligations applicable to the actual deployment, data, people, jurisdiction, and contracts.
- **Disposition:** **OPEN — qualified obligations review remains human-open.** No qualified human review or compliance determination is claimed.

### CE-401-19 — Observability, tracing, and reliability

- **Evidence reviewed:** T28–T30.
- **Supported course wording:** Correlate spans across assembly/model/tool/human-outcome stages; define user-centred SLIs and business-linked SLOs; handle incomplete traces and clock skew; keep sensitive content out of trace-context fields and minimise raw content in logs.
- **Excluded claims:** Logs alone are not observability, more telemetry is not always better, a trace is not necessarily complete, and no current OpenTelemetry release, semantic-convention support, or vendor stack is asserted. Redaction/retention rules remain case-specific controls.
- **Disposition:** **CLOSED — bounded topic review.** Production instrumentation, alert validation, and privacy review remain implementation work.

### CE-401-20 — Unit economics, charging, caching, routing, hosting, and fine-tuning

- **Evidence reviewed:** T16 and T21–T27.
- **Supported course wording:** Include model, cache, tool, hosting, storage, review, rework, oversight, failure, and verified-outcome denominators in the economic model. Public docs show that hosting/customisation may be metered by instance time, storage, data processing, tokens/epochs, or job time, so optimisation requires provider-specific rate and quality evidence.
- **Precise blockers:** Obtain intended SKUs/rates and actual invoices; estimate region, committed discounts, storage/egress, utilisation, operations/security/labour; independently evaluate routing quality/privacy and cache correctness/tenant scope; verify current fine-tuning availability, data terms, and total training/inference cost.
- **Disposition:** **OPEN — financial/technical gate.** Course arithmetic remains illustrative; no current price, routing winner, hosting TCO, or fine-tuning availability claim is admitted.

### CE-401-24 — Market positioning, customers, standards, and optional Wardley reference

- **Evidence reviewed:** T34–T38 provide bounded standards and broad-adoption evidence only.
- **Supported course wording:** Product value and infrastructure evolution must be assessed separately with alternatives, customer outcomes, switching costs, margins, regulation, trust, and falsification triggers. Eurostat’s broad AI-use statistic is not evidence of context-engineering adoption or commoditisation.
- **Precise blockers:** Supply dated, independent, case-relevant customer/market evidence for every non-fictional assertion, or retain explicit fictional-assumption labels. Review an authoritative original Wardley source before using the optional reference; do not infer universal stages or inevitable commoditisation from a map.
- **Disposition:** **OPEN — market/customer gate.** No current market position, market share, customer adoption, or commoditisation forecast is admitted.

### CE-PHD-27 — Multimodal, real-time, memory, and personalised context

- **Evidence reviewed:** T31–T33, with adversarial multimodal context bounded by T08.
- **Supported course wording:** Distinguish output, sequential-input, and concurrent streaming; evaluate partial visibility, timestamp skew, missing modalities, memory lifecycle, and personalisation slices. Streaming and personalisation taxonomies do not establish decision-time validity or legitimate benefit.
- **Excluded claims:** Real-time does not mean current or correct; more modalities/signals/personalisation do not automatically improve outcomes or legitimacy. Consent withdrawal, accessibility, equity, privacy, and subgroup outcomes require case-specific evidence.
- **Disposition:** **CLOSED — bounded topic review.** No cross-model or cross-population generalisation is made. Existing v1 memory citations still require owner synchronisation with the reviewed v2 source.

### CE-PHD-28 — Interoperability, recognised standards-body status/scope/adoption/version

- **Evidence reviewed:** T34–T37; MCP versioning T12 is supplementary project documentation, not counted as recognised standards-body evidence.
- **Supported course wording:** PROV-O addresses provenance representation/interchange; VC 2.0 addresses a specific verifiable-credential ecosystem. W3C status and version are recorded exactly. Historical PROV reports and the December 2026 VC test matrix demonstrate implementation evidence and variation, not universal adoption. Round-trip tests must verify semantics and receiving-system enforcement.
- **Excluded claims:** No current-version claim beyond the fetched documents, no universal support/adoption, no inference that a common format preserves permissions/memory consent/assembly semantics, and no ISO claim from an inaccessible page.
- **Disposition:** **CLOSED — bounded topic review.** Current partner support and case-specific adoption remain unverified and must be tested.

---

## Search leads, failed fetches, and rejected evidence

These items are **not** admitted as support for course claims.

| Item | Evidence type and exact identification | Reason not admitted |
|---|---|---|
| ISO/IEC 42001:2023 — *Information technology — Artificial intelligence — Management system*, https://www.iso.org/standard/42001 and https://www.iso.org/obp/ui/#iso:std:iso-iec:42001:ed-1:v1:en | Search lead followed by direct-fetch attempts on 2026-12-27; both returned HTTP 403. | No direct official text was reviewed. No status, scope, edition, adoption, or certification claim is made. |
| *The Four Stages of Evolution*, https://wardleymaps.com/book-passages/wardley-on-evolution, and *Evolution stages: genesis, custom, product, commodity*, https://wardleymaps.com/glossary/evolution-stages; both marked updated 2026-11-12 | Direct fetch on 2026-12-27, rejected after provenance review. | The fetched site displayed a domain-for-sale notice and an AI-generated-content footer. Its universal/inevitable evolution wording is not independent causal or customer evidence and conflicts with the course’s hypothesis boundary. An authoritative original Wardley review remains open. |
| OpenAI fine-tuning guide, https://developers.openai.com/api/docs/guides/fine-tuning.md | Direct-fetch attempt on 2026-12-27 returned HTTP 404. | No guide content is claimed. Only the separately fetched pricing page T22 is recorded. |
| Commercial RAG/context-market forecasts and vendor “market leader” pages returned by web search | Search leads only; no methodology or underlying dataset reviewed. | Search snippets and promotional forecasts are not primary evidence for market size, adoption, position, or commoditisation. |
| Eurostat *Use of artificial intelligence in enterprises*, https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Use_of_artificial_intelligence_in_enterprises | Direct-fetch attempt on 2026-12-27 returned a temporary-unavailability notice. | Not treated as reviewed full methodology. T38 relies only on the directly fetched news article and its embedded methodological notes. |

## Suggested focused validation (not added under the file restriction)

No script or test file was created because this task permits edits only to this review and `lesson-currency-matrix.md`. A future `tests/source-currency.test.mjs` should:

1. Parse every matrix row and require every non-OPEN row to link to this artifact and cite at least one `Txx` source ID.
2. Require the artifact to declare the exact reviewer string globally for every entry, and require every catalog entry to contain exact title, URL, publication/version date or an explicit “not displayed” statement, access date `2026-12-27`, evidence type, supported claim, and limitations.
3. Require every OPEN mandatory row to contain a precise blocker and specifically require CE-301-18 to remain human-open.
4. Reject current prices, discount figures, context-window numbers, universal adoption/support language, and market-position claims in the matrix unless separately approved by a human reviewer.
5. Check that all `Txx` references resolve uniquely and that no lesson JSON, code, test, package, or generated file changed outside the authorised owners’ work.

