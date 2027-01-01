# Progress and Evidence

Progress is local-only. There is no account, tracking, analytics, cloud database, external AI service, or server-side sync.

## Storage and export

- **localStorage key:** `contextEngineeringCourseProgress`.
- **Export file:** `context-engineering-progress.json` via the Export action; Import validates before replacing.
- **Durable evidence:** `completionEvidence` keeps the latest passing attempt outside the rolling 50-attempt history; legacy passing attempts migrate during validation. Rounded-only records lacking required question evidence, or completed IDs without supporting attempts, are rejected.
- **Read-only recovery:** invalid stored data is preserved in `contextEngineeringCourseProgress:invalid-backup` and placed in read-only mode until a valid import; the UI offers download-original and confirmed reset paths.

## Validation rules

Every controller persistence path revalidates the complete candidate progress object with the strict loader before writing; failed quota or validation saves leave memory and storage unchanged and never report success. Validation covers format, course, version, lesson IDs, five unique known question IDs, valid ISO dates with no future evidence, raw score/pass consistency, question-derived totals, nested concept scores, durable completion evidence, notes, known review IDs and 1/3/7-day schedules, exact nano artifacts, proposal evidence, selected case, capstone rubric/attestation evidence, prerequisite closure, and unsafe keys (`__proto__`, `prototype`, `constructor`). Import cannot prove reviewer identity or independence; local attestation is a declaration, not verified human approval.

## Navigation and gates

`js/navigation.js`’s guarded navigator is the single lesson-opening path for startup, hash edits, sidebar/search, pagination, and review links; unknown or locked targets return `unknown`/`locked` and never render. The first lesson is open; each later lesson requires prerequisites in `completedLessons`. `PHD-NANO` gates CE-PHD-29; proposal review gates CE-PHD-30. Progress percentage counts only 30 real lessons so milestones do not inflate the denominator. Changing cases, proposals, or nano artifacts that would invalidate downstream evidence fails closed. Review and schedule updates are computed on a cloned next-progress object and assigned only after validation succeeds.

## Privacy

Notes remain plain textarea text, never rendered as HTML. Static analysis and tests assert no unexpected external requests; lesson HTML is passed through a conservative allowlist. See [Assessment and Capstone](assessment-capstone.md), [PWA and Offline](pwa-offline.md), and [Validation and Release Gates](validation-release-gates.md).

Last updated: 2027-01-01 | Sources: README.md, docs/IMPLEMENTATION.md, js/progress.js, js/evidence-dates.js, js/evidence-text.js, js/review.js, js/navigation.js, js/study-tools.js
