# Context Engineering Source Register

**Review date:** 2026-12-27  
**Scope:** Sources cited by lesson JSON as F1–F6, plus supplementary evidence used to bound claims.  
**Method:** Primary publications and official project pages were preferred. Search results were used for discovery, not as final evidence. Direct page fetches are distinguished from search leads. No current vendor prices or unsupported current-state claims are admitted.

**Lesson-specific gaps:** See `lesson-currency-matrix.md`; central F1–F6 registration does not mark those topic reviews complete.

### F1 — Retrieval-augmented generation foundations

- **Title:** Patrick Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*
- **URL:** https://arxiv.org/abs/2005.11401
- **Publication/version:** arXiv:2005.11401v4; submitted 22 May 2020, revised 12 April 2021; accepted at NeurIPS 2020.
- Accessed: 2026-12-27
- Status: verified-primary-with-limits
- **Supported claims:** RAG combines parametric model memory with non-parametric retrieval memory; retrieval and generation are related but distinct concerns; provenance and knowledge updating remain important research problems.
- Limitations: The paper evaluates particular models, Wikipedia index, tasks, and baselines. It does not prove that every retrieval implementation is grounded, current, permissioned, or superior to long context or fine-tuning.

### F2 — Long-context and retrieval architecture comparisons

- **Title:** Zhuowan Li, Cheng Li, Mingyang Zhang, Qiaozhu Mei, and Michael Bendersky, *Retrieval Augmented Generation or Long-Context LLMs? A Comprehensive Study and Hybrid Approach*
- **URL:** https://arxiv.org/abs/2407.16833
- **Publication/version:** arXiv:2407.16833v2; submitted 23 July 2024, revised 17 October 2024; EMNLP 2024 industry track.
- Accessed: 2026-12-27
- Status: verified-primary-with-limits
- **Supported claims:** In the studied settings and with sufficient resources, long context outperformed RAG on average while RAG retained a cost advantage; Self-Route was proposed to reduce computation while maintaining comparable performance.
- Limitations: Results depend on models, datasets, resource assumptions, task distributions, and cost model. They do not justify a universal architecture winner or a claim that window capacity proves attention.

**Supplementary comparison:** Kuan Li et al., *LaRA: Benchmarking Retrieval-Augmented Generation and Long-Context LLMs — No Silver Bullet for LC or RAG Routing*, arXiv:2502.09977v2, revised 5 March 2025. URL: https://arxiv.org/abs/2502.09977. Accessed: 2026-12-27. Status: verified-primary-with-limits. The benchmark reports 2,326 cases across four QA categories and three long-text types, evaluating seven open-source and four proprietary LLMs. It finds that the optimal choice depends on parameter size, long-text capability, context length, task type, and retrieved-chunk characteristics. Limitations: benchmark-specific tasks and models; no universal routing rule or current vendor comparison is inferred.

### F3 — Adversarial context and prompt injection

- **Title:** OWASP GenAI Security Project, *LLM01:2026 Prompt Injection*
- **URL:** https://genai.owasp.org/llm2026/llm012026-prompt-injection/
- **Publication/version:** 2026 edition; exact page publication day not asserted. Project page also links current and archived Top 10 editions.
- Accessed: 2026-12-27
- Status: verified-official-project-page-with-limits
- **Supported claims:** Direct and indirect injection can arrive through user input, retrieved content, tool output, multimodal content, intermediate reasoning, and persistent memory. Context pooling, memory persistence, and agentic execution increase blast radius. Defense-in-depth, deterministic application controls, least privilege, human confirmation for consequential actions, memory-write controls, and adaptive-attacker testing are required.
- Limitations: Community guidance is not a guarantee that every control works or that every incident claim has been independently replicated here. Prompt-only filtering is not treated as a security boundary. Specific incident statistics are not reused as course facts without separate verification.

### F4 — AI governance and risk management

- **Title:** Chloe Autio, Reva Schwartz, Jesse Dunietz, Shomik Jain, Martin Stanley, Elham Tabassi, Patrick Hall, and Kamie Roberts, *Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile* (NIST AI 600-1)
- **URL:** https://doi.org/10.6028/NIST.AI.600-1
- **Publication/version:** Published 26 July 2024; NIST publication page updated 8 April 2026; report number 600-1 in the NIST Trustworthy and Responsible AI series.
- Accessed: 2026-12-27
- Status: verified-official-publication-page-with-limits
- **Supported claims:** The GenAI Profile is a cross-sectoral companion to AI RMF 1.0 for trustworthy design, development, use, and evaluation. AI RMF 1.0 was released in January 2023 and is intended for voluntary use.
- Limitations: The framework is voluntary and does not determine legal or regulatory compliance for a particular deployment. Actual obligations require qualified legal, regulatory, privacy, and security review. Official publication page: https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence

### F5 — Evaluation and LLM-as-a-judge limitations

- **Title:** Jiawei Gu et al., *A Survey on LLM-as-a-Judge*
- **URL:** https://arxiv.org/html/2411.15594v3
- **Publication/version:** arXiv:2411.15594v3, 9 January 2025.
- Accessed: 2026-12-27
- Status: verified-primary-survey-with-limits
- **Supported claims:** Reliable automatic evaluation requires attention to consistency, bias, robustness, generalisation, and evaluation of the evaluators. Automatic judgments need challenge and should not be the sole basis for high-stakes assessment.
- Limitations: This is a survey, not proof that every judge has a particular bias in every domain. Individual primary studies and domain-specific human review remain necessary. It does not justify automated capstone grading or removal of human review.

### F6 — Memory, state, and adaptation taxonomy

- **Title:** Yaxiong Wu, Sheng Liang, Chen Zhang, Yichao Wang, Yongyue Zhang, Huifeng Guo, Ruiming Tang, and Yong Liu, *From Human Memory to AI Memory: A Survey on Memory Mechanisms in the Era of LLMs*
- **URL:** https://arxiv.org/abs/2504.15965
- **Publication/version:** arXiv:2504.15965v2; submitted 22 April 2025, revised 23 April 2025.
- Accessed: 2026-12-27
- Status: verified-primary-survey-with-limits
- **Supported claims:** The authors organise memory across object, form, and time dimensions and eight quadrants, including personal/system memory and parametric/non-parametric forms. This supports distinguishing conversation history, external memory, operational state, and model-parameter adaptation.
- Limitations: The taxonomy is the authors’ framework, not a universal standard or direct evidence that a memory mechanism improves production outcomes. Human-memory analogies do not establish AI efficacy, safety, consent, or correctness. Correction, expiry, permission, and poisoning controls require separate evaluation.

## Evidence-use rules

1. **Established finding:** State only what the cited population and method support.
2. **Contextual judgement:** Label course-specific interpretations and design recommendations as judgement.
3. **Vendor claim:** Do not treat vendor material as independent validation.
4. **Open question:** Label unresolved research and replication needs rather than presenting them as settled.
5. **Currency:** Recheck fast-moving sources before each release and record a new access date and claim impact.

## Excluded from numeric or current-state content

- Current vendor prices, price-per-million-token figures, and price-change forecasts.
- Current context-window limits and claims that capacity proves attention or relevance.
- Current cache and tool-charging semantics, including universal cached-token discounts or free tool calls.
- Current API support, model feature availability, and universal standards adoption.
- Current market shares, vendor positioning, customer adoption, and commoditisation forecasts.

These topics remain explicit implementation-time review items. Lab pricing fields are null placeholders and all economic examples use illustrative units.
