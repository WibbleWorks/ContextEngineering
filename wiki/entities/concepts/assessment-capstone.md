# Assessment and Capstone

The course separates objective lesson completion from milestone evidence and the external capstone.

## Lesson quizzes

- **Bank design:** 8–10 questions per lesson (242 total; 9 in CE-301-16 and CE-401-20). Cognitive mix requires recall, application, analysis/trade-off, failure/misconception, and artifact/numeric items.
- **Sampling:** five questions per attempt with injectable deterministic RNG; order and answer keys are not mutated. Pass marks are 60/70/75/80/80% by level.
- **Scoring:** multiple-choice, exact-set multi-select, exact-order ordering, numeric tolerance, and rubric-based constructed responses. Constructed responses are formative self-assessments with model answers and are labelled non-passing.
- **Pass rule:** compared on the raw earned/possible ratio, not rounded display score (e.g. 119/200 = 59.5% displays 60% but fails a 60% threshold). Only a passing attempt completes an ordinary lesson.
- **Review:** incorrect answers enter a review queue immediately; correct reviews advance 1/3/7-day intervals. Targeted/missed-question review is formative, non-passing, and non-completing. Retakes append history without moving original completion timestamps.

## Nano-projects and milestone

Five artifact-based nano-projects attach to lessons CE-101-06, CE-201-12, CE-301-18, CE-401-24, and CE-PHD-28 (`nano-projects.json`). The PhD project earns the `PHD-NANO` milestone required for CE-PHD-29; checkbox-only completion is rejected. CE-PHD-30 additionally requires an approved/revised Lesson 29 proposal record.

## Independent capstone

`capstone.json` defines the **Context System Design and Evaluation Dossier** with twelve requirements (D1–D12), six 0–4 criteria (C1–C6), and rule: pass at **18/24**, no criterion 0, **C5 ≥ 2**, and mandatory revision for any critical unsafe/unlawful/privacy-violating recommendation. `autoPassAllowed` is false and assessment mode is independent human review. Self-audit never records a pass; a separate explicit **Record local review evidence (unverified)** action stores local evidence with `independentVerification: external-required`. Local evidence never completes CE-PHD-30.

A printable **Certificate of Coursework Completion** covers the 29 taught lessons plus recorded local capstone evidence and explicitly leaves independent capstone assessment external. Progress details are in [Progress and Evidence](progress-evidence.md); authoring fields in [Lesson Structure](lesson-structure.md).

Last updated: 2027-01-01 | Sources: README.md, capstone.json, nano-projects.json, docs/IMPLEMENTATION.md, docs/curriculum/assessment-framework.md, js/quiz.js, js/capstone-shared.js
