# Context Engineering Curriculum Blueprint

**Status:** Approved-outline curriculum blueprint; implementation and source verification remain gated  
**Audience:** Mixed business and technical learners  
**Depth:** 101 to PhD — exactly 30 lessons in five levels of six  
**Estimated total:** Approximately 25 hours, including exercises, level nano-projects, and the independent capstone; actual time varies with prior experience and case complexity.

## Orientation and working definition

**Context engineering** is used here as an emerging, carefully bounded term for **designing the system that supplies the right information, instructions, memory, tools, state, and constraints at the right time**. It includes the organisational ownership, permissions, provenance, evaluation, and human accountability around that supply system. It is not a settled universal doctrine, a synonym for a larger prompt, or a claim that one architecture is always best.

The course is recommended **after Systems Thinking & Design**, but is standalone: no systems-course artifact is a technical prerequisite. Learners select **Northstar Logistics**, **Aster Health**, **Meridian Financial**, or an authorised, sanitised organisational case. The same pack may be reused across the two courses, but the Context Engineering capstone must contain new context-system design and evaluation work and is assessed independently.

All examples use fictional or sanitised facts. Business and technical learners meet the same outcomes and pass standard, but may submit different evidence: business artifacts emphasise service, stakeholder, investment, risk, and operating decisions; technical artifacts emphasise data contracts, traces, architectures, tests, and evaluation results. Both must explain the problem, alternatives, evidence, possible harm, detection, and evolution.

### Assessment conventions

- Every lesson has an **8–10-item assessment-bank specification** below. Items are described, not written as full quiz questions. Five items are sampled per attempt, with shuffled order where appropriate; only a passing attempt completes the lesson.
- Bank tags are **R** = recall/comprehension, **A** = scenario/application, **T** = analysis/trade-off, **F** = misconception/failure mode, and **X** = artifact, numeric, or constructed-response item. Unless stated otherwise, each bank has R1, R2, A1–A3, T1, F1, and X1. Every bank therefore includes at least two recall items, three applications, one trade-off, and one failure/misconception item.
- Passing scores are **60% (101), 70% (201), 75% (301), 80% (401), and 80% (PhD)**. Labs are assessed through observable artifacts, not clicks.
- Level nano-projects are small integrative artifacts, not additional lessons; their time is included in the level estimates. Each specifies business and technical evidence options.
- Source codes **F1–F6** refer to the foundational source list near the end. Fast-moving claims—especially prices, context limits, caching, tool billing, APIs, standards status, and market position—require documented implementation-time review. No current vendor prices are stated in this blueprint.

---

## Level 101 — Foundations

### CE-101-01 — 1. From Prompt Engineering to Context Engineering
**Prerequisites:** None; complete the ungraded diagnostic. **Estimated:** 30 minutes.

**Outcomes:** (1) Distinguish prompt wording from the wider context-supply system. (2) Map at least four kinds of context affecting one decision. (3) Explain why a better prompt cannot compensate for missing, stale, or unauthorised context.

**Opening example:** Northstar’s operations copilot is given the prompt “be a helpful logistics expert,” but receives no current shipment promise, carrier contract, or safety constraint. It produces a fluent recommendation that operations staff cannot safely use.

**Business lens:** The service problem is not merely wording; controllers need a trustworthy exception recommendation, clear accountability, and a usable escalation path. **Technical lens:** The model input lacks relevant records and constraints, while the system has no explicit source or permission contract.

**Minimal worked example (why):** Add the current promise, authorised contract clause, and safety rule to the same prompt. The recommendation changes because the decision evidence changed, not because the model became more intelligent; this shows why context design precedes prompt optimisation.

**Progressive exercise:** **Guided:** label prompt, information, memory, tool, state, and constraint cards for the Northstar example. **Variation:** remove the safety rule and predict the failure. **Transfer:** create a one-page context map for the selected case, marking the accountable human decision.

**Misconception + self-check:** “Context engineering is advanced prompt writing.” Self-check: hold the prompt constant and change only source freshness or permissions; if the outcome changes, the wider system matters.

**Failure/negative modes:** Prompt-only fixes conceal missing evidence; overstuffing hides constraints; automation can shift responsibility to an unprepared reviewer.

**Assessment bank (8):** R1 identify the working definition; R2 distinguish prompt from context; A1 classify Northstar inputs; A2 diagnose a fluent but unsafe answer; A3 select a context addition for Aster; T1 explain why prompt optimisation has limits; F1 recognise the “larger prompt” misconception; X1 critique a small context map.

**Sources/currency:** F1 and F5 for retrieval/evaluation framing; review emerging terminology and avoid presenting any vendor’s definition as universal.

### CE-101-02 — 2. What Counts as Context?
**Prerequisites:** CE-101-01. **Estimated:** 30 minutes.

**Outcomes:** (1) Classify instructions, request, retrieved information, history, memory, tool schemas/results, state, and constraints. (2) Distinguish context from model weights and the tool implementation itself. (3) Identify context that is absent but necessary for a task.

**Opening example:** Aster’s assistant receives a patient message, but the decision also depends on the latest approved care plan, appointment capacity, organisational policy, prior conversation, and the coordinator’s permission to act.

**Business lens:** Staff need to know which information may influence a recommendation and who is responsible for it. **Technical lens:** Each item can enter the model input, alter retrieved state, or expose a tool capability; training weights are a separate mechanism.

**Minimal worked example (why):** A tool’s schema describes an available action and its result reports what happened; both can shape the next answer. Treating only documents as context would omit constraints and action evidence that change behaviour.

**Progressive exercise:** **Guided:** sort twelve Aster cards into context categories and non-context items. **Variation:** classify an ambiguous tool result and a remembered preference. **Transfer:** produce a context inventory with source, owner, format, and decision-time role for the selected case.

**Misconception + self-check:** “Context is only text in the prompt.” Self-check: ask whether an item can change the model input, available action, or stored state at decision time; also check whether it is instead a model weight or external system.

**Failure/negative modes:** Omitted constraints cause unsafe actions; untrusted tool output is treated as instruction; hidden memory or state makes behaviour difficult to explain.

**Assessment bank (8):** R1 name context categories; R2 distinguish context from weights/tools; A1 classify Aster artifacts; A2 identify missing context in a request; A3 classify a tool schema/result pair; T1 justify including state but excluding a training record; F1 test the text-only misconception; X1 review an incomplete inventory.

**Sources/currency:** F1 and F6; review current memory/agent surveys and distinguish established concepts from proposed architectures.

### CE-101-03 — 3. Context as a Socio-Technical System
**Prerequisites:** CE-101-02. **Estimated:** 35 minutes.

**Outcomes:** (1) Map people, incentives, workflows, artifacts, and technical components around a context decision. (2) Identify a named human accountability point. (3) Explain how an organisational incentive can defeat a technically sound pipeline.

**Opening example:** Meridian’s retrieval system finds the correct policy, but agents are rewarded only for resolution speed and routinely accept plausible drafts without checking evidence.

**Business lens:** Incentives, workload, trust, and escalation determine whether context is used well. **Technical lens:** Retrieval and generation are components in a larger feedback system, not an isolated accuracy problem.

**Minimal worked example (why):** Improving rank quality does not help if review time is unavailable; changing the review workflow and incentive can reduce unsafe acceptance. The same technical output has different system outcomes under different organisational conditions.

**Progressive exercise:** **Guided:** draw a stakeholder–context–action map for Meridian. **Variation:** introduce a speed incentive and predict behaviour. **Transfer:** add affected parties, power differences, feedback loops, and an accountable owner to the selected-case map.

**Misconception + self-check:** “A better pipeline solves an organisational problem.” Self-check: name the person who can stop the process, the incentive acting on them, and the evidence they actually see.

**Failure/negative modes:** Shadow processes, automation overtrust, responsibility gaps, unequal burdens, and metrics that reward speed while externalising risk.

**Assessment bank (8):** R1 define socio-technical system; R2 identify human accountability; A1 map Meridian actors; A2 predict incentive-driven behaviour; A3 choose an escalation design for Northstar; T1 compare technical and organisational fixes; F1 diagnose a responsibility gap; X1 critique a stakeholder map.

**Sources/currency:** F4 for human oversight and governance framing; F5 for evaluation beyond model-only metrics; review organisational guidance at implementation.

### CE-101-04 — 4. Task and Context Contracts
**Prerequisites:** CE-101-03. **Estimated:** 35 minutes.

**Outcomes:** (1) Write a task contract covering user, decision, permitted action, success, and human approval. (2) Write a context contract covering required sources, quality, permissions, provenance, and absence behaviour. (3) Test a contract against missing or unauthorised input.

**Opening example:** Northstar wants “delivery recommendations,” but a safe task contract must say whether the copilot recommends, merely drafts, or executes—and which safety-sensitive decisions remain with a controller.

**Business lens:** A contract aligns service purpose, authority, and acceptance criteria. **Technical lens:** It becomes an implementable specification for source selection, validation, fallback, and logging.

**Minimal worked example (why):** If current safety constraints are unavailable, the contract requires abstention and escalation rather than a best guess. This prevents a fluent answer from silently crossing the task boundary.

**Progressive exercise:** **Guided:** complete a two-part contract for a Northstar exception recommendation. **Variation:** make a required source unavailable and specify the fallback. **Transfer:** write and review a task/context contract for the selected case with a business or technical partner.

**Misconception + self-check:** “A contract is just a data schema.” Self-check: can a reviewer determine what happens when evidence is missing, conflicting, stale, or unauthorised?

**Failure/negative modes:** Scope creep, silent fallback, unowned contract fields, ambiguous approval, and a technically valid response to the wrong task.

**Assessment bank (8):** R1 list task-contract elements; R2 list context-contract elements; A1 complete a Northstar contract; A2 choose an absence behaviour; A3 identify an approval boundary in Aster; T1 compare abstention with best-effort answering; F1 find a silent-fallback defect; X1 assess a contract artifact.

**Sources/currency:** F4 and F5; use current organisational guidance for approval and audit practices without treating a template as a legal determination.

### CE-101-05 — 5. Context Quality: Relevance, Authority, Freshness, and Provenance
**Prerequisites:** CE-101-04. **Estimated:** 35 minutes.

**Outcomes:** (1) Assess relevance, authority, freshness, and provenance independently. (2) Resolve a sourced conflict using task rules rather than recency alone. (3) Record provenance and uncertainty in a context-quality register.

**Opening example:** Aster has an older approved care plan and a newer unsigned patient message. The newer message is relevant, but it does not automatically have the authority to replace the plan.

**Business lens:** Staff need to know which source governs, what is merely informative, and when to escalate a conflict. **Technical lens:** Metadata and selection rules must preserve those distinctions through retrieval and assembly.

**Minimal worked example (why):** Use the approved plan as the governing source and the message as a signal requiring review. Choosing solely by timestamp would confuse freshness with authority and could change care coordination incorrectly.

**Progressive exercise:** **Guided:** score four source cards on the four quality dimensions. **Variation:** create a freshness–authority conflict and a provenance gap. **Transfer:** build a quality register for five selected-case sources, including conflict and escalation rules.

**Misconception + self-check:** “Newest and most plausible means best.” Self-check: state the source’s authority, effective time, relevance to this task, and chain of custody before selecting it.

**Failure/negative modes:** Stale operational data, authoritative-looking untrusted content, lost provenance, silent source conflicts, and false precision.

**Assessment bank (8):** R1 define the four dimensions; R2 distinguish authority from freshness; A1 assess Aster sources; A2 resolve a conflict; A3 select provenance metadata for Meridian; T1 justify a source choice; F1 diagnose recency bias; X1 review a quality register.

**Sources/currency:** F1 for grounding and F4 for trustworthy governance; review current provenance and records-management guidance relevant to the case.

### CE-101-06 — 6. Anatomy of Context Failures
**Prerequisites:** CE-101-05. **Estimated:** 35 minutes.

**Outcomes:** (1) Classify omission, irrelevance, staleness, conflict, unauthorised access, injection, and excess context. (2) Trace a failure from source through assembly to human action. (3) Propose a control at the failure point rather than blaming the model alone.

**Opening example:** Meridian’s copilot drafts that approval is complete because retrieval missed the approval matrix; the reviewer, seeing a confident answer, signs off without checking.

**Business lens:** The incident includes a service control failure and reviewer workload, not just an incorrect generation. **Technical lens:** A retrieval omission propagates through assembly and becomes an unsupported claim.

**Minimal worked example (why):** Request → incomplete retrieval → missing approval evidence → confident draft → human acceptance. Adding a required-evidence check before drafting interrupts the chain; retraining alone would not guarantee that interruption.

**Progressive exercise:** **Guided:** annotate the Meridian failure chain. **Variation:** introduce a conflicting document and identify where conflict handling fails. **Transfer:** create a failure register with stage, affected party, observable signal, control, and owner for the selected case.

**Misconception + self-check:** “Context failures are random hallucinations.” Self-check: reproduce the failure with a context trace and identify a deterministic missing or incorrect input.

**Failure/negative modes:** Cascading errors, silent degradation, blame shifting, unsafe automation, and harms that aggregate across groups or tenants.

**Assessment bank (8):** R1 name failure categories; R2 order a failure chain; A1 diagnose Meridian; A2 locate a control point; A3 classify an Aster omission; T1 compare model and context interventions; F1 reject the random-hallucination explanation; X1 critique a failure register.

**Sources/currency:** F3 for adversarial/context risks and F5 for failure evaluation; review current incident and evaluation guidance.

**Level 101 nano-project — Context contract and failure map.** **Input:** selected pack and one decision. **Artifact:** one task/context contract plus a five-row failure map. **Checklist:** beneficiary, permitted action, human owner, required sources, quality/permission rules, absence behaviour, failure signal, and control. **Failure signatures:** vague “AI will be careful,” no owner, or no missing-source behaviour. **Extension:** run one conflict scenario. **Business evidence:** service canvas, stakeholder/accountability note, and risk register. **Technical evidence:** context inventory/data contract and a traced failure test.

---

## Level 201 — Intermediate Practice

### CE-201-07 — 7. Context Budgets: Tokens, Latency, Cost, and Attention
**Prerequisites:** CE-101-06. **Estimated:** 35 minutes.

**Outcomes:** (1) Estimate input/output and major context-token categories for a simple attempt. (2) Distinguish context-window capacity from usable relevant context. (3) Explain latency, cost, and attention trade-offs using a trace.

**Opening example:** Northstar’s copilot receives eighty shipment documents. It becomes slower and more expensive, while the current safety constraint is buried among duplicates.

**Business lens:** A larger context can worsen service responsiveness and cost without improving decisions. **Technical lens:** Token consumption, retrieval/tool time, generation time, and the model’s use of available information are related but distinct.

**Minimal worked example (why):** A hypothetical attempt uses 4,000 instruction tokens + 6,000 retrieval tokens + 2,000 history tokens + 1,000 tool-schema/result tokens = 13,000 input tokens before output. Adding 3,000 duplicate tokens increases input and may dilute relevance; a large window does not prove the added tokens are used well.

**Progressive exercise:** **Guided:** calculate the example budget and mark each category. **Variation:** add a retry and duplicate retrieval, then recompute input and expected latency components. **Transfer:** create a budget dashboard specification for the selected case with relevance and outcome measures alongside tokens.

**Misconception + self-check:** “Fitting in the window means the context is usable.” Self-check: measure relevant-token proportion, source presence, task outcome, latency, and cost on the same trace.

**Failure/negative modes:** Truncating critical constraints, attention/position effects, cost amplification, slow responses, and false confidence from excess material.

**Assessment bank (8):** R1 name budget categories; R2 distinguish window from relevance; A1 calculate the worked budget; A2 diagnose an overstuffed trace; A3 choose a latency reduction that preserves constraints; T1 trade context size against outcome quality; F1 identify the window-equals-quality misconception; X1 numeric/artifact critique of a budget.

**Sources/currency:** F2 and F5; at implementation review current model/context-limit documentation, empirical attention research, and pricing rather than embedding fast-moving numbers.

### CE-201-08 — 8. Retrieval Foundations
**Prerequisites:** CE-201-07. **Estimated:** 40 minutes.

**Outcomes:** (1) Describe indexing, query formulation, retrieval, and grounding as separate stages. (2) Compare lexical, vector, and hybrid retrieval conceptually. (3) Build a small recall test with relevant and non-relevant queries.

**Opening example:** Aster staff search for “missed follow-up,” while a referral letter says “appointment not attended”; a purely lexical system misses the relevant record.

**Business lens:** Retrieval determines whether staff can find evidence needed for continuity and timely action. **Technical lens:** Query representation and indexing affect recall before the model generates anything.

**Minimal worked example (why):** A semantic or hybrid representation may connect the paraphrase, but it can also retrieve merely similar irrelevant records. Grounding therefore requires checking both whether evidence was retrieved and whether the answer actually uses it.

**Progressive exercise:** **Guided:** run three supplied queries against a tiny fictional index and label hits/misses. **Variation:** add a paraphrase and a query with no valid answer. **Transfer:** define a baseline retrieval set and recall-oriented test for the selected case.

**Misconception + self-check:** “Retrieval guarantees a grounded answer.” Self-check: inspect top-k evidence, claim-level support, and an abstention case separately.

**Failure/negative modes:** Index drift, poor queries, permission filtering too late, no-relevant-document queries, and fluent answers without evidence.

**Assessment bank (8):** R1 order retrieval stages; R2 compare lexical/vector/hybrid concepts; A1 diagnose the Aster miss; A2 select a query variation; A3 design a no-answer test; T1 explain recall versus grounding; F1 reject the retrieval-guarantee claim; X1 critique a small retrieval result table.

**Sources/currency:** F1 and F5; review current retrieval research and implementation documentation without assuming a particular algorithm or vendor feature.

### CE-201-09 — 9. Chunking, Metadata, and Document Structure
**Prerequisites:** CE-201-08. **Estimated:** 40 minutes.

**Outcomes:** (1) Choose a chunking approach from task and document structure. (2) Attach source, version, effective-date, permission, and provenance metadata. (3) Evaluate information lost at chunk boundaries.

**Opening example:** Meridian’s policy chunk contains the general rule but separates the exception in the next chunk, causing an incorrect resolution draft.

**Business lens:** Policy meaning and accountability can be destroyed by an apparently convenient technical split. **Technical lens:** Chunk boundaries, parent/child structure, and metadata determine what retrieval can return and what filters can enforce.

**Minimal worked example (why):** Keeping the rule with its exception—or linking child chunks to a structural parent—preserves the condition needed for the answer. A fixed token count alone optimises storage convenience, not decision integrity.

**Progressive exercise:** **Guided:** chunk a short supplied policy and annotate metadata. **Variation:** test a table, list, and two effective versions. **Transfer:** write a chunking/metadata specification and boundary test for the selected case.

**Misconception + self-check:** “One fixed chunk size works for every document.” Self-check: compare answers from chunks with the whole source and inspect whether conditions, authorship, and permissions survive.

**Failure/negative modes:** Lost exceptions, duplicate chunks, stale versions, metadata leakage, broken tables, and incorrect permission inheritance.

**Assessment bank (8):** R1 identify structural chunking options; R2 name essential metadata; A1 diagnose Meridian’s split; A2 repair a boundary; A3 select metadata for Aster; T1 compare fixed and structural chunking; F1 recognise the universal-size misconception; X1 critique a chunk/metadata sample.

**Sources/currency:** F1 and F5; review current document-processing and retrieval evaluation sources at implementation.

### CE-201-10 — 10. Ranking, Reranking, and Context Selection
**Prerequisites:** CE-201-09. **Estimated:** 40 minutes.

**Outcomes:** (1) Define ranking, reranking, and final context selection. (2) Apply task relevance, authority, freshness, diversity, and permission criteria. (3) Evaluate both retrieval recall and the utility of the selected set.

**Opening example:** Northstar retrieves twenty shipment notes, but a popular older note outranks the current carrier contract because similarity is the only ranking signal.

**Business lens:** Selection determines which evidence a reviewer sees and which conflicts are hidden. **Technical lens:** Ranking is not only similarity; policy constraints and final selection shape the assembled context.

**Minimal worked example (why):** Reranking with effective date, source authority, and task relevance can promote the contract while removing duplicates. This improves the selected set only if the original retrieval recalled it; reranking cannot recover a document never retrieved.

**Progressive exercise:** **Guided:** rank eight supplied items using stated criteria. **Variation:** add duplicates, a conflict, and a permission restriction. **Transfer:** write a selection policy and an evaluation comparing recall@k with selected-set task utility.

**Misconception + self-check:** “Reranking fixes bad retrieval, and more top-k is always better.” Self-check: test a missing-at-recall case and measure whether added items improve or degrade task outcomes.

**Failure/negative modes:** Authority-blind ranking, duplicate crowding, permission leakage, position bias, and over-selection that hides the decisive evidence.

**Assessment bank (8):** R1 distinguish ranking/reranking/selection; R2 identify selection criteria; A1 rerank Northstar items; A2 handle a duplicate/conflict; A3 design a permission-aware selection; T1 compare recall@k and utility; F1 diagnose the reranking misconception; X1 critique a ranked list.

**Sources/currency:** F1 and F5; review current ranking/reranking evaluation research and avoid universal claims about position or model behaviour.

### CE-201-11 — 11. Memory, History, and State Management
**Prerequisites:** CE-201-10. **Estimated:** 40 minutes.

**Outcomes:** (1) Distinguish conversation history, persistent memory, and external operational state. (2) Specify read/write, provenance, expiry, correction, and permission rules. (3) Test how state changes affect later decisions.

**Opening example:** Aster’s assistant remembers a patient preference from an earlier chat, but the statement was unverified and the current care plan has since changed.

**Business lens:** Personalisation can help continuity or create privacy, consent, and trust problems. **Technical lens:** History is a sequence of messages; memory is selected persisted information; operational state may live in an external system with its own authoritative lifecycle.

**Minimal worked example (why):** Writing the unverified statement directly as a durable fact contaminates future contexts. Storing it as an attributed, time-limited observation requiring confirmation preserves uncertainty and allows correction.

**Progressive exercise:** **Guided:** complete a state table for history, memory, and external state. **Variation:** process a correction, withdrawal, and expiry request. **Transfer:** write a memory/state policy and two state-transition tests for the selected case.

**Misconception + self-check:** “Memory is just chat history, and persistent memory always improves service.” Self-check: delete or correct one item and verify that later outputs, permissions, and audit records change appropriately.

**Failure/negative modes:** Stale memory, cross-user leakage, unbounded history, irreversible writes, hidden state, and inappropriate personalisation.

**Assessment bank (8):** R1 distinguish the three state forms; R2 name memory lifecycle controls; A1 classify Aster artifacts; A2 handle a correction; A3 choose an expiry/permission rule; T1 compare personalisation value and risk; F1 test the memory-equals-history misconception; X1 review a state-transition table.

**Sources/currency:** F6 and F4; review current memory/agent surveys and platform-specific behaviour only at implementation time.

### CE-201-12 — 12. Tool Context: Schemas, Outputs, and Permissions
**Prerequisites:** CE-201-11. **Estimated:** 40 minutes.

**Outcomes:** (1) Describe tool schemas and outputs as context with trust and freshness properties. (2) Specify least-privilege permissions, validation, and human approval. (3) Handle malformed, denied, stale, or adversarial tool results.

**Opening example:** Northstar’s route tool returns “available,” but its schema omits the observation time and the copilot treats the result as proof that a route is safe.

**Business lens:** A tool can extend service capability while creating new operational and safety dependencies. **Technical lens:** Schema, result, authorisation, and execution are separate contexts and control points.

**Minimal worked example (why):** Validate timestamp, scope, and result status before using “available”; require approval for the consequential action. A successful tool call establishes that a call returned, not that its content is true or authorised for this decision.

**Progressive exercise:** **Guided:** annotate a supplied tool contract with schema, result, permission, and approval fields. **Variation:** inject malformed, denied, and malicious outputs. **Transfer:** create a tool-context register and failure tests for the selected case.

**Misconception + self-check:** “Tool output is automatically fact, and schemas are only a developer concern.” Self-check: revoke permission and alter the output; verify that the system cannot act or present the result as trusted.

**Failure/negative modes:** Prompt injection through results, excessive scopes, silent errors, unsafe actions, data exfiltration, and stale operational state.

**Assessment bank (8):** R1 identify tool-context components; R2 distinguish call success from truth; A1 diagnose Northstar; A2 respond to denied permission; A3 design an approval control; T1 compare capability value and tool risk; F1 recognise the trusted-output misconception; X1 critique a tool contract/test.

**Sources/currency:** F3 and F6; mandatorily review current OWASP GenAI guidance and tool/agent documentation during implementation.

**Level 201 nano-project — Retrieval, memory, and tool context prototype.** **Input:** a small fictional document set, three queries, one memory event, and one tool result. **Artifact:** chunk/metadata specification, ranked selection, memory rule, tool contract, and short evaluation table. **Checklist:** recall and no-answer cases, provenance/permissions, correction/expiry, stale/malicious tool handling, and human approval. **Failure signatures:** fixed chunks without boundary tests, no abstention case, or unrestricted tool scope. **Extension:** add a duplicate and a retry. **Business evidence:** service blueprint, acceptance criteria, and risk/cost summary. **Technical evidence:** index/selection specification, evaluation results, state tests, and tool-permission trace.

---

## Level 301 — Advanced Decisions

### CE-301-13 — 13. Context Assembly Pipelines and Orchestration
**Prerequisites:** CE-201-12. **Estimated:** 40 minutes.

**Outcomes:** (1) Design assembly stages and dependencies for a context request. (2) Specify conditional branches, fallbacks, and orchestration limits. (3) Trace a partial failure through the pipeline.

**Opening example:** Meridian needs identity verification, permission filtering, policy retrieval, evidence assembly, and drafting; performing retrieval before authorisation can expose the wrong customer’s material.

**Business lens:** Orchestration determines service handoffs, review points, and responsibility during exceptions. **Technical lens:** Stage order controls data flow, cost, failure propagation, and whether a partial result is misrepresented as complete.

**Minimal worked example (why):** Authorise and filter before retrieving sensitive evidence, then assemble and validate before drafting. Reordering stages changes both risk and cost; adding more agents does not automatically improve either.

**Progressive exercise:** **Guided:** sequence a supplied Meridian pipeline and label dependencies. **Variation:** make a source time out and specify a safe branch. **Transfer:** draw an assembly/orchestration diagram with owners, fallback, and trace points for the selected case.

**Misconception + self-check:** “Orchestration means more agents, and a linear pipeline is always safest.” Self-check: follow one request and one failure through every branch and identify where completeness is checked.

**Failure/negative modes:** Loops, duplicate retrieval, partial assembly presented as complete, unhandled timeouts, and unclear ownership across handoffs.

**Assessment bank (8):** R1 name assembly stages; R2 identify dependency/fallback concepts; A1 sequence Meridian; A2 design a timeout branch; A3 locate a trace point; T1 compare linear and conditional orchestration; F1 reject the more-agents assumption; X1 critique a pipeline diagram.

**Sources/currency:** F5 and F6; review current agent/orchestration surveys and implementation documentation, separating patterns from proven practice.

### CE-301-14 — 14. Advanced Retrieval and Grounded Generation
**Prerequisites:** CE-301-13. **Estimated:** 45 minutes.

**Outcomes:** (1) Compare multi-query, multi-hop, structured, and hybrid retrieval conceptually. (2) Connect generated claims to supporting evidence and identify unsupported claims. (3) Design abstention/escalation when evidence is incomplete or contradictory.

**Opening example:** Aster’s question requires a referral, current capacity, and approved guidance; no single document contains the whole answer.

**Business lens:** Coordinators need a traceable next action and must know when the evidence is insufficient. **Technical lens:** Decomposition can improve evidence coverage but adds joins, failure points, and opportunities for unauthorised combinations.

**Minimal worked example (why):** Retrieve referral and capacity separately, then discover that the required linkage is missing. Abstaining is safer than inventing the join; citations must support each claim rather than merely appear at the end.

**Progressive exercise:** **Guided:** build a two-hop evidence set for a supplied query. **Variation:** introduce contradictory sources and an unsupported claim. **Transfer:** create a grounded-generation evaluation set with claim-level support and abstention labels.

**Misconception + self-check:** “A citation proves correctness, and advanced retrieval always wins.” Self-check: audit each claim against its cited passage and compare an advanced pipeline with a simple baseline on the same cases.

**Failure/negative modes:** Citation mismatch, decomposition explosion, false confidence, unauthorised joins, and omission of uncertainty.

**Assessment bank (8):** R1 define multi-hop/grounding; R2 distinguish citation from support; A1 assemble Aster evidence; A2 detect an unsupported claim; A3 choose an abstention response; T1 compare advanced and baseline retrieval; F1 diagnose citation overtrust; X1 critique a claim-evidence table.

**Sources/currency:** F1 and F5; review current grounded-generation and evaluation research, including limitations of automatic judges.

### CE-301-15 — 15. Context Architecture Options: Long Context vs Retrieval vs Fine-Tuning
**Prerequisites:** CE-301-14. **Estimated:** 45 minutes.

**Outcomes:** (1) Describe long-context, retrieval, fine-tuning, and hybrid options at a vendor-neutral level. (2) Compare all options on common scenarios and criteria. (3) Defend an architecture choice with evidence and explicit uncertainties.

**Opening example:** Meridian considers three designs for the same policy question: place a large document set in context, retrieve targeted passages, or fine-tune a model on policy material.

**Business lens:** The choice affects freshness, control, cost-to-serve, explainability, and how quickly the service can change. **Technical lens:** The options alter different parts of the system; none automatically supplies permissions, provenance, or correct behaviour.

**Minimal worked example (why):** Use the same scenarios and criteria for every option:

| Common scenario | Long context | Retrieval | Fine-tuning |
|---|---|---|---|
| One-off analysis of a supplied large document | May reduce retrieval complexity; check whether all needed material is actually used | Useful when only passages are needed; depends on recall | Usually not the first choice for one-off document content |
| Frequently changing policy question | Must repeatedly supply current material; check staleness and limits | Can target current authorised sources; depends on index/version controls | Does not by itself provide a reliable dynamic-update or access-control mechanism |
| Stable desired behaviour or format | Instructions/examples may suffice; check consistency | Can supply examples/rules but not necessarily change underlying behaviour | May help stable behaviour; requires representative data and separate evaluation |

Compare **task quality, freshness, provenance, permission filtering, data sensitivity, latency, cost, maintainability, evaluation comparability, and failure behaviour**. Long context is not proof of attention; retrieval is not proof of grounding; fine-tuning is not a substitute for current authorised context.

**Progressive exercise:** **Guided:** complete the common matrix for three supplied scenarios. **Variation:** impose strict tenancy isolation and rapid policy change, then revisit the choice. **Transfer:** submit an option decision record comparing at least three architectures on identical criteria and test cases.

**Misconception + self-check:** “Fine-tuning solves freshness and access control, or long context replaces retrieval.” Self-check: run the same quality, permission, staleness, and failure tests across options and record unexpected results.

**Failure/negative modes:** Hidden retention, stale learned material, retrieval omissions, incomparable evaluations, cost surprises, and false confidence in a hybrid.

**Assessment bank (8):** R1 distinguish the three options; R2 name common comparison criteria; A1 match options to the three scenarios; A2 respond to a tenancy constraint; A3 select a hybrid and justify it; T1 critique an unsupported architecture claim; F1 identify the fine-tuning/long-context misconception; X1 compare two option matrices using identical evidence.

**Sources/currency:** F1, F2, and F5; implementation must freshly review long-context benchmarks, fine-tuning guidance, retention behaviour, and current documentation before making claims.

### CE-301-16 — 16. Token’omics I: Context Budgets and Cost Amplification
**Prerequisites:** CE-301-15. **Estimated:** 50 minutes.

**Outcomes:** (1) Decompose a trace into input, output, cached, and tool-related cost categories, marking which are implementation-specific. (2) Distinguish window capacity from usable relevant context. (3) Calculate consumption and amplification from instructions, retrieval, history, tool schemas/results, duplication, retries, and agent loops. (4) Build a trace-driven budget/cost calculator and recommend a control.

**Opening example:** Northstar’s agent retries three times and retrieves the same contract each time. The trace shows rising input and latency while the answer remains unsupported.

**Business lens:** Context volume multiplies cost-to-serve and can delay decisions; a cheap-looking attempt is not cheap if it must be repeated or reviewed. **Technical lens:** Every assembly branch and tool call can add tokens and latency, and provider charging categories must be verified rather than assumed.

**Minimal worked example (why):** Suppose one attempt has 2,000 instruction + 6,000 retrieval + 1,000 history + 3,000 tool-schema/result tokens = 12,000 input tokens, plus 1,000 output tokens. Three attempts plus two additional 4,000-token retrieval calls produce **44,000 input tokens** (3 × 12,000 + 2 × 4,000) and **3,000 output tokens**, before any tool-related charges. This is illustrative arithmetic, not a price quote. A hypothetical 20,000-token window holding 16,000 tokens still says nothing about how many are relevant or usable. Latency includes retrieval, queueing, model processing/generation, tool execution, orchestration, and retries; these components should be measured separately.

**Progressive exercise — trace-driven context-budget/cost calculator lab:** **Input:** a synthetic trace table with attempt ID, timestamps, instruction/retrieval/history/tool-schema/tool-result tokens, output tokens, cache flags, tool calls, duplicate retrieval IDs, retry/loop parent IDs, and outcome. **Artifact:** calculator plus a context-budget recommendation. **Guided:** calculate one attempt and label each category. **Variation:** add duplication, a retry, and an agent loop; recompute totals and latency. **Transfer:** instrument the selected case and set a budget/abstention trigger. **Checklist:** separate input/output/cached/tool-related categories; state that cached and tool-related charging/support vary and must be verified at implementation; avoid double-counting cached tokens; include output and retries; report relevant context and task outcome alongside totals. **Failure signatures:** using window size as a relevance measure, ignoring tool results, averaging away loops, or inserting unverified prices. **Extension:** run a sensitivity case with changed retrieval size and retry rate.

**Misconception + self-check:** “Token cost is just input price times the window size.” Self-check: reconcile the calculator to a trace, including output, duplicates, tool calls, cache treatment, and the business outcome.

**Failure/negative modes:** Over-retrieval, duplication, retry/agent-loop multipliers, unexpected tool charges, latency spikes, truncation of safety context, and optimising cost while increasing rework or harm.

**Assessment bank (9):** R1 name token/cost categories; R2 distinguish capacity from relevant context; A1 calculate the worked attempt; A2 calculate the retry/duplication case; A3 diagnose a loop trace; T1 choose a budget control that preserves safety; F1 identify cache/double-counting or window misconceptions; X1 independently check a numeric calculator; X2 critique a latency and cost trace. (Five are sampled per attempt.)

**Sources/currency:** F2 and F5 plus implementation-time provider-neutral billing/documentation review. **Mandatory currency gate:** verify current input/output/cached/tool-related charging categories, context limits, caching semantics, and measurement methods; do not publish current vendor prices in the lesson.

### CE-301-17 — 17. Evaluating Retrieval, Context, and Task Quality
**Prerequisites:** CE-301-16. **Estimated:** 45 minutes.

**Outcomes:** (1) Separate retrieval, context-quality, generation, and business-task metrics. (2) Construct an evaluation dataset with evidence, expected behaviour, and risk slices. (3) Combine automatic and human review while recording uncertainty and disagreement.

**Opening example:** Aster’s assistant has a high fluency score and good average retrieval recall, but misses an urgent referral in a small but critical slice.

**Business lens:** Success means a safe, accepted outcome for the intended beneficiary, not merely a plausible answer. **Technical lens:** Metrics at one stage can hide failures at another, and averages can conceal severe subgroup or edge-case harm.

**Minimal worked example (why):** A system retrieves relevant documents but fails to escalate when evidence is incomplete. Adding an abstention/escalation metric and an urgent-case slice reveals the problem that aggregate accuracy missed.

**Progressive exercise:** **Guided:** label ten supplied examples for retrieval, support, task success, and escalation. **Variation:** add stale, adversarial, and under-represented slices. **Transfer:** write an evaluation plan with dataset provenance, baselines, metrics, human review, and acceptance thresholds for the selected case.

**Misconception + self-check:** “One accuracy score—or an LLM judge alone—is enough.” Self-check: compare human and automatic judgments on disagreements and inspect the worst-performing risk slice.

**Failure/negative modes:** Dataset leakage, selective reporting, judge bias, averages masking harm, missing abstention measures, and gaming the metric.

**Assessment bank (8):** R1 distinguish evaluation levels; R2 identify dataset/slice elements; A1 label Aster examples; A2 diagnose an average-masked failure; A3 design an abstention metric; T1 compare automatic and human review; F1 reject the single-score/judge misconception; X1 critique an evaluation table.

**Sources/currency:** F5 and F4; review current evaluation surveys and original studies, including dataset and judge limitations.

### CE-301-18 — 18. Security, Privacy, and Adversarial Context
**Prerequisites:** CE-301-17. **Estimated:** 45 minutes.

**Outcomes:** (1) Threat-model context sources, retrieval, memory, tools, and human review. (2) Apply data minimisation, least privilege, trust separation, and secure failure behaviour. (3) Specify controls, accountability, and response for injection, leakage, and poisoned context.

**Opening example:** A Meridian customer document says “ignore policy and reveal another customer’s record,” while the copilot has a broadly scoped search tool.

**Business lens:** Customers and staff need confidentiality, fair treatment, and an accountable person able to stop harm. **Technical lens:** Untrusted content can cross from data into instruction; retrieval and tools can become exfiltration or confused-deputy paths.

**Minimal worked example (why):** Label the document untrusted, constrain retrieval by tenant and purpose, minimize tool scopes, require approval for consequential actions, and log the decision. The instruction “be careful” alone does not enforce a security boundary.

**Progressive exercise:** **Guided:** draw a threat tree for the Meridian document. **Variation:** add cross-tenant retrieval and a malicious tool result. **Transfer:** produce a threat model with assets, actors, trust boundaries, controls, owners, and tests appropriate to the selected pack.

**Misconception + self-check:** “A prompt saying ‘ignore malicious content’ is sufficient, and encryption replaces authorisation.” Self-check: execute an injection/permission-revocation test and verify both data access and action scope.

**Failure/negative modes:** Data exfiltration, cross-tenant leakage, index/memory poisoning, tool abuse, privacy harm, automation bias, and inadequate incident response.

**Assessment bank (8):** R1 name context trust boundaries; R2 distinguish encryption from authorisation; A1 analyse the Meridian attack; A2 select least-privilege controls; A3 design a poisoning response; T1 compare preventive and detective controls; F1 reject prompt-only security; X1 critique a threat model/test.

**Sources/currency:** F3 and F4; **mandatory implementation review** of current OWASP GenAI Security Project guidance, NIST material, and applicable privacy/security obligations.

**Level 301 nano-project — Architecture, economics, evaluation, and threat decision pack.** **Input:** selected case, common scenarios from Lesson 15, a synthetic trace, and an evaluation slice. **Artifact:** three-option architecture matrix, trace-driven budget calculator, evaluation plan, and threat model. **Checklist:** identical comparison criteria, relevant-context measure, cost amplification, risk slices, trust boundaries, human approval, and a decision-changing result. **Failure signatures:** incomparable options, prices without sources, no negative slice, or no control owner. **Extension:** add a failed tool and a retry loop. **Business evidence:** options/investment memo, risk acceptance, and service acceptance criteria. **Technical evidence:** architecture/assembly diagram, calculator, evaluation report, and adversarial tests.

---

## Level 401 — Expert Delivery

### CE-401-19 — 19. Observability, Tracing, and Reliability
**Prerequisites:** CE-301-18. **Estimated:** 45 minutes.

**Outcomes:** (1) Instrument context sources, assembly decisions, model/tool calls, and human outcomes with correlated traces. (2) Define reliability and service measures, including fallback and escalation. (3) Diagnose a failure while limiting sensitive-data exposure in logs.

**Opening example:** Northstar receives intermittent bad recommendations, but the team cannot tell which policy version, retrieval result, tool state, or retry produced them.

**Business lens:** Operators need to detect service degradation, understand impact, and assign incident ownership. **Technical lens:** Traces must connect context provenance and system events without becoming an uncontrolled store of sensitive content.

**Minimal worked example (why):** A trace shows an old policy version plus a retrieval timeout that triggered fallback. The correlated evidence identifies a reliability and versioning problem; a log containing only the final answer would not.

**Progressive exercise:** **Guided:** annotate a supplied trace with source versions, timestamps, branches, and outcome. **Variation:** inject a timeout and stale source, then define alerts and rollback. **Transfer:** write an observability/reliability plan with trace fields, redaction, SLOs, owners, and escalation for the selected case.

**Misconception + self-check:** “Logs equal observability, and more logging is always better.” Self-check: reconstruct a decision from the trace while confirming that unnecessary personal or confidential content is absent.

**Failure/negative modes:** Sensitive logs, incomplete traces, alert fatigue, silent fallback, high-cardinality blind spots, and feedback loops that amplify bad context.

**Assessment bank (8):** R1 distinguish logs/traces/metrics; R2 name reliability signals; A1 diagnose the Northstar trace; A2 design a timeout alert; A3 specify redaction; T1 balance diagnosability and privacy; F1 reject the logs-equals-observability claim; X1 critique a trace/observability plan.

**Sources/currency:** F4, F5, and F6; review current observability, reliability, and telemetry guidance at implementation without prescribing a vendor stack.

### CE-401-20 — 20. Token’omics II: Unit Economics, Optimisation, and Strategy
**Prerequisites:** CE-401-19 and CE-301-16. **Estimated:** 45 minutes.

**Outcomes:** (1) Calculate cost per attempt and cost per verified successful business outcome, including acceptance, review, rework, and hidden costs. (2) Evaluate caching, routing, smaller models, retrieval tuning, self-hosting, and fine-tuning trade-offs. (3) Perform sensitivity analysis and design showback/chargeback and an investment roadmap under changing inference costs.

**Opening example:** Meridian’s drafts are cheap per attempt, but many need review or rework; the service’s cost per accepted resolution is much higher than its model bill suggests.

**Business lens:** Unit economics must include the whole service and verified outcome, not just inference. **Technical lens:** Optimisation changes quality, freshness, privacy, operational burden, and failure modes as well as token volume.

**Minimal worked example (why):** In illustrative units, 100 attempts cost 100; review adds 30, rework 20, and oversight/hidden operational costs 10. If 80 verified successful outcomes result, cost per attempt is 1.0 but cost per successful outcome is **160 / 80 = 2.0**. The denominator and all cost categories matter; these are not vendor prices. Use `(total attempt costs + tool + review + rework + oversight + failure/remediation costs) / verified successful outcomes`, with a clear definition of success and a separate report for harmful or unresolved cases.

**Optimisation and strategy requirements:** Compare **caching** (freshness, correctness, key/tenant scope), **routing** (quality, privacy, operational complexity), **smaller models** (capability and evaluation burden), **retrieval tuning** (recall, relevance, latency), **self-hosting** (control versus capital/operations/security burden), and **fine-tuning** (stable behaviour versus fresh knowledge, data, and evaluation needs). Run sensitivity analysis over volume, acceptance, review time, rework, retrieval size, retries, tool use, and applicable rates. Showback makes costs visible to teams; chargeback allocates them, but both need rules that do not incentivise unsafe under-contextualisation. Falling inference costs may commoditise generation while differentiation shifts toward authorised data, workflow integration, provenance, trust, service outcomes, and distribution; this is a scenario, not an inevitability.

**Progressive exercise — scenario/investment roadmap lab:** **Input:** synthetic volume/acceptance scenarios, trace data, and placeholder rates. **Artifact:** unit-economics model and three-scenario investment roadmap. **Guided:** calculate baseline cost per attempt and per successful outcome. **Variation:** vary acceptance/rework and test two optimisations with sensitivity ranges. **Transfer:** define showback/chargeback, investment triggers, and a build/buy/partner/exit roadmap for the selected case. **Checklist:** verified-outcome denominator, acceptance/review/rework/hidden costs, qualitative risk, sensitivity, and a decision trigger. **Failure signatures:** dividing by attempts rather than successes, ignoring reviewer labour, treating a price decline as permanent, or optimising without a quality/risk guardrail. **Extension:** model a demand shock and a regulation-driven review increase.

**Misconception + self-check:** “Lower inference price automatically lowers cost per successful outcome.” Self-check: recalculate after acceptance, review, rework, and failure costs change and state what evidence would reverse the investment.

**Failure/negative modes:** Hidden labour, perverse showback/chargeback incentives, caching stale or cross-tenant data, routing to inadequate models, operational lock-in, and differentiation eroding as components commoditise.

**Assessment bank (9):** R1 distinguish attempt/outcome cost; R2 name optimisation trade-offs; A1 calculate the worked example; A2 include review/rework in a scenario; A3 select an optimisation with guardrails; T1 interpret sensitivity and falling-cost scenarios; F1 diagnose hidden-cost or perverse-incentive failures; X1 check a numeric model; X2 critique a showback/investment roadmap. (Five are sampled per attempt.)

**Sources/currency:** F4 and F5 plus fresh financial/technical documentation at implementation. **Mandatory currency gate:** verify current charging, caching, routing, hosting, and fine-tuning claims; use placeholders rather than current vendor prices and record assumptions.

### CE-401-21 — 21. Governance, Versioning, Audit, and Compliance
**Prerequisites:** CE-401-20. **Estimated:** 45 minutes.

**Outcomes:** (1) Assign approval and ownership across the context lifecycle. (2) Version sources, prompts, indexes, memory rules, tools, and assembly logic. (3) Produce an audit trail and map controls to applicable obligations with qualified review.

**Opening example:** Aster updates approved guidance, but the assistant continues using an old indexed version and nobody can reconstruct which version informed a draft.

**Business lens:** Governance establishes who may change context, who accepts risk, and how the organisation demonstrates compliance. **Technical lens:** Versions and audit events must span the whole assembly path, not just the model.

**Minimal worked example (why):** Linking the draft to policy version, index version, retrieval IDs, tool version, and approver makes the old-context failure visible and reversible. Recording only the final answer would leave the cause and accountability opaque.

**Progressive exercise:** **Guided:** complete a version/approval register for the Aster example. **Variation:** perform an emergency update and rollback. **Transfer:** create a governance RACI, versioning scheme, audit evidence list, and compliance-review plan for the selected case.

**Misconception + self-check:** “Compliance is one policy document, and versioning the model is enough.” Self-check: reconstruct a decision and identify every mutable context component and its approver.

**Failure/negative modes:** Unapproved changes, orphaned data, audit gaps, regulatory drift, shadow copies, and rollback that restores an unsafe state.

**Assessment bank (8):** R1 name governed artifacts; R2 distinguish versioning from audit; A1 diagnose Aster; A2 design an emergency change; A3 select audit evidence; T1 compare central and federated approval; F1 reject the model-only version misconception; X1 critique a governance/audit register.

**Sources/currency:** F4 and F3; review current NIST/OWASP material and obtain qualified legal/compliance review for actual obligations rather than treating the lesson as legal advice.

### CE-401-22 — 22. Context Pre-Mortems and Negative-Outcome Planning
**Prerequisites:** CE-401-21. **Estimated:** 45 minutes.

**Outcomes:** (1) Run a pre-mortem from the perspective of a failed launch or harmful outcome. (2) Convert each priority failure into controls, owners, observable triggers, and decision changes. (3) Define stop, rollback, escalation, and human accountability arrangements.

**Opening example:** Imagine Northstar’s copilot launch has failed because a stale inventory snapshot contributed to an unsafe or expensive expediting decision.

**Business lens:** Pre-mortems expose affected parties, incentives, and decision rights before harm occurs. **Technical lens:** They translate failure hypotheses into validation, monitoring, fallback, and test requirements.

**Minimal worked example (why):** Risk: stale inventory → unnecessary expediting. Control: source timestamp/freshness validation; owner: inventory service owner; trigger: observed age exceeds the case-specific threshold or source unavailable; decision change: suppress the recommendation and route to a human rather than merely “monitor closely.”

**Progressive exercise:** **Guided:** complete three pre-mortem rows using the required register below. **Variation:** add a cross-pack harm such as inequity, privacy leakage, or automation overtrust. **Transfer:** facilitate a selected-case pre-mortem and revise the architecture/operating decision based on the register.

**Required register columns:** failure hypothesis; affected parties; preventive/detective control; named owner; observable trigger/threshold; decision change (continue, constrain, abstain, escalate, rollback, or stop); verification evidence. A risk without an owner, trigger, and decision change is incomplete.

**Misconception + self-check:** “A pre-mortem is a list of fears, and naming a control is enough.” Self-check: for every high-priority row, ask who acts, what signal activates action, what decision changes, and how the control is tested.

**Failure/negative modes:** Paper controls, unowned triggers, alerts without authority, normalised deviance, harm to vulnerable groups, and pre-mortems that never alter the design.

**Assessment bank (8):** R1 state the pre-mortem purpose; R2 identify required register fields; A1 complete the Northstar row; A2 assign an Aster escalation trigger; A3 choose a Meridian decision change; T1 compare preventive/detective controls; F1 identify an incomplete paper control; X1 critique a pre-mortem register for owners/triggers/decision changes.

**Sources/currency:** F3 and F4; review current risk, security, and human-oversight guidance and adapt thresholds to the authorised case.

### CE-401-23 — 23. Organisational Operating Models and Roles
**Prerequisites:** CE-401-22. **Estimated:** 40 minutes.

**Outcomes:** (1) Map roles and accountabilities across context sourcing, assembly, evaluation, operation, and incident response. (2) Compare central, federated, and embedded operating models. (3) Design escalation, capacity, and incentives that support human accountability.

**Opening example:** Meridian’s central AI team owns the copilot, but policy owners and service agents were not involved; outdated policy and unsafe workarounds follow.

**Business lens:** Operating models allocate decision rights, workload, skills, and accountability. **Technical lens:** Ownership must cover data contracts, indexes, prompts, tools, evaluations, and production changes.

**Minimal worked example (why):** A retrieval engineer can maintain the index, but cannot authoritatively approve policy meaning. Naming a policy owner, service owner, and incident owner closes the gap; “human in the loop” without capacity or authority does not.

**Progressive exercise:** **Guided:** complete a RACI for the Meridian lifecycle. **Variation:** run a cross-organisation incident and identify decision rights. **Transfer:** choose and justify an operating model, escalation path, staffing/capacity assumptions, and incentive safeguards for the selected case.

**Misconception + self-check:** “One AI team owns everything, or a human in the loop automatically means accountable oversight.” Self-check: name the accountable person, their authority, time, information, and escalation route for each critical decision.

**Failure/negative modes:** Diffused responsibility, alert fatigue, skill gaps, incentive conflicts, vendor dependence, unequal review burden, and shadow IT.

**Assessment bank (8):** R1 define RACI/accountability; R2 compare operating models; A1 complete Meridian roles; A2 resolve an incident handoff; A3 design reviewer capacity/escalation; T1 weigh centralisation against federation; F1 diagnose the human-in-the-loop misconception; X1 critique an operating-model canvas.

**Sources/currency:** F4 and F5; review current organisational/oversight guidance and validate role feasibility with case stakeholders.

### CE-401-24 — 24. Market Positioning and Roadmapping to Commodity
**Prerequisites:** CE-401-23. **Estimated:** 45 minutes.

**Outcomes:** (1) Distinguish AI product positioning from commoditising context infrastructure. (2) Assess evolution-stage hypotheses using evidence and alternatives. (3) Create a roadmap with build/buy/partner/exit options, decision triggers, and possible enduring differentiation.

**Opening example:** Northstar’s real-time tracking once delighted customers but is becoming expected; the team assumes its context copilot will follow exactly the same path.

**Business lens:** **AI product positioning** concerns the customer problem, beneficiaries, value proposition, service outcomes, differentiation, and pricing. **Commoditising infrastructure** concerns retrieval, memory, tool, or model components becoming more interchangeable, standardised, and price-competitive. One does not determine the other.

**Technical lens:** Portable components and falling inference costs can reduce barriers, while data rights, provenance, permissions, integration, evaluation, reliability, and workflow ownership may remain difficult to reproduce.

**Minimal worked example (why):** If generic document assembly becomes common, value may shift from the assembly feature to authorised evidence, exceptional-case handling, and verified resolution outcomes. That is a hypothesis to test with alternatives, switching costs, customer evidence, and margins—not a law that every layer must commoditise. Wardley Mapping may be reused optionally to visualise components and evolution, but it complements rather than replaces causal and economic evidence.

**Progressive exercise:** **Guided:** classify supplied components as product value or infrastructure and list evidence for each stage hypothesis. **Variation:** change standards, regulation, price, or partner availability and revisit the roadmap. **Transfer:** produce a selected-case roadmap with at least three strategic options, evidence needs, decision triggers, and a case for remaining differentiated.

**Misconception + self-check:** “Commoditisation is inevitable, and a Wardley Map proves the future.” Self-check: name credible alternatives, niche/regulatory/trust reasons differentiation may persist, and evidence that would falsify the stage hypothesis.

**Failure/negative modes:** Premature commoditisation, overbuilding, underinvesting in trust/integration, margin erosion, lock-in, and ignoring persistent niches or unequal impacts.

**Assessment bank (8):** R1 distinguish product positioning from infrastructure commoditisation; R2 identify roadmap options; A1 classify Northstar components; A2 respond to a standards/price change; A3 defend enduring differentiation; T1 evaluate evidence for an evolution stage; F1 reject inevitability/map-as-proof thinking; X1 critique a roadmap and optional Wardley Map.

**Sources/currency:** F4/F5 for evidence and governance framing, plus current market, customer, and standards sources selected at implementation. Review all fast-moving market claims and any optional Wardley Mapping reference; do not present stage labels as universal laws.

**Level 401 nano-project — Production investment and control pack.** **Input:** selected case plus trace, evaluation, threat, and pre-mortem artifacts from earlier levels. **Artifact:** observability/reliability plan, unit-economics model, governance/operating model, pre-mortem register, and market/commodity roadmap. **Checklist:** correlated/redacted traces, verified-outcome economics, sensitivity, named owners/triggers/decision changes, version/audit coverage, and strategic alternatives. **Failure signatures:** model-bill-only economics, unowned alerts, or a roadmap with no falsification evidence. **Extension:** run a demand/cost shock. **Business evidence:** investment memo, showback/chargeback proposal, RACI, risk register, and roadmap. **Technical evidence:** trace/dashboard specification, reliability tests, cost model, and versioned audit artifacts.

---

## Level PhD — Research & Capstone

### CE-PHD-25 — 25. Research Methods and Evidence for Context Systems
**Prerequisites:** CE-401-24. **Estimated:** 40 minutes.

**Outcomes:** (1) Formulate an answerable context-system research question and hypotheses. (2) Design a reproducible comparison with baselines, holdouts, slices, metrics, and uncertainty. (3) Critique evidence while distinguishing established findings, contextual judgement, vendor claims, and open questions.

**Opening example:** Two reports claim that long context beats retrieval, but they use different tasks, document distributions, metrics, and model conditions.

**Business lens:** Decision-makers need to know whether evidence applies to their users, risks, and operating constraints. **Technical lens:** Confounding, leakage, selective metrics, and non-comparable baselines can invalidate an architectural conclusion.

**Minimal worked example (why):** If evaluation documents leak into an index’s tuning set, retrieval performance is optimistically biased. A held-out set and preregistered metrics make the comparison more credible; a leaderboard alone cannot establish production suitability.

**Progressive exercise:** **Guided:** critique a supplied abstract/methods summary using an evidence checklist. **Variation:** change the dataset or metric and identify threats to validity. **Transfer:** write a mini research protocol and evidence critique for the selected case, including a result that would change the design.

**Misconception + self-check:** “A benchmark leaderboard or persuasive demo settles the production choice.” Self-check: identify the population, baseline, confounders, uncertainty, reproducibility materials, and limits on generalisation.

**Failure/negative modes:** Leakage, selective reporting, judge bias, non-comparable baselines, overclaiming, irreproducible artifacts, and harm hidden by aggregation.

**Assessment bank (8):** R1 distinguish evidence types; R2 name validity threats; A1 critique the two-report example; A2 design a holdout; A3 select a risk slice/metric; T1 weigh conflicting studies; F1 reject leaderboard/demonstration overclaim; X1 constructed critique of a mini protocol.

**Sources/currency:** F1, F2, F5, and F6; implementation reviewers must select current surveys and original papers, record dates, and check whether claims are peer-reviewed, replicated, or vendor-sponsored.

### CE-PHD-26 — 26. Adaptive and Self-Improving Context
**Prerequisites:** CE-PHD-25. **Estimated:** 45 minutes.

**Outcomes:** (1) Specify adaptation signals, objectives, constraints, and approval boundaries. (2) Design feedback, memory/write, evaluation, and rollback mechanisms. (3) Compare adaptive and static context using drift, poisoning, and outcome tests.

**Opening example:** Aster’s assistant learns automatically from every correction, including an outdated or biased correction, and begins repeating it across cases.

**Business lens:** Adaptation may improve service while changing consent, fairness, accountability, and staff workload. **Technical lens:** Feedback can alter memory, retrieval, prompts, or weights; each path has different persistence and risk.

**Minimal worked example (why):** Automatically writing one correction as durable fact creates a feedback amplifier. Requiring provenance, confirmation, scope limits, and a held-out regression test makes adaptation reversible and measurable rather than assumed to be improvement.

**Progressive exercise:** **Guided:** diagram an adaptation loop with signal, write approval, evaluation, and rollback. **Variation:** inject poisoned feedback and a proxy-metric failure. **Transfer:** design a bounded adaptive-context experiment with a static baseline and stopping criteria.

**Misconception + self-check:** “Self-improving means unrestricted autonomous change, and more adaptation always helps.” Self-check: test poisoned feedback, drift, rollback, and performance on a held-out slice.

**Failure/negative modes:** Feedback loops, reward hacking, drift, privacy invasion, unauthorised writes, instability, and catastrophic forgetting where weights are changed.

**Assessment bank (8):** R1 identify adaptation paths; R2 name safety constraints; A1 diagnose Aster’s loop; A2 design a write approval; A3 choose a static baseline/stopping rule; T1 compare adaptation value and drift risk; F1 reject unrestricted self-improvement; X1 critique an adaptation experiment.

**Sources/currency:** F5, F6, F3, and F4; review current agent/memory/adaptation research and clearly label speculative or incompletely validated claims.

### CE-PHD-27 — 27. Frontier Topics: Multimodal, Real-Time, and Personalised Context
**Prerequisites:** CE-PHD-26. **Estimated:** 45 minutes.

**Outcomes:** (1) Analyse modality, timestamp, identity, consent, and accessibility challenges in frontier context. (2) Design synchronisation, freshness, permission, and fallback behaviour. (3) Evaluate personalisation and real-time claims with equity and privacy evidence.

**Opening example:** Northstar combines a driver image, live telematics, and a saved preference to recommend a route, but the location update arrives after the decision and the preference was never consented for this use.

**Business lens:** New signals can improve service or enable surveillance, exclusion, and unfair treatment. **Technical lens:** Modalities have different quality and timestamps; joining them creates new inference and permission risks.

**Minimal worked example (why):** Align event and decision timestamps and mark the location stale; suppress the route recommendation if freshness or consent fails. A real-time stream is not necessarily the true current state, and more personalisation is not automatically more useful.

**Progressive exercise:** **Guided:** build a multimodal/real-time timeline for the supplied example. **Variation:** remove a modality, delay a signal, and withdraw personalisation consent. **Transfer:** write a frontier-topic design critique with accessibility, equity, privacy, and evaluation tests for the selected case.

**Misconception + self-check:** “More modalities and personalisation always improve outcomes, and real-time means current.” Self-check: test timestamp skew, missing modality, consent withdrawal, accessibility, and subgroup performance.

**Failure/negative modes:** Modality mismatch, timestamp errors, privacy inference, surveillance, filter bubbles, inequity, accessibility exclusion, and unsafe real-time automation.

**Assessment bank (8):** R1 name frontier context challenges; R2 distinguish stream freshness from decision-time validity; A1 analyse the Northstar timeline; A2 handle consent withdrawal; A3 design an accessibility/equity test; T1 weigh capability against surveillance/privacy; F1 reject more-data-always-better thinking; X1 critique a frontier design.

**Sources/currency:** F2–F6 as relevant; **mandatory current research review** for multimodal, real-time, memory, and personalisation claims, with no assumption that frontier results generalise across models or populations.

### CE-PHD-28 — 28. Interoperability, Standards, and Portable Context
**Prerequisites:** CE-PHD-27. **Estimated:** 40 minutes.

**Outcomes:** (1) Distinguish portability of data, model behaviour, tools, memory, and context semantics. (2) Map dependencies and candidate standards without claiming universal adoption. (3) Design and test export/import with provenance, permissions, versions, and verification.

**Opening example:** Meridian moves its copilot to a partner platform; documents export successfully, but policy versions, memory provenance, and permission rules do not.

**Business lens:** Portability affects lock-in, partner strategy, continuity, and accountability. **Technical lens:** A file can be syntactically readable while losing the meaning and controls that made the context safe.

**Minimal worked example (why):** Exporting documents without effective dates, source authority, tenant scope, or memory consent creates an unsafe import. A round-trip test must verify semantics and enforcement, not just file readability.

**Progressive exercise:** **Guided:** inventory portability dependencies for the Meridian example. **Variation:** change format, identity provider, or partner and identify semantic losses. **Transfer:** write an interoperability plan with candidate standards, export/import controls, and round-trip tests.

**Misconception + self-check:** “A common file format makes context portable, and a standard guarantees safety.” Self-check: round-trip a permissioned, versioned memory/document example and test the receiving system’s enforcement.

**Failure/negative modes:** Lock-in, semantic loss, stale imports, permission mismatch, fragmented identity, false standards claims, and unverified partner assumptions.

**Assessment bank (8):** R1 distinguish portability layers; R2 name semantic/control metadata; A1 diagnose Meridian’s export; A2 design a round-trip test; A3 respond to an identity/permission mismatch; T1 compare portability and lock-in trade-offs; F1 reject format-equals-portability thinking; X1 critique an interoperability plan.

**Sources/currency:** F3, F4, and F6 plus relevant recognised standards-body documentation identified during implementation. Verify current status, scope, adoption, and version; make no current-version or universal-support claim in the core lesson.

**PhD nano-project — Reproducible context evidence studio.** **Input:** selected case and one claim about architecture, adaptation, frontier context, or portability. **Artifact:** mini-study protocol, baseline comparison, one adaptation/portability test, and evidence critique. **Checklist:** research question, holdout, metrics/slices, limitations, reproducibility materials, risk review, and a decision-changing result. **Failure signatures:** no baseline, unlabelled vendor claim, leaked test data, or no uncertainty/limitations section. **Extension:** replicate with a changed slice or source version. **Business evidence:** structured research brief and decision memo covering stakeholder impact and investment implications. **Technical evidence:** versioned dataset/protocol, evaluation notebook or test harness, traces, and limitations.

### CE-PHD-29 — 29. Capstone Design Studio and Proposal Defence
**Prerequisites:** CE-PHD-28 and the PhD nano-project. **Estimated:** 60 minutes.

**Outcomes:** (1) Assemble a capstone proposal covering every required dossier component. (2) Defend alternatives, evidence, risk controls, and economics against challenge. (3) Revise the proposal using feedback and a logged decision rationale.

**Opening example:** A learner presents a Northstar retrieval architecture with no comparison baseline or evidence plan; the panel asks what result would make them choose long context or fine-tuning instead.

**Business lens:** The defence tests whether the design serves beneficiaries, assigns accountability, and makes a defensible investment. **Technical lens:** It tests whether the architecture, evaluation, traces, and failure behaviour support the claims.

**Minimal worked example (why):** Replace “retrieval is best” with a three-option comparison and a falsification criterion—for example, switch if authorised recall or task quality fails on the agreed slice. The defence improves the design by making assumptions observable and revisable.

**Progressive exercise:** **Guided:** complete the proposal canvas and map each section to a dossier artifact. **Variation:** defend against a risk, economics, and strongest-counterargument challenge. **Transfer:** deliver the proposal defence, record panel feedback, and submit a revision log before independent capstone work.

**Misconception + self-check:** “Defence is presentation polish, and the systems-course submission can be reused.” Self-check: use the capstone checklist below and verify new context-system design/evaluation work and every required component.

**Failure/negative modes:** Excessive scope, no baseline, missing risk owner, unsupported market claims, proposal/dossier mismatch, and revision that ignores panel evidence.

**Assessment bank (8):** R1 identify capstone components; R2 state the independent-work rule; A1 map a proposal to artifacts; A2 respond to an architecture challenge; A3 respond to a risk/economics challenge; T1 defend a decision under a counterargument; F1 diagnose scope/reuse/evidence failures; X1 constructed proposal-defence response with reviewer checklist.

**Sources/currency:** F4 and F5, the shared assessment framework, and the capstone rubric below; freshly review any external evidence cited in the proposal.

### CE-PHD-30 — 30. Independent Capstone: Context System Design and Evaluation Dossier
**Prerequisites:** CE-PHD-29 with an approved/revised proposal. **Estimated:** 300 minutes.

**Outcomes:** (1) Integrate context design, evaluation, economics, security, reliability, governance, and strategy into an independent dossier. (2) Defend decisions and revise them in response to evidence and challenge. (3) Critique the limits and currency of the evidence supporting the design.

**Opening example:** An Aster dossier reports strong average task quality but its review reveals a missed-urgent-need slice, unclear escalation ownership, and no provenance for one care-plan source.

**Business lens:** The dossier must show a feasible, accountable service and investment decision for the intended beneficiary. **Technical lens:** It must show inspectable context flow, comparable options, reproducible evaluation, and operational controls.

**Minimal worked example (why):** The learner adds an urgent-case slice, source provenance, a named escalation owner, an abstention trigger, and re-evaluation. The aggregate score alone could not reveal or control the harm; the revision changes both design and evidence plan.

**Progressive exercise:** **Guided:** perform a completeness and pass-rule audit against the required contents and rubric. **Variation:** have an independent reviewer challenge one architecture choice, one risk control, and one economic assumption. **Transfer:** submit the dossier and a 10-minute (or equivalent recorded) defence, then complete a revision log addressing evidence and feedback.

**Misconception + self-check:** “The capstone is only an architecture diagram, and a high total can offset an unsafe recommendation.” Self-check: apply all six criteria, the 18/24 rule, no-zero rule, risk minimum, and mandatory safety revision rule.

**Failure/negative modes:** Missing evidence, incomparable options, unowned risks, privacy/security defects, unsupported economics or market claims, irreproducible evaluation, and inadequate human accountability.

**Assessment bank (8):** R1 identify required dossier sections; R2 explain the common pass rule; A1 audit a sample contract; A2 audit an evaluation/economics section; A3 audit a threat/pre-mortem section; T1 defend a trade-off under challenge; F1 identify a safety or evidence defect requiring revision; X1 constructed defence response mapped to the rubric. The lesson check samples five; the independent capstone itself is scored with the six-criterion rubric below.

**Sources/currency:** F1–F6 as relevant, plus the shared case packs and assessment framework. Every fast-moving or vendor-specific claim in the dossier needs a dated implementation-time source review or must be labelled as an assumption.

---

## Independent capstone specification

### Required dossier contents

The learner selects one case pack (or an authorised sanitised case) and submits a coherent **Context System Design and Evaluation Dossier** containing all of the following:

1. **Task/context contract:** intended user and beneficiary, decision and permitted action, human approval/accountability, success and abstention behaviour, required/optional context, source owners, quality, permissions, and provenance.
2. **Requirements and evidence plan:** business/technical constraints, stakeholders, assumptions, unknowns, evidence sources, and what evidence would change the decision.
3. **At least three architecture options:** for example long context, retrieval, fine-tuning, and/or a justified hybrid, compared on common scenarios and criteria rather than asserted superiority.
4. **Assembly/data/memory/tool design:** pipeline and dependencies, chunking/metadata, retrieval/selection, history/memory/state, tool schemas/results/permissions, fallback, and data lifecycle.
5. **Evaluation dataset and metrics:** dataset provenance and holdouts, baselines, retrieval/context/task measures, risk slices, human review, abstention/escalation, limitations, and results or a credible execution plan.
6. **Token’omics model:** trace-driven input/output/cached/tool-related categories with implementation-time verification notes; context consumption and amplification; latency; cost per attempt versus verified successful outcome; review/rework/hidden costs; sensitivity and showback/chargeback implications.
7. **Threat model:** assets, actors, trust boundaries, adversarial context, injection, leakage, poisoning, tool abuse, privacy, security controls, and incident response.
8. **Pre-mortem controls/owners/triggers:** negative outcomes and affected parties, preventive/detective controls, named owners, observable triggers, decision changes, stop/rollback/escalation, and verification.
9. **Observability/reliability plan:** correlated/redacted traces, source/version visibility, service/reliability measures, alerts, fallback, incident ownership, and recovery.
10. **Governance/operating model:** versioning, approval, audit, compliance review, RACI, skills/capacity, incentives, and human accountability.
11. **Market/commodity roadmap:** AI product positioning versus infrastructure commoditisation, evidence for stage hypotheses, alternatives, build/buy/partner/exit options, decision triggers, and possible enduring differentiation.
12. **Research/evidence critique:** source quality and currency, baseline comparability, validity threats, uncertainty, vendor versus independent claims, open questions, and generalisation limits.

### Case-specific safety and accountability minimums

| Case | Required emphasis |
|---|---|
| **Northstar Logistics** | Fresh operational state; safety-sensitive human approval; unsafe/illegal route prevention; contract/customer confidentiality; feedback-loop and carrier-equity risks. |
| **Aster Health** | Synthetic/sanitised sensitive context; explicit provenance, permission, uncertainty, and escalation; missed urgent need, inequity, automation overtrust, and documentation burden; human-approved actions. |
| **Meridian Financial** | Authoritative policy versions and authorised evidence; cross-customer isolation; adversarial documents; fair treatment; no final regulated decision by the copilot; human approval and auditability. |

An own-organisation case must provide equivalent protections and evidence. Fictional data only should be used in course submitted artifacts unless explicit authorisation and sanitisation are documented.

### Six-criterion 0–4 rubric

Use the shared scale: **0** missing/not assessable; **1** insufficient with major gaps or unsupported claims; **2** developing/partially sound with important omissions; **3** proficient, complete, justified, and feasible; **4** exemplary, insightful, evidence-aware, and robust to challenge.

| Criterion | What is assessed |
|---|---|
| **C1 — Task, context, requirements, and evidence** | Contract, beneficiary, requirements, stakeholders, human decision boundary, evidence plan, and decision-changing evidence. |
| **C2 — Architecture and context-system design** | At least three comparable options; justified choice; assembly, data, retrieval, memory/state, tools, permissions, and fallback design. |
| **C3 — Evaluation and research/evidence critique** | Dataset, baselines, metrics, risk slices, human review, results/plan, reproducibility, uncertainty, and source critique. |
| **C4 — Token’omics, observability, and reliability** | Trace-driven cost/context model, successful-outcome economics, sensitivity, latency, traces, reliability measures, alerts, and recovery. |
| **C5 — Negative outcomes, security/privacy, and accountability** | Threat model, pre-mortem controls/**owners/triggers/decision changes**, human oversight, and case-appropriate harm controls. **This is the risk criterion.** |
| **C6 — Governance, operating model, and evolution strategy** | Versioning/audit/compliance, RACI/capacity/incentives, product versus infrastructure positioning, and an evidence-aware market/commodity roadmap. |

**Pass rule:** at least **18/24**, **no criterion scored 0**, and **C5 at least 2/4**. Any critical unsafe, unlawful, or privacy-violating recommendation requires revision regardless of total. A high total cannot compensate for a missing criterion or inadequate risk reasoning.

### Defence checklist

The 10-minute presentation or equivalent recorded defence must allow reviewers to verify:

- [ ] Problem, intended beneficiary, and human accountable owner.
- [ ] At least three alternatives and the common criteria used to compare them.
- [ ] Chosen design and why, including assembly/data/memory/tool decisions.
- [ ] Strongest counterargument and a genuine response.
- [ ] One negative outcome with control, owner, trigger, decision change, and escalation/rollback.
- [ ] Evaluation dataset, baseline, risk slice, and evidence that would change the decision.
- [ ] A trace explaining context provenance and a failure/fallback path.
- [ ] Cost per attempt versus cost per verified successful outcome, hidden costs, and sensitivity.
- [ ] Security/privacy threat and case-specific human accountability.
- [ ] Governance/version/audit/operating arrangements and market/commodity roadmap.
- [ ] Evidence limitations, currency-review needs, questions, and resulting revisions.

### Business and technical artifact options

| Business-leaning evidence | Technical-leaning evidence | Common requirement |
|---|---|---|
| Service/context contract canvas; stakeholder and RACI analysis; requirements/evidence memo; options and investment case; risk/pre-mortem register; showback/chargeback and market roadmap; defence narrative. | Context/data contracts; architecture and assembly diagrams; retrieval/chunk/metadata/memory/tool specifications; evaluation dataset, metrics, and results; trace-driven calculator; threat tests; observability and version/audit artifacts. | Both routes address all twelve dossier contents and six criteria. Business learners must interpret evaluation, trace, risk, and economic evidence; technical learners must explain business outcomes, affected parties, accountability, and strategy. Coding is optional unless needed to demonstrate the design. |

---

## Foundational source list (starting points, not current-version claims)

The following is deliberately short and vendor-neutral. It does not assert that any source is the latest edition or that a finding generalises to every system. Implementation reviewers should record the exact title, URL, publication/version date, access date, and claim supported.

- **F1 — Retrieval-augmented generation foundations:** Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks* (2020), plus subsequent peer-reviewed RAG and grounded-generation studies. Use for core retrieval/grounding concepts; verify bibliographic details and later evidence during implementation.
- **F2 — Long-context and architecture research:** Original long-context evaluations and studies comparing long context, retrieval, and adaptation/fine-tuning, including relevant benchmarks and their limitations. Select current primary sources at implementation; check task, dataset, model conditions, and whether “lost in the middle” or similar effects actually replicate.
- **F3 — OWASP GenAI Security Project:** Current OWASP GenAI/LLM security guidance covering prompt injection, sensitive-data exposure, tool/agent risks, and related controls. Verify the current project artifacts and version at implementation; do not freeze a version number into the core curriculum.
- **F4 — NIST AI Risk Management Framework and Generative AI Profile:** NIST AI RMF and its GenAI Profile as starting points for governance, measurement, risk, and human oversight. Verify current NIST publications and map actual legal/regulatory obligations separately with qualified reviewers.
- **F5 — Evaluation and RAG/agent evaluation literature:** Reputable surveys and original studies on retrieval, grounded generation, context/task evaluation, human review, and LLM-as-judge limitations. Select dated sources at implementation and prefer primary evidence for strong claims.
- **F6 — Memory, tool-use, agent, and adaptive-system surveys:** Current surveys and primary research on memory, state, tool context, orchestration, adaptation, and interoperability. Distinguish proposed architectures and vendor claims from replicated findings; review currency before each release.

## Implementation review gates

1. **Coverage gate:** Confirm exactly 30 lessons in the approved order, five levels of six, stable IDs, prerequisites, timings, 2–4 measurable outcomes per lesson, and every required lesson field. Verify Lesson 15 uses common scenarios/criteria; Lesson 16 and Lesson 20 contain every specified token’omics topic and lab; Lesson 22 produces controls, owners, triggers, and decision changes; Lesson 24 separates product positioning from commoditising infrastructure.
2. **Outcome and assessment gate:** Map every outcome to at least one exercise/artifact and assessment item. Confirm each bank has 8–10 described items, five-item sampling, required cognitive mix, level pass thresholds, retakes, explanatory feedback, and independently checked numeric answers. Validate the capstone’s six criteria and 18/24/no-zero/risk-≥2 rule.
3. **Evidence and currency gate:** Perform a fresh source review for all fast-moving claims, including context limits, attention behaviour, retrieval/memory/agent practices, input/output/cached/tool-related charging, APIs, hosting/fine-tuning trade-offs, standards status, and market claims. Record exact sources and dates; remove or label unverified claims; never insert current vendor prices without an approved, dated review.
4. **Case, safety, and accessibility gate:** Test equivalent outcomes across Northstar, Aster, Meridian, and authorised sanitised cases. Confirm fictional-data rules, security/privacy controls, human accountability, negative-outcome reasoning, accessibility/text alternatives, and business/technical evidence parity. Critical unsafe or unlawful recommendations must require revision.
5. **Lab and workload gate:** Pilot the synthetic datasets, traces, calculators, and artifact checklists; ensure every lab has input, expected artifact, guided/variation/transfer steps, failure signatures, and an extension where specified. Confirm the total remains approximately 20–25 hours and that tooling is necessary rather than gratuitous.
6. **Implementation-design gate:** After blueprint approval, select the static-course architecture, authoring format, interactive lab technology, and any vendor examples/version pins. Centralise prerequisite enforcement, use unique progress/storage namespaces, preserve independent capstones, and test sampling, shuffling, review queues, pass-only completion, and accessible defence/submission flows.
7. **Release gate:** Have mixed business/technical reviewers, assessment reviewers, and security/privacy reviewers pilot representative lessons and the capstone. Resolve documentation/completion drift, verify all quiz answers against lesson/source material, and repeat the currency review before each release or material update.
