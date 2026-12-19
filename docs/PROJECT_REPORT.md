# VividNex HRMS project report

## Purpose and audience

VividNex brings everyday HR tasks, joining formalities, learning, performance and exit coordination into a shared employee portal. The training objective is to demonstrate role-aware software that can handle private data, staged approvals and exceptions. The main users are employees, department managers, HR and administrators.

## Problem and scope

A leave request touches a balance, a reporting relationship and attendance. An exit may involve returned equipment, unresolved tasks and confidential files. Maintaining each screen independently can produce inconsistent decisions. This project pairs a shared identity and department directory with domain-specific records and histories. It keeps salary changes, account deactivation, reimbursement entries and application decisions under human control.

## Design and implementation

The browser uses a Vite SPA, Tailwind utility classes and dynamic imports. A common navigation definition controls sidebar groups and search. The API uses Express middleware and Mongoose. Data is returned as scoped JSON or private file responses. Daily work uses India-local dates, with explicit timestamps for cross-midnight shifts. The documents module illustrates a local provider shared with onboarding. The notification center combines persisted inbox records, reminder scans and authenticated refresh signals.

For a concrete workflow, an employee enters an expense in integer paise, uploads evidence and submits the draft. A department manager reviews the claim. A configured finance reviewer and HR or Admin complete approval. Recording a completed reimbursement requires a reference. Unique indexes protect recorded reimbursements. Payment execution and automated financial decisions remain outside the system. Current links to paid payroll months are reconciliation references.

## Validation method

The continuation began by reading the existing handoff and inspecting source and running the interrupted document checks. Each major increment was followed by backend tests, lint and production compilation. A second layer created short-lived synthetic accounts and exercised API calls on a disposable replica set. Playwright visited role-visible modules, checked for rendering failures and inspected the offline cache. See [test evidence](../TEST_REPORT.md) for exact scope.

## Findings

Static checks alone missed two onboarding runtime references and a survey state mismatch. Disposable integration tests caught the first-response failure, and Chrome caught the onboarding options failure. The subsequent backend scan also exposed an undefined probation manager helper. All were corrected. Per-user access and transition tests are especially valuable because the same component is reachable from several roles.

A dependency review identified driver and file-watcher advisories. The backend package versions were updated and locked. Browser navigation and replica-set checks were repeated with the new database library. Environment and container recipes were prepared locally. No real employees or private uploads were used for testing.

## Limitations and next milestones

This is a training implementation. The [feature checklist](FEATURES.md) separates code coverage from outstanding requirements. Open operational work includes provider verification, mixed-jurisdiction policy review, retention decisions and backup rehearsal. Closed payroll journals are available for external reconciliation. The API exports reviewed figures without posting to a ledger. The PWA offers a safe offline page. Native applications and direct third-party sync require separate work.

## Evaluation plan

Measure authorization test coverage by role, duplicate action rejection, recovery success in an isolated mail transport, response times at representative synthetic volumes, keyboard accessibility and the rate of incomplete workflows. Define acceptance thresholds with the project owner. No measured business savings, model accuracy beyond displayed historical errors or compliance certification is claimed.

## Additional findings

The isolated volume run compared 100, 1,000 and 5,000 synthetic employees. Grouped XLSX counts agreed with the API at every size. Dashboard statistics now use one grouping pass. A 251-claim sample demonstrated that pagination and exported totals must be tested separately. Each file download reuses the employee scope of the list. See [validation evidence](../TEST_REPORT.md) for limitations.
