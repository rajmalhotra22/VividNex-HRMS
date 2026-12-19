# Feature checklist

Code and tests were inspected in this workspace. Browser means an automated navigation check with synthetic accounts. No complete manual role matrix or production validation has been performed. See [test report](../TEST_REPORT.md) for the actual test scope and [roadmap](../DEVELOPMENT_ROADMAP.md) for the full acceptance requirements.

| Area | Backend and frontend | Integration and automated checks | Manual review, configuration or gaps |
|---|---|---|---|
| Core directory and tasks | Employee and department APIs, team filters, task board and status | Manager filter and navigation | Verify permission changes during transfers |
| Recruitment, performance, learning | Existing ATS, reviews and course pages | Rules, offer conversion with a transaction retry, browser navigation | Full interview, review and grading flows |
| Onboarding and exit | Checklists, evidence, clearances, handover | Storage, role checks, synthetic options | Bank key, notice policy and end-to-end closure |
| 61 Documents | Protected library, policy controls, previews, versioning, hold/release and correction decisions | Original/replacement download, history-key redaction, role denials, hold/release and archive checks passed in isolated API | Full hardware/private-storage and manual role review remain |
| 62 Notifications | SSE, history, opt-in, preview templates | Duplicate suppression and repeated scans | Brevo tested with a mock. Live sender and mailbox checks pending |
| 63 Reports | Saved options, grouped counts, charts, exports | Cohort, survey, role, suppression and XLSX tests | Spreadsheet interoperability and performance |
| 64 Helpdesk | Scoped cases, HR notes, FAQ, SLA | Confidential notes and ownership | Escalation policies, attachment lifecycle |
| 65 Claims | Drafts, paise, reviews, reconciliation | Draft and receipt access, staged approval and payroll reservation | Configure finance IDs, reimbursement reconciliation |
| 66 Rosters | Templates, rotations, swaps and change requests | Overnight, duplicate, concurrent leave and swap tests | Multi-week roster edits |
| 67 Community | Surveys, recognition approvals, celebrations and events | Duplicate and threshold tests | Anonymity and moderation review |
| 68 Assets | Shared allocations, files, availability, QR and repair | Assignment conflict and private invoice access | Exit handover and full inventory lifecycle |
| 69 Organization | Versioned reporting links and tree | Cycle, scope, fit and SVG tests | Concurrent edits and department changes |
| 70 Calendar | Date views, holidays, personal schedule, JSON and ICS | Closure and working date checks | Mixed-region teams and alert delivery |
| 71 Accounts | Login, TOTP, optional CAPTCHA, renewal, reset and session logout | One-use codes, renewal, reset and revocation | Live email, authenticator device and recovery review |
| 72 Time | Paired time import, work modes, corrections, activity tiles | Transactional overnight approval | Vendor mapping and field consent |
| 73 Payroll and leave | Bulk drafts, half days, configurable types, accrual, leave ledger and deduction worksheet | Paise arithmetic and independent approval | Policy review and mixed jurisdictions |
| 74 VividAI | FAQ, scoped queries, confirmed forms | Personal lookup | Optional AI routing needs credentials and evaluation |
| 75 Parsing | Local PDF and DOCX review in candidate form | PDF smoke, DOCX API and field tests | Scanned layouts, DOCX variants and external AI deferred |
| 76 Workflows | Suggestions and confirmed reminders | Training suggestions, permissions and competing reviewers | Scan scalability and provider integration |
| 77 Trends | Headcount, manager changes, survey participation, skill benchmarks, rolling forecasts | Missing data and backtest tests | Promotion history, incomplete assessment history and uncertainty |
| 78 Privacy | Optional activity signatures and HR requests | Redaction and protected access | Formal privacy review, retention and durable logs |
| 79 PWA | Manifest, offline fallback, calendar file, API alias | Versioned profile, offline navigation and cache allowlist | Native application and provider sync unavailable |
| 80 Shared design | Theme, role search, drawer, groups and boundaries | 101 desktop, tablet and mobile role and module visits | Visual, screen-reader and keyboard matrix |
| 81 QA | Unit tests, static checks, isolated API and browser suite | See test report | Load testing, full forms and race coverage |
| 82 Preparation | Environment validation, health, shutdown, Compose and CI | Config tests, YAML parsing, health, npm audits | No container execution, hosted CI or deployment |
| 83 Documentation | Guides, generated references, scripts and slides | Link and count checks | Formal request and response schemas remain partial |

## Native application plan

Keep the PWA as the browser delivery option. A future native pilot needs a separate threat review, device-bound credential storage, revocation, notification consent, versioned endpoint contracts and platform accessibility testing. Validate payroll PDF handling and explicit offline opt-in before storing any private content on a device.

## Outstanding implementation checklist from source inspection

- [ ] 62 Verify Brevo sender authentication, receipt of fragment links and opt-in alerts through an approved synthetic mailbox.
- [ ] 63 Add owner-only deletion for saved configurations and verify aggregate exports against large cohorts.
- [ ] 64–66 Check escalation settings, receipt and claim lifecycle, mixed-shift approvals and bulk scheduling.
- [ ] 67–70 Review moderation, handover, concurrent chart edits and regional calendar exports. Remove the legacy ICS truncation.
- [ ] 71–73 Verify provider login, device mapping, payroll reconciliation and jurisdiction restrictions.
- [ ] 74–76 Expand personal assistant intents, evidence-linked skill extraction and approval coverage. Keep external classification separate from rules.
- [ ] 77 Add department attrition history and estimates, workload and training demand definitions and forecast quality indicators.
- [ ] 78–79 Complete retention controls, provider adapters, consent, integration configuration and error handling.
- [ ] 80–81 Check shared keyboard states, labels, responsive data views and exercise 100, 1000 and larger synthetic cohorts.
- [ ] 82–83 Separate Docker checks, update setup instructions, status matrix and API references.
