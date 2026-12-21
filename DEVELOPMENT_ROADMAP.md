# VividNex HRMS Development Roadmap

**Updated:** 2026-12-19
**Workspace:** Existing JavaScript MERN application (`frontend/`, `backend/`)  
**Current phase** — Step 61 validation passed. Steps 62–83 have partial implementations. See [feature checklist](docs/FEATURES.md) and [test report](TEST_REPORT.md).
**Rule:** A phase is not marked Verified until its applicable automated checks pass. External credentials, live-data tests, and untested interactions remain explicitly identified.

## Baseline Inspection (before the Step 82 dependency upgrade)

- Read `PROJECT_PROGRESS.md`, both package manifests, backend routes/models/controllers, auth middleware, server registration, frontend pages/components/services, dashboard navigation, and sidebar.
- Existing project uses JavaScript, Vite/React, Express 5, Mongoose 8, JWT cookies, and `node --test`.
- Existing implemented modules include Authentication, Employees, Departments, Attendance, Leave, Payroll, Tasks, Recruitment, Performance, Learning, Onboarding, and Offboarding. Several requested advanced features and whole modules are still incomplete.
- Step 60 Offboarding is implemented and its focused tests, existing backend suite, frontend lint/build, syntax checks, and route loading passed in the prior verification. Live MongoDB, browser, and role-account integration remain untested.
- No environment secret values, private uploaded documents, or live employee records were inspected or modified.

## Follow-up checks

**19 December 2026** — Steps 62, 71 and 81–83 now include local Brevo API simulation, OTP and account lifecycle regression tests, transaction retry checks, isolated production startup and a [Render deployment handoff](FINAL_DEPLOYMENT_REPORT.md). Live provider delivery, persistent hosting, backup recovery and the public SPA correction remain open.

**Step 62/67/68/69** — Added inbox restore, event withdrawal, duplicate registration denial and asset eligibility checks. Verified allocation, acknowledgement, transfer, return, maintenance, request, approval and reallocation. Removed duplicate matching subtrees from organization search. Eight Chrome visits passed. Backend 100/100, frontend lint and build passed.

**Step 66/70/72** — Regional holidays can optionally target selected current department members. Connected leave, attendance, corrections, notice periods, reminders, assistant, calendar and rotations. Verified mixed-team 9-shift rotation, hidden IDs, targeted conflicts, ICS exclusion and eight browser visits. Backend 100/100, frontend lint and build passed.

**Step 65/67/68** — Replaced recent-only claim, inventory and community lists with 25-row searchable pages. Streamed full authorized CSV exports. Verified 251 drafts across 11 pages, cross-owner exclusion, status totals, inventory permissions and six Chrome visits. Backend 100/100, frontend lint and build passed.

**Step 74/75** — Provider abstraction supports optional AI spelling suggestions from allowlisted job skill names only. No resume is transmitted. Local evidence, missing term, fallback and mock provider tests and four Chrome visits passed. Backend 99/99, frontend lint and build passed.

**Step 64/74/76** — Added article archiving, urgent escalation deadlines, live leave type and portion choices, ticket categories, queue status filters and batched proposal writes. Tested ticket lifecycle including reopen, closure and single rating, duplicate scans and five Chrome visits. Backend 98/98, frontend lint and build passed.

**Step 63/78/80/81** — Added signed export format records, independent privacy queue pages, bidirectional report sorting, loading states and touch targets. Grouped XLSX totals at all three cohort sizes, isolated API checks and all 49 Chrome visits passed. Backend 98/98, frontend lint and build passed.

**Step 73/79** — HR and Admin can export a balanced monthly payroll journal in paise. Verified exclusion of drafts, manager denial, reimbursement separation and four browser visits. No ERP posting or transfer. Backend 98/98, frontend lint and build passed.

**Step 79** — Added opt-in DigiLocker issued title and issuer lookup with session-bound PKCE, and Admin DocuSign status lookup. Mock tests and four browser visits passed. Partner consent, permissions and real contracts remain unverified. Backend 97/97, frontend lint and build passed.

**Step 71/79** — Added disabled-by-default OpenID Connect sign-in with PKCE and exact issuer and subject mapping. Corrected a React setter name flagged by lint. Verified mapping rejection, disabled routes, existing login and four browser visits. Live tenant callback remains unverified. Backend 95/95, frontend lint and build passed.

**Step 72/79** — Added private Azure Blob document library option with preserved local key reads, paired CSV import and a single eligibility query per time batch. Mock blob round trip, invalid files, CSV parsing, isolated API and six Chrome visits passed. Backend 94/94, frontend lint and build passed.

**Step 70/79** — Implemented explicit Admin publication of company holidays to Google Calendar, Outlook and signed webhooks. Added duplicate attempt protection and removed ICS truncation. Mock providers, disabled route, role checks and six browser visits passed. External accounts untested. Backend 92/92, frontend lint and build passed.

**Step 77** — Implemented department attrition rates and gated forecasts with rolling backtest errors. Added workload and training proxy definitions. Verified 50 percent cohort, suppression, manager denial and three browser visits. Backend 90/90, frontend lint and build passed.

**Step 74/75** — Added employee-scoped roster and claim queries, effective policy content matching, multiline skill capture and job-term excerpts. Synthetic API and six Chrome visits passed. External classification remains optional. Backend 89/89, frontend lint and build passed.

**Step 62/63/81** — Added production-only SMTP with separate consent and mocked dispatch, owner-only saved report deletion and single-pass dashboard counts. Directory, role, stats and grouped report checks passed at 100, 1000 and 5000 synthetic employees. Five targeted browser visits passed. No external delivery. Backend 88/88, frontend lint and build passed.

**Step 66/81** — Two reviewers approved opposite sides of a single swap concurrently. One succeeded and the other was denied. Both shifts and cleared links were verified. Isolated API checks and four Chrome visits passed. Backend 86/86, frontend lint and build passed.

**Step 62/83** — Account action links now work in plain text and HTML previews. No delivery enabled. Verified synthetic APIs and four Settings and Dashboard visits. See FINAL_PROJECT_STATUS.md for outstanding work. Backend 86/86, frontend lint and build passed.

**Step 76/81** — Muted reminders show Skipped when no inbox record exists. Corrected a duplicate test import. Synthetic workflow checks and 49 Chrome visits passed, including benchmark selection and empty results. Backend 85/85, frontend lint and build passed.

**Step 77** — Validated the skills gap trend with an explicit benchmark, a five-person minimum and no individual output or projection. Isolated API suite and 49 Chrome visits passed. Backend 85/85, frontend lint and build passed.

**Step 76/78** — Added onboarding course gap suggestions from published mandatory assignments with no automatic enrollment. Concurrent reviews allowed one winner. Tightened manager claim and receipt access after transfers. Verified through isolated API plus Workflows and Expenses browser visits. Backend 85/85, frontend lint and build passed.

**Step 62/81** — Connected memory-only activation previews after employee creation, conversion and link regeneration. Verified authorization, old link invalidation, replay denial and competing roster and leave approvals. Chrome visited Settings, Rosters and Leave on both widths. Backend 85/85, frontend lint and build passed.

**Step 73/81** — Verified simultaneous leave cap enforcement, concurrent policy and custom-type edits, and rollback of a stale claim reservation. Fixed policy field overwrite risk. Payroll and Leave passed in both Chrome layouts. The preceding latest full run passed 49 visits. Backend 85/85, frontend lint and build passed.

**Step 73** — Added an HR-only jurisdiction and reference per department and month. Review and Excel export use recorded locked or paid PF, ESI, TDS and professional tax only. Corrected a JSX syntax error. Verified manager denial, unlocked exclusion and exact INR amounts. Payroll and Leave passed at both widths. Backend 85/85, frontend lint and build passed.

**Step 73** — Added configurable extra leave types, completed-month accrual, capped carry-forward and encashment entries with transaction locks and unique HR references. Existing limits stay in effect without rules. Verified calculations, duplicate denial, isolated API and five authorized Chrome visits. Backend 85/85, frontend lint and build passed.

**Step 71** — Added optional OTPAuth enrollment, encrypted TOTP secrets, four single-use recovery codes, replay protection and configurable password renewal. Synthetic API and Settings browser checks passed at both widths. Backend npm audit reported zero. No active secrets modified. 376 API operations documented. Backend 84/84, frontend lint and build passed.

**Step 83** — Updated training and operations guidance, generated 374 API operations and 79 model references and added automated link, interview, slide and OpenAPI path checks. Passed all documentation checks, isolated API and four Dashboard and Settings Chrome visits. Full schema coverage is still open. Backend 84/84, frontend lint and build passed.

**Step 82** — Compose now forwards optional flags. Added font support for login images, configuration validation and CI YAML checks. Local configuration checks, isolated API and Settings and Privacy in Chrome passed. Docker unavailable and hosted CI unexecuted. Backend 84/84, frontend lint and build passed.

**Step 81** — Full browser rerun passed all 49 visits after distinguishing two roster date labels. Added roster date selection, helpdesk search, XLSX contents, SVG downloads, focus trap, offline page and login image validation. Static scan covered 157 backend source files. Backend 84/84, frontend lint and build passed.

**Step 80** — Closed mobile navigation is inert. Open drawers contain keyboard focus, lock scrolling, close on Escape and restore focus. Chrome verified keyboard behavior and six Dashboard, Settings and Documents visits across desktop and mobile. Backend 84/84, frontend lint and build passed.

**Step 79** — Added browser install prompt handling, fallback guidance and Admin-only provider status. Chrome checked both Settings layouts, offline navigation, cache allowlist and absence of employee text offline. External providers remain disconnected. Backend 84/84, frontend lint and build passed.

**Step 78** — Added optional HMAC verification for new activity metadata, with unsigned and mismatch labels. Verified synthetic signed log scope, tamper checks, signature omission and desktop and mobile Privacy. Existing records and secrets unchanged. This cannot detect deleted records. Backend 84/84, frontend lint and build passed.

**Step 77** — Added reconstructed month-end headcount with history quality checks, distinct reporting manager changes and aggregate survey participation. Verified 12 synthetic months, suppression and employee denial. Chrome Trends and authorized Dashboard visits passed. Backend 83/83, frontend lint and build passed.

**Step 76** — Added workflow pagination, leave balance context, conflict-free interview time suggestions and explicit interrupted-reminder recovery after ten minutes. Tested live lease refusal and recovery without sending. Chrome Workflows and authorized Dashboard visits passed. Large scans still need load tests. Backend 83/83, frontend lint and build passed.

**Step 75** — Added bounded source excerpts for projects, certifications, experience, timelines and summaries. Verified synthetic DOCX through HR API and denial to employees. Recruitment and Dashboard passed at both browser widths. Backend 82/82, frontend lint and build passed.

**Step 74** — VividAI refreshes policy answers on read using the assigned version and effective date. New chats avoid persisting policy excerpts. Added text-only bold and bullets and accurate expired document labels. Verified withdrawal, version isolation and browser rendering on both layouts. Backend 82/82, frontend lint and build passed.

**Step 73** — Added single-date morning or afternoon leave, approval-time balance checks and attendance handling without reserving a full day. Synthetic two-stage review, half-day deduction and cancellation passed. Chrome loaded Leave and Attendance on desktop and mobile. Backend 82/82, frontend lint and build passed.

**Step 73** — Added all-or-nothing template payroll batches for up to 100 selected employees, review locks, prior and revised component audit snapshots and stale edit detection. Synthetic tests covered manager denial, duplicate conflicts, amounts and revision history. Desktop and mobile Payroll visits passed. Backend 82/82, frontend lint and build passed.

**Step 72** — Added disabled-by-default ATTENDANCE_IMPORT for normalized paired times. HR uploads queue independent corrections. Tested disabled and unauthorized denial, unknown fields, duplicates, importer denial and separate approval. Updated monthly totals and verified Attendance in both Chrome layouts. Backend 82/82, frontend lint and build passed.

**Step 71** — Added optional LOGIN_CAPTCHA using single-use three-minute challenges. Fixed the test helper assuming rejected logins set cookies. Verified challenge rejection, success, replay denial, image refresh and Settings in Chrome at both widths. Disabled by default. MFA and password expiry remain open. Backend 82/82, frontend lint and build passed.

**Step 70** — HR may specify region and eligible department for a regional closure. Other regional entries stay informational. Added scheduled-shift counts and alerts. Isolated calendar, ICS and conflict tests and Chrome Calendar and Rosters visits passed on both widths. Backend 82/82, frontend lint and build passed.

**Step 69** — Added pointer panning, fit, accessible scrolling and SVG export of expanded chart nodes. Chrome at both widths clicked Fit and inspected downloaded SVG for expected names and absence of image, script or email data. API suite passed. Backend 82/82, frontend lint and build passed.

**Step 68** — Added HR-only inventory photos, invoices and maintenance attachments via private storage. Tested upload, metadata allowlist, employee denial and HR retrieval. Assets and Onboarding loaded in Chrome at both widths. References now include 371 operations and 78 models. Backend 82/82, frontend lint and build passed.

**Step 67** — Added non-cash reward nominations, independent HR approval, decline and publishing controls. Synthetic tests covered self-nomination, hidden pending posts, independent approval and replay. Desktop and mobile Engagement visits passed. Backend 82/82, frontend lint and build passed.

**Step 66** — Added mutual conflict checks for overnight assignments and approved leave, serialized assignment edits with leave approval, tested exact midnight and manager access after a transfer. Isolated API suite and Chrome visits to Rosters, Leave and Attendance passed at desktop and mobile widths. Backend 82/82, frontend lint and build passed.

**Step 65** — Added versioned draft edits, up to nine extra private receipts and approved claim reservations against unlocked payroll. Isolated tests passed for stale edits, attachment privacy, duplicate linking, release and independent locks. All 49 Chrome visits passed. Payment recording was excluded from integration tests. Backend 81/81, frontend lint and build passed.

**Step 64** — Replaced the 200-ticket cutoff with scoped server search and 25-ticket pages. Status and priority filters and overall resolution and overdue figures cover every matching case. Tested 26 synthetic tickets, escaped search text, cross-owner denial and 49 Chrome module visits. Backend 81/81, frontend lint and build passed.

**Step 63** — Added scoped cohort attrition and closed-survey reports. Verified 50 percent attrition for five departures from ten, manager denial, minimum groups, survey aggregation and the report form in Chrome. All 49 module visits passed. Backend 81/81, frontend lint and build passed.

**Step 62** — Worker checks the persisted cursor immediately at startup. One two-day-old update recovered exactly once over two runs after a simulated 72-hour outage. All 21 mail headings tested in memory. Isolated API and 49 Chrome module visits passed. Backend 81/81, frontend lint and build passed.

**Step 67/70** — Shared consent-based birthdays and anniversaries between Community and Calendar. Synthetic opt-in and withdrawal, leap dates and no birth year exposure passed. Browser checks passed on the preceding build for 27 desktop and 22 mobile modules. Backend 80/80, frontend lint and build passed.

**Step 61–62** — Verified document replacement and hidden storage keys, manager archive denial, compliance before and after HR archival, plus two SSE connections and live refresh events. Generated references now cover 369 operations. Backend 79/79, frontend lint and build passed.

**Step 66** — Added atomic department and ID rotations with configurable weekly days off and holiday exclusions. A same-day swap requires consent and independent review. Synthetic tests passed for duplicate refusal, permissions and exchanged shifts. QA disconnected without the activity write warning. Backend 79/79, frontend lint and build passed.

**Step 78** — Added a pending activity write drain to graceful server and QA shutdown to avoid disconnecting MongoDB during a log write. Backend 78/78, frontend lint and build passed.

**Step 63** — Added MongoDB grouping, annual leave balance and utilization by department, native XLSX and export error feedback. Verified numeric and inline text cells and synthetic manager suppression. The API run logged an activity write at shutdown, pending cleanup. Backend 78/78, frontend lint and build passed.

## Phase Status

Status values: **Not Started**, **In Progress**, **Implemented**, **Verified**, **Configuration Required**, **Blocked**, **Failed**.

| Step | Phase | Status | Current evidence / exit condition |
|---|---|---|---|
| 60 | Employee Offboarding | **Implemented** | Backend/frontend code, routes, focused tests and navigation exist. Automated checks passed; live transaction and browser workflows remain untested. |
| 61 | Centralized Document Management | **Verified** | Validated 20 document routes, original and replacement downloads, HR/Admin hold/release, HR/Employee correction decisions, archive protection, role denials, hidden storage keys and bounded access/hold/verification history. Targeted document tests and isolated replica-set API suite passed; Docker and hardware review remain separate. |
| 62 | Real-Time Notifications and Email | **In Progress** | Implemented the protected inbox, SSE bell, category preferences, memory-only Nodemailer templates, browser opt-in and unique event keys. Existing module changes poll at 30 seconds with hourly deadline checks and an initial one hour lookback, later extended with a saved checkpoint. 57 tests, lint and build passed. Remaining work includes end-to-end delivery tests, activation-link preview and remaining integrations. |
| 63 | Advanced Reports and People Analytics | **In Progress** | Added 16 metric definitions, scoped grouping, five-person suppression, presets, charts and PDF, CSV and Excel export (now XLSX). Fixed initial no-control-regex lint failure with Unicode category matching. npm registry access required sandbox approval for packages. 59 tests, lint and build passed. Remaining work includes query load and print pagination checks. |
| 64 | HR Helpdesk and Ticketing | **In Progress** | Added scoped ticket and FAQ APIs, private files and notes, HR assignment, status history, resolution, ratings and configurable SLA display. 60 tests, lint and build passed. Remaining work includes escalation policy configuration and attachment lifecycle checks. |
| 65 | Expense and Travel Management | **In Progress** | Added INR claims, category limits, private evidence, manager and configured HR finance approvals, duplicate flags, unique reimbursement references and optional paid payroll links. Configure FINANCE_REVIEWERS. 61 tests, lint and build passed. Remaining work includes review of historical duplicates and reconciliation at recorded settlement. |
| 66 | Shift and Roster Management | **In Progress** | Added IST templates and daily assignments, 7 and 31 day views, drag moves, requested template changes, unique minute reservations, roster-linked check-in, late and checkout calculations. 62 tests, lint and build passed. Remaining work includes parallel approval race tests and help for rescheduling shifts. |
| 67 | Employee Engagement | **In Progress** | Implemented announcements and notices, kudos, badges, events, opt-in celebrations, moderated suggestions and score-only surveys. Individual scores are never stored. Closed survey results require five responses. 63 tests, lint and build passed. Remaining work includes anonymity review and longitudinal response quality. |
| 68 | Complete Asset Management | **In Progress** | Extended AssetAllocation with inventory states, unique guarded assignment and transfer, requests, repair notes, QR downloads, warranty highlighting and export. 64 tests, lint and build passed. Remaining work includes warranty delivery testing and clearance transfer review. |
| 69 | Interactive Organization Chart | **In Progress** | Added explicit versioned reporting graph, cycle prevention, scoped photos, heads, navigation, search, zoom and CSV. Restricted manager employee and department queries. Fixed string-date filtering for leave reports. 65 tests, lint and build passed. Remaining work includes department change integration and concurrent edits. |
| 70 | Holiday and Company Calendar | **In Progress** | Implemented HR calendar administration, JSON import and export, personal schedule aggregation and holiday-aware leave, attendance and new notice snapshots. No official dates seeded. 66 tests, lint and build passed. Remaining work includes mixed-region department eligibility and holiday delivery tests. |
| 71 | Advanced Authentication | **In Progress** | Added employee ID or email login, active-account checks, recent sign-ins in Settings, throttled recovery, digested 15-minute reset tokens and atomic password/session invalidation. Retained one-session JWT cookies. 67 tests, lint and build passed. Remaining work includes real delivery provider and approval, operator key backup and real-device verification. Preview links are discarded and cannot deliver self-service email. |
| 72 | Advanced Attendance Management | **In Progress** | Added work modes, monthly activity tiles, missed punch requests, transactional manager or HR decisions with original record snapshots, overnight and conflict validation. 68 tests, lint and build passed. Remaining work includes vendor-specific device mapping, concurrency tests and field consent. |
| 73 | Advanced Payroll and Leave Management | **In Progress** | Connected configured calendar to leave form, annual limits, salary templates, arrears, overtime, professional tax, PDF statements and independent review locks on newly generated payroll. Existing legacy entries retain prior behavior. 69 tests, lint and build passed. Remaining work includes concurrent policy change tests, mixed jurisdictions and operator review. |
| 74 | AI HR Chat Assistant | **In Progress** | Connected VividAI to scoped lookups, active policy excerpts, memory-limited conversation display, confirmed ticket and leave forms, keyword-only optional model routing and explicit non-AI fallback. Fixed undefined policy variable in onboarding. 71 tests, lint and build passed. Remaining work includes streaming, chat retention review and configured provider testing. |
| 75 | AI Resume Parsing | **In Progress** | Added local worker-based PDF and DOCX extraction, evidence snippets, job term checks, per-field adoption and confirmation. Read synthetic PDF successfully. No automatic ranking or external disclosure. 73 tests, lint and build passed. Remaining work includes complex DOCX fixtures, complex layouts, optional model integration and scanned document support. |
| 76 | Agentic AI Workflows | **In Progress** | Added rule scans, interview conflict detection, review-only suggestions, reminder confirmations, deduplication, history, cancellation and retry on failure. 74 tests, lint and build passed. Remaining work includes load tests, training suggestions and parallel confirmation checks. |
| 77 | Predictive People Analytics | **In Progress** | Added aggregate monthly count baselines with 12 consecutive five-person groups, three-month mean and rolling absolute error. Serialized workflow confirmation before reminder execution. 75 tests, lint and build passed. Remaining work includes durable snapshots, promotion history and skills trends, data completeness and interval calibration. |
| 78 | Security, Privacy and Audit Management | **In Progress** | Added protected activity UI, template-only route metadata, personal and admin scope, export event recording, origin guard, privacy requests and docs/PRIVACY.md. Anonymous submissions are excluded from activity. 76 tests, lint and build passed. Remaining work includes full RBAC and retention review, tamper-resistant audit storage, legal review, ongoing dependency checks and legacy client exports. |
| 79 | Mobile App and Integrations | **In Progress** | Added production PWA manifest, generated logo icons, static offline page, bottom shortcuts, versioned API alias, ICS downloads and admin integration status. Only offline.html enters Cache Storage. 77 tests, lint and build passed. Remaining work includes provider-specific calendar sync, SSO, payroll, signing, cloud storage and webhook adapters, device installation verification and OpenAPI detail. |
| 80 | Premium UI and UX Refinement | **In Progress** | Shared navigation now powers role-scoped search and grouped collapsible menus. Added keyboard shortcuts, module error boundary, lighter layouts, compact login and welcome styling, dark theme, print and reduced motion rules. 77 tests, lint and build passed. Remaining work includes module-specific refinement, modal focus handling, visual and accessibility review across device sizes. |
| 81 | Complete Project Testing and Bug Fixing | **In Progress** | Disposable replica-set API tests and 49 Playwright module visits passed. Fixed survey first response, onboarding options and probation scope, mobile assistant overlap and draft privacy. Added notification checkpoint, holiday, warranty and SLA scans. Repeated scans deduplicate. See TEST_REPORT.md. 77 tests, lint and build passed. Remaining work includes full mutation and accessibility matrix, exhaustive concurrency, browser form, device, dependency and load tests. |
| 82 | Deployment Preparation | **In Progress** | Added environment validation, liveness, readiness, shutdown, container and CI recipes plus deployment and recovery guide. Both npm audits reported zero after updating to Mongoose 9.13.6 and pinning nodemon 3.1.11. Isolated API and browser rerun passed. Replaced deprecated new options with returnDocument. 78 tests, lint and build passed. Remaining work includes Docker and CI execution, deployment rehearsal and recovery drills. Workspace root lacks Git metadata and frontend is a separate existing repository. |
| 83 | Complete Project Documentation | **In Progress** | Created README, architecture, API and schema catalogue covering 381 operations and 82 models, Hinglish walkthrough, 100 interview questions, demo scripts, report, 20 slides and checklist. 78 tests, lint and build passed. Remaining work includes fully typed API requests and responses and documentation review. |

## Detailed Phase Requirements

The following checklist records the complete scope from the supplied master prompt. A status of Implemented or Verified must not be inferred from this checklist; use the status matrix and `PROJECT_PROGRESS.md`.

### Step 60 — Employee Offboarding
- Resignation/exit drafts and applications; configurable categories; manager/HR reviews and approval history; withdrawal, early release and notice buyout requests; configured notice calculations/countdown and confirmed last working day.
- Knowledge transfer and handover tasks, task reassignment history, department/HR/IT/Finance/Administration clearances, assigned-asset return and condition evidence, consent-based exit interview and confidential feedback.
- Manually prepared and approved full/final settlement, payment recording only (no payment initiation or invented statutory formula), experience/relieving/no-dues documents, reports, alumni, rehire status and confirmed account deactivation preserving employee history.
- Reuse existing User, Payroll, Attendance, Leave, Task, AssetAllocation and Onboarding relationships; enforce role scope and explicit confirmation.

### Step 61 — Centralized Document Management
- Shared employee document library for personal, employment, education, experience, salary, offer/joining/relieving, policy, training, contract and department files; categories/folders, multi-file upload, metadata/tags, PDF/image preview, protected download, replacement/version history, verification/approval/rejection remarks, expiry/expiring alerts, required-document policies/compliance, access history, archival and configurable retention.
- Views: grid/list, recently added, starred, shared, expiring soon, expired, pending verification; storage overview; filter/search/pagination.
- Private storage provider abstraction; validate extension, MIME, file signature, size, ownership and role; use generated storage IDs; never expose storage URLs/paths publicly. HR/Admin, manager, department, employee and sensitive-document access must be checked server-side.

### Step 62 — Notifications and Email
- Persistent notification bell/count/dropdown/center; authenticated real-time transport; mark-one/all read, archive, preferences/categories/history, browser opt-in and reminders.
- Authorized notification events: onboarding/activation, leave, attendance/missed checkout, task/deadline/comment, interviews, payslip availability, reviews, training/course deadlines, document expiry, assets, birthdays/anniversaries, expenses, helpdesk, announcements, holidays, exit clearance.
- Reusable provider-abstracted Nodemailer-compatible service, VividNex HTML templates for welcome/activation/reset/leave/task/interview/training/payroll/document/birthday/anniversary; environment configuration, development preview/test transport, recipient authorization, deduplication and one-time scheduled execution. Do not send real mail in development/tests.

### Step 63 — Reports and People Analytics
- Employee, department, attendance/monthly/late/overtime, leave/balance/utilization, payroll/salary/reimbursement, task, recruitment, performance, training, onboarding/offboarding, asset, headcount/attrition/hiring, workforce, compensation, productivity and engagement reports.
- Date/month/financial-year/department/employee/multi-select filters, sort/page, saved configs, custom builder and print preview; PDF/CSV/Excel exports; branded PDFs; interactive area/stacked/horizontal/donut/line/radar/heatmap/funnel visualizations.
- Use authorized aggregate data; mask salary/private data; suppress small groups; document metric definitions; prevent spreadsheet formula injection.

### Step 64 — HR Helpdesk
- Ticket ID, category/priority/description/attachments, agent assignment/reassignment, employee comments, private HR notes, history, search/filter, resolution, confirmation, reopen and satisfaction rating.
- Open/Assigned/In Progress/Waiting/Resolved/Closed/Reopened lifecycle; configurable SLA timers/escalation/overdue alerts, analytics/average resolution, searchable knowledge base/FAQs/policies; employees can access only their tickets and confidential complaints remain restricted.

### Step 65 — Expense and Travel
- Expense/travel/advance claims; category, date, integer-paise amount/currency, receipts/supporting files, hotel/transport/food/mileage, purpose, cost center, department, approvals, rejection reason, reimbursement history/payment recording.
- Draft/Submitted/Manager Approval/Finance Approval/Approved/Rejected/Reimbursed/Cancelled lifecycle; configured limits, duplicate flags for human review, analytics/downloads; integrate approved reimbursement into authorized payroll workflow without payment initiation or duplicate reimbursements.

### Step 66 — Shifts and Rosters
- Shift types/templates (morning/evening/night/flexible/custom), weekly off/rotations, department and employee assignment, weekly/monthly calendars, drag/drop, swaps/change requests/manager approval/history, overtime/break/grace configuration and conflict detection.
- Asia/Kolkata handling, shifts crossing midnight, attendance integration and optional consent-based field check-in location. No continuous background tracking.

### Step 67 — Employee Engagement
- Announcement/news feed, birthdays/anniversaries/welcome, recognition/kudos/rewards/badges/employee-of-month, events/registration, polls, pulse/satisfaction/eNPS surveys, anonymous feedback, suggestions/approval and engagement analytics.
- Employee visibility preferences, birthday privacy/no birth year exposure without consent, duplicate survey prevention, anonymous-response identity protection and small-group suppression.

### Step 68 — Asset Management
- Reuse AssetAllocation; inventory fields for ID/name/category/brand/model/serial/purchase/vendor/warranty/condition/employee/department/location/image/files.
- Add/edit/archive, assignment/return/transfer, maintenance/repair/history, warranty alerts, employee requests/approval, QR/labels, reports and availability. Available/Assigned/Maintenance/Damaged/Lost/Retired statuses; prevent duplicate simultaneous allocations; integrate onboarding/offboarding.

### Step 69 — Organization Chart
- Actual reporting hierarchy from executive/department heads through managers/teams; employee cards/photos/title/department, search/filter, expand/collapse, zoom/pan/fit, profile preview, export, authorized manager assignment and reporting-history.
- Validate no self-manager or circular hierarchy; do not expose salary/private profile data.

### Step 70 — Holiday and Company Calendar
- Month/week/year calendar for configured company/regional/optional/restricted/department holidays, events, birthdays/anniversaries, training/interviews/meetings/approved leave/task deadlines.
- HR/Admin holiday management and import/export; integrate attendance/leave/shift/offboarding notice calculations; configurable working days; never invent official holiday lists.

### Step 71 — Advanced Authentication
- Review/complete employee-ID and supported email login, secure logout, forgot/reset password, verification/activation, password changes/policy/expiry, remember-me, sessions and user-controlled session logout, login history, rate limits, optional MFA/CAPTCHA, role-protected routes.
- Keep JWT conventions, hashed passwords, protected cookies, no frontend auth secrets/localStorage tokens, single-use expiring reset token, uniform unknown-account recovery response, and no sensitive API leakage.

### Step 72 — Advanced Attendance
- Check-in/out/breaks, working hours, late/early/overtime/half-day, WFH/field, history/month calendar/heatmap/summary, regularization/missed punch, manager/HR corrections with audit, and shift/holiday/leave integration.
- Optional configured biometric-event adapter only; never collect raw biometrics or automatically penalize incomplete attendance.

### Step 73 — Advanced Payroll and Leave
- Configurable salary templates/components (basic/HRA/allowances/bonus/incentive/reimbursements/PF/ESI/TDS/professional tax/LOP/overtime/arrears), salary revision history, monthly/bulk preparation, approval/locking/audit, slips/annual statement/comparison/reports/anomaly review.
- No invented statutory rates or eligibility; require jurisdiction configuration; prepare but never submit statutory filings or transfer money.
- Configurable leave types/accrual/carry-forward/encashment/optional/holiday exclusions/half-days/multi-level approvals/cancellation/history/policy; prevent overlapping approved leave; consistent attendance/payroll integration.

### Step 74 — VividAI HR Assistant
- Natural-language English/Hinglish assistant integrated with floating button/sidebar; policy Q&A, personal leave/attendance/payslip/holiday/task/training/onboarding/document queries, leave drafts, ticket creation/status, conversation history/clear, suggestions, streaming where supported.
- Backend provider abstraction/OpenAI-compatible environment options (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`, `AI_ENABLED`); backend-only credentials; role-scoped retrieval and approved policy citations; minimize external personal data and treat retrieved/uploaded text as untrusted.
- Use predefined functions only; never execute arbitrary code/AI database commands; confirm before writes. Clearly label structured FAQ fallback as non-AI. Responsive chat window/full page/history/copy/markdown/loading/dark mode.

### Step 75 — AI Resume Parsing
- PDF/DOCX extraction; candidate identity/contact/skills/education/experience/certification/project/timeline/summary, job comparison and missing skills with source evidence.
- Deterministic parsing where possible; optional configured AI, HR correction and explicit confirmation before saving. No fabrication, sensitive inferences, automated ranking/shortlisting/rejection or unconfigured external disclosure.

### Step 76 — Controlled Agentic Workflows
- Payroll anomaly review, interview slot/conflict suggestions and invitation drafts, onboarding gaps/reminders/training suggestions, leave-policy/balance/conflict summaries, document-expiry reminders, helpdesk categorization/drafts/escalation.
- Workflow history, action preview/approval queue, human confirmation, retry/error/cancel handling, audit, role access and duplicate prevention; optionally enable low-risk reminders. Never autonomously decide hiring/termination/leave/pay/salary.

### Step 77 — Predictive People Analytics
- Historical headcount, aggregate attrition/hiring/workforce/workload/overtime/engagement/training/skills-gap and internal mobility trends.
- Require sufficient quality history; show forecast period, model description, confidence interval when supported, data quality, accuracy and explainable factors. No fabricated predictions, individual burnout/mental-health/resignation scores, sensitive-attribute predictions or automated employment decisions.

### Step 78 — Security, Privacy and Audit
- Central RBAC/permissions, employee ownership checks, audit/activity/login/session/data-access/export logs, consent, retention, data requests/corrections/archival, privacy settings, field masking, private files and environment validation.
- Secure defaults, existing encryption, HTTPS deployment guidance, no secrets/private content in logs, searchable authorized activity UI and GDPR/CCPA/India DPDP readiness checklist without claiming legal certification.

### Step 79 — PWA and Integrations
- Installable responsive PWA/manifest/icons, mobile login/dashboard/attendance/leave/payslip/tasks/approvals/notifications/profile, bottom nav/sidebar drawer and safe offline fallback. Do not cache authenticated personal data/private documents by default. Clearly distinguish PWA from native Android/iOS.
- Provider adapters for Google/Outlook calendars, email, Workspace/Entra SSO, payroll/ERP/e-signature/DigiLocker/attendance/object storage/webhooks; official APIs only and status marked Configuration Required when unconfigured.
- Versioned authorized API/OpenAPI with validation/pagination/permissions/credential controls and future native-app plan.

### Step 80 — Premium UI/UX
- Original VividNex design system with logo, accessible light/dark palette, spacing/typography/components/forms/modals/confirmations/loading/empty/error/tooltips/breadcrumbs/search/pagination/keyboard access.
- Refine role-aware dashboards, charts, grouped/collapsible authorized sidebar and navbar; login with configured CAPTCHA, remember-me/recovery/security disclaimer; responsive desktop/tablet/mobile. Preserve functionality, avoid copied proprietary layouts, oversized banners, repetitive charts and inert controls.

### Step 81 — Project-wide Quality
- Testing matrix for all modules (auth, people, attendance/leave/payroll/tasks, talent/learning/on/offboarding, documents/notifications/reports/helpdesk/expenses/shifts/engagement/assets/org/calendar/AI/analytics/settings).
- Run lint/build/syntax/unit/API/model/role/relationship/calculation/PDF tests; add Playwright if compatible; synthetic roles and disposable replica-set only.
- Validate layouts/dark mode/forms/loading/errors/search/filter/sort/page/persistence/navigation/permissions; check imports/case, React warnings, promises, API contracts, timezone, N+1, bundle size and duplicate events. Fix findings and create `TEST_REPORT.md`; document tests not performed.

### Step 82 — Deployment Preparation
- No deployment without approval. Prepare production build/environment validation/API URL, backend/CORS/cookies/HTTPS, Atlas config, health/readiness, structured logs, graceful shutdown, errors, dependency config, private storage, backups/restore.
- Appropriate Dockerfile/.dockerignore/compose, `.env.example`, Vercel/Render/Atlas/Docker guide and GitHub Actions lint/build/isolated-test CI. No secrets and no automatic deployment/push.

### Step 83 — Documentation
- Create accurate README, architecture/MVC/request/auth/database/AI/notification docs, API endpoint/role/request/response/error/OpenAPI docs, database collections/fields/relations/indexes/Mermaid ER diagram.
- Create beginner Hinglish project/source/workflow explanation with actual examples; 100 project interview Q&A; manager demo scripts (2/5/10 min); full project report; 20-slide presentation content; feature checklist with backend/frontend/integration/automated/manual/config/limitation status.
- Do not describe unimplemented features as working.

## Execution Order and Dependencies

Phases are executed in numerical order. Shared infrastructure is extracted only when a phase needs it and without breaking existing APIs.

- Step 61 establishes reusable document/file metadata and secure storage interfaces used by Notifications, Reports, Helpdesk, AI retrieval, and deployment.
- Step 62 provides persistence/provider abstractions for later reminders and event notifications.
- Steps 63–70 add domain modules and integrations to existing Dashboard navigation.
- Steps 71–73 strengthen existing Authentication, Attendance, Payroll, and Leave modules.
- Steps 74–77 depend on role-scoped backend capabilities; all model-generated consequential actions remain human-controlled.
- Step 78 reviews and centralizes security/privacy/audit controls across implemented modules.
- Step 79 prepares mobile/PWA and integration surfaces without claiming native-app support.
- Step 80 refines the shared UI after module functionality is in place.
- Step 81 validates the implemented scope; Steps 82–83 prepare deployment and documentation from test evidence.

## Required Operating Constraints

- Preserve existing data and modules; do not run destructive migrations or connect tests to the live database.
- Use synthetic data and temporary files for tests.
- Never send real emails, issue payments, deploy, publish jobs, or push changes without explicit approval.
- Never add credentials to source; update the configuration reference in `docs/PROVIDERS.md` with names and descriptions only.
- Record build/test failures and configuration requirements in `PROJECT_PROGRESS.md`.
