# VividNex HRMS - Project Progress

**Inspection date:** 2026-12-19
**Current scope:** Existing HRMS modules plus Steps 60–83 in [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)
**Database:** MongoDB Atlas database `vividnex_hrms`

## Current status

**19 December hosted demo.** Release `7fb758b` is live on the existing static site and free Singapore API. Direct route and refresh checks passed after the rewrite. Atlas access, the one-time Admin bootstrap, Chrome CAPTCHA and session, synthetic employee creation, pending link regeneration, no-delivery status and private GridFS persistence passed. Production mail remains disabled. [Hosted evidence](FINAL_DEPLOYMENT_REPORT.md) supersedes earlier hosting notes.

**Earlier local review.** [Final deployment report](FINAL_DEPLOYMENT_REPORT.md) records the Brevo migration, invitation and reset flows, employee and recruitment fixes, API, volume, browser and production configuration checks. The first isolated run reproduced an obsolete activation fixture that omitted the OTP. Its replacement now verifies real OTP handling with a simulated mailbox. The configured Atlas database and real recipients were excluded. The review identified the history fallback issue fixed during rollout. The suite reached 107 passing backend tests. Browser coverage includes 101 visits across four roles. Brevo development delivery now accepts only the designated test address.

The interrupted Step 61 validation and fixes are complete. Work through Step 83 is recorded below. These entries reflect the checks at each stage. Later follow-ups supersede earlier gaps. See [current coverage](docs/FEATURES.md), [test evidence](TEST_REPORT.md) and [handoff](NEXT_ACTIONS.md). The database named above was excluded from automated checks. Local packages now use Mongoose 9.13.6.

## Follow-up checks

**Document validation — 18 December 2026:** Completed the interrupted document validation point. Original and replacement versions now use the authorized download path; history metadata excludes storage keys and includes document identity; hold/release has bounded audit history and error handling; verification and access audit arrays are bounded. Isolated synthetic API coverage passed HR hold/release, Employee original download, cross-owner denial and Manager history denial. Targeted document tests 12/12 passed, and the disposable MongoDB replica-set suite passed. Docker remains unavailable.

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

## Validation log

The following entries supersede the original inspection and historical snapshots below. Integration with real employee data is excluded.

**Step 61 — Centralized Document Management** (Implemented). Validated 20 document routes. Closed stale sharing and sensitive category gaps, reset verification on owner edits, guarded concurrent versions, corrected upload choices and initialized indexes. Backend 55/55, syntax and route imports, frontend lint and production build passed using isolated checks. Synthetic API and navigation checks subsequently passed at Step 81. Full role and archive matrix remains open.

**Step 62 — Real-Time Notifications and Email** (In Progress). Implemented the protected inbox, SSE bell, category preferences, memory-only Nodemailer templates, browser opt-in and unique event keys. Existing module changes poll at 30 seconds with hourly deadline checks and an initial one hour lookback, later extended with a saved checkpoint. Backend 57/57, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes end-to-end delivery tests, activation-link preview and remaining integrations.

**Step 63 — Advanced Reports and People Analytics** (In Progress). Added 16 metric definitions, scoped grouping, five-person suppression, presets, charts and PDF, CSV and Excel export (now XLSX). Fixed initial no-control-regex lint failure with Unicode category matching. npm registry access required sandbox approval for packages. Backend 59/59, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes query load and print pagination checks.

**Step 64 — HR Helpdesk and Ticketing** (In Progress). Added scoped ticket and FAQ APIs, private files and notes, HR assignment, status history, resolution, ratings and configurable SLA display. Backend 60/60, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes escalation policy configuration and attachment lifecycle checks.

**Step 65 — Expense and Travel Management** (In Progress). Added INR claims, category limits, private evidence, manager and configured HR finance approvals, duplicate flags, unique reimbursement references and optional paid payroll links. Configure FINANCE_REVIEWERS. Backend 61/61, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes review of historical duplicates and reconciliation at recorded settlement.

**Step 66 — Shift and Roster Management** (In Progress). Added IST templates and daily assignments, 7 and 31 day views, drag moves, requested template changes, unique minute reservations, roster-linked check-in, late and checkout calculations. Backend 62/62, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes parallel approval race tests and help for rescheduling shifts.

**Step 67 — Employee Engagement** (In Progress). Implemented announcements and notices, kudos, badges, events, opt-in celebrations, moderated suggestions and score-only surveys. Individual scores are never stored. Closed survey results require five responses. Backend 63/63, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes anonymity review and longitudinal response quality.

**Step 68 — Complete Asset Management** (In Progress). Extended AssetAllocation with inventory states, unique guarded assignment and transfer, requests, repair notes, QR downloads, warranty highlighting and export. Backend 64/64, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes warranty delivery testing and clearance transfer review.

**Step 69 — Interactive Organization Chart** (In Progress). Added explicit versioned reporting graph, cycle prevention, scoped photos, heads, navigation, search, zoom and CSV. Restricted manager employee and department queries. Fixed string-date filtering for leave reports. Backend 65/65, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes department change integration and concurrent edits.

**Step 70 — Holiday and Company Calendar** (In Progress). Implemented HR calendar administration, JSON import and export, personal schedule aggregation and holiday-aware leave, attendance and new notice snapshots. No official dates seeded. Backend 66/66, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes mixed-region department eligibility and holiday delivery tests.

**Step 71 — Advanced Authentication** (In Progress). Added employee ID or email login, active-account checks, recent sign-ins in Settings, throttled recovery, digested 15-minute reset tokens and atomic password/session invalidation. Retained one-session JWT cookies. Backend 67/67, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes real delivery provider and approval, operator key backup and real-device verification. Preview links are discarded and cannot deliver self-service email.

**Step 72 — Advanced Attendance Management** (In Progress). Added work modes, monthly activity tiles, missed punch requests, transactional manager or HR decisions with original record snapshots, overnight and conflict validation. Backend 68/68, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes vendor-specific device mapping, concurrency tests and field consent.

**Step 73 — Advanced Payroll and Leave Management** (In Progress). Connected configured calendar to leave form, annual limits, salary templates, arrears, overtime, professional tax, PDF statements and independent review locks on newly generated payroll. Existing legacy entries retain prior behavior. Backend 69/69, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes concurrent policy change tests, mixed jurisdictions and operator review.

**Step 74 — AI HR Chat Assistant** (In Progress). Connected VividAI to scoped lookups, active policy excerpts, memory-limited conversation display, confirmed ticket and leave forms, keyword-only optional model routing and explicit non-AI fallback. Fixed undefined policy variable in onboarding. Backend 71/71, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes streaming, chat retention review and configured provider testing.

**Step 75 — AI Resume Parsing** (In Progress). Added local worker-based PDF and DOCX extraction, evidence snippets, job term checks, per-field adoption and confirmation. Read synthetic PDF successfully. No automatic ranking or external disclosure. Backend 73/73, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes complex DOCX fixtures, complex layouts, optional model integration and scanned document support.

**Step 76 — Agentic AI Workflows** (In Progress). Added rule scans, interview conflict detection, review-only suggestions, reminder confirmations, deduplication, history, cancellation and retry on failure. Backend 74/74, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes load tests, training suggestions and parallel confirmation checks.

**Step 77 — Predictive People Analytics** (In Progress). Added aggregate monthly count baselines with 12 consecutive five-person groups, three-month mean and rolling absolute error. Serialized workflow confirmation before reminder execution. Backend 75/75, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes durable snapshots, promotion history and skills trends, data completeness and interval calibration.

**Step 78 — Security, Privacy and Audit Management** (In Progress). Added protected activity UI, template-only route metadata, personal and admin scope, export event recording, origin guard, privacy requests and docs/PRIVACY.md. Anonymous submissions are excluded from activity. Backend 76/76, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes full RBAC and retention review, tamper-resistant audit storage, legal review, ongoing dependency checks and legacy client exports.

**Step 79 — Mobile App and Integrations** (In Progress). Added production PWA manifest, generated logo icons, static offline page, bottom shortcuts, versioned API alias, ICS downloads and admin integration status. Only offline.html enters Cache Storage. Backend 77/77, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes provider-specific calendar sync, SSO, payroll, signing, cloud storage and webhook adapters, device installation verification and OpenAPI detail.

**Step 80 — Premium UI and UX Refinement** (In Progress). Shared navigation now powers role-scoped search and grouped collapsible menus. Added keyboard shortcuts, module error boundary, lighter layouts, compact login and welcome styling, dark theme, print and reduced motion rules. Backend 77/77, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes module-specific refinement, modal focus handling, visual and accessibility review across device sizes.

**Step 81 — Complete Project Testing and Bug Fixing** (In Progress). Disposable replica-set API tests and 49 Playwright module visits passed. Fixed survey first response, onboarding options and probation scope, mobile assistant overlap and draft privacy. Added notification checkpoint, holiday, warranty and SLA scans. Repeated scans deduplicate. See TEST_REPORT.md. Backend 77/77, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes full mutation and accessibility matrix, exhaustive concurrency, browser form, device, dependency and load tests.

**Step 82 — Deployment Preparation** (In Progress). Added environment validation, liveness, readiness, shutdown, container and CI recipes plus deployment and recovery guide. Both npm audits reported zero after updating to Mongoose 9.13.6 and pinning nodemon 3.1.11. Isolated API and browser rerun passed. Replaced deprecated new options with returnDocument. Backend 78/78, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes Docker and CI execution, deployment rehearsal and recovery drills. Workspace root lacks Git metadata and frontend is a separate existing repository.

**Step 83 — Complete Project Documentation** (In Progress). Created README, architecture, API and schema catalogue covering 381 operations and 82 models, Hinglish walkthrough, 100 interview questions, demo scripts, report, 20 slides and checklist. Backend 78/78, syntax and route imports, frontend lint and production build passed using isolated checks. Remaining work includes fully typed API requests and responses and documentation review.

## Inspection Summary (historical)

The project is an existing MERN application divided into `frontend/` and `backend/`. The initial inspection covered the source structure, package dependencies, authentication middleware, routes, controllers, Mongoose models, dashboard, sidebar, and module UI/API connections. No existing working module was redesigned or replaced.

### Remaining-Phase Baseline (2026-12-17)
- Read `DEVELOPMENT_ROADMAP.md` and the complete Steps 60–83 requirements supplied for this task.
- Inspected project source structure while excluding dependency/build/private-storage contents and environment files; inspected package manifests, backend server/auth registration, frontend lazy dashboard navigation/sidebar, and onboarding's private, versioned employee document model and storage workflow.
- Step 60 Offboarding already exists with focused tests and prior automated verification; only isolated-database and browser workflows remain untested.
- Current document capability is onboarding-specific (`EmployeeDocument` requires an `Onboarding` record). There is no centralized document library or general documents API/page.
- Baseline modules present: login/activation/session auth; core attendance, leave, payroll, tasks; Recruitment, Performance, Learning, Onboarding, Offboarding. Forgot-password form, Reports, Helpdesk, Notifications and AI are incomplete/placeholders. Advanced authentication, attendance, payroll/leave, asset inventory, UI, testing, deployment and documentation phases remain partially implemented or unverified as recorded in the roadmap.
- No `.env` values, private uploaded documents, or live employee/database records were read or modified. No package was installed and no real external action was performed.

### Step 61 — Centralized Document Management (2026-12-17)

**Status: In Progress (implementation present; final validation rerun pending).**

- Added a centralized employee document library reusing the existing private onboarding file storage and signature validation; new files remain outside public/static paths.
- Implemented private, shared-user, department and company visibility with backend role/ownership checks. Person-specific sensitive employment documents are private; department/company library documents cannot be assigned to an individual. Managers are department-scoped.
- Implemented multi-file upload (up to 10 files, 15 MB/file), metadata, tags/folders, version replacement, PDF/image previews, authenticated downloads, starred/recent/shared/expiring/expired/pending views, list/grid view, search, filters, pagination, verification/rejection remarks and history, access logs, confirmed HR/Admin archiving, storage overview, and retention policy settings. Files are retained; no automatic deletion is performed.
- Added HR-configured document requirements by category and department, employee self-status, and paginated role-scoped compliance summaries. Department rules override company-wide rules.
- Registered the API and lazy-loaded Documents navigation; HR/Admin can configure retention/required-document rules, Managers see department-scoped compliance, and Employees see their own requirements/documents.
- Storage provider: local provider adapter wraps existing `onboardingStorage`; `DOCUMENT_STORAGE_PROVIDER=local` is documented. Future cloud adapters are not implemented/configured.
- **Created:** `backend/models/ManagedDocument.js`, `DocumentRequirement.js`, `DocumentRetentionPolicy.js`; `backend/controllers/documentController.js`; `backend/routes/documentRoutes.js`; `backend/services/documentStorage.js`; `backend/utils/documentRules.js`; `backend/tests/documentRules.test.js`, `documentRoutes.test.js`, `documentStorage.test.js`; `frontend/src/pages/Documents.jsx`; `frontend/src/services/documentService.js`.
- **Modified:** `backend/server.js`, `backend/services/onboardingStorage.js` (exports shared MIME policy), `backend/.env.example`, `frontend/src/components/dashboard/Sidebar.jsx`, `frontend/src/pages/dashboard.jsx`, and this progress file.
- **API added:** `/api/documents` library list/upload; `/options`, `/folders`, `/overview`, `/retention` and `/retention/:category`; `/requirements`, `/requirements/me`, `/requirements/compliance`, `/requirements/:category`; `/:id` detail/update; `/:id/versions`; `/:id/preview|download|history`; `/:id/star|verify|archive`.
- **Dependencies:** none installed; implementation uses existing Express, Mongoose, Multer, React, Axios, and Lucide packages. `DOCUMENT_STORAGE_PROVIDER` defaults to `local`; storage location uses existing `ONBOARDING_STORAGE_DIR` (default `backend/private-onboarding`).
- **Tests before the last small privacy/status edits:** backend suite passed 53/53, frontend lint and production build passed, document router loaded with 20 endpoints, and backend syntax checks passed. A final combined validation was started after additional role-scope/status fixes but the tool execution was interrupted, so those latest changes are **not yet verified**. No integration test used MongoDB.
- **Known validation gap:** rerun backend tests, backend syntax/route loading, frontend lint and production build before marking Step 61 Implemented/Verified. Browser/mobile visual and MongoDB role/account integration remain untested.
- **No live records, private uploaded documents, passwords, or environment secret values were accessed or changed.**

## Completed / Implemented Modules

### Authentication
- JWT cookie login and logout
- 1-day or 7-day session configuration
- Session ID stored with the JWT and verified on protected requests
- Login rate limiting
- Account activation by one-time token
- HR/Admin activation-link regeneration
- Password change with session invalidation
- Protected Axios requests with credentials

### Employee Management
- Employee creation
- Automatic employee ID generation
- Employee search, pagination, sorting, and basic filtering
- Employee detail view and update
- Soft delete for employee accounts
- Employee statistics
- Profile photo upload and removal
- Private activation-link display and regeneration

### Department Management
- Department create, update, delete, and employee assignment
- Department member listing
- Department employee counts
- Existing department names synchronize when a department is renamed

### Attendance
- Employee check-in, check-out, break start/end
- Today's attendance and monthly employee history
- Late, working, break, and half-day calculations
- Admin/HR team attendance view
- Attendance analytics API

### Leave Management
- Leave balance calculation
- Employee leave application and cancellation
- Leave history
- Manager approval/forwarding flow
- HR/Admin final approval/rejection flow
- Leave approval creates attendance records
- Leave analytics

### Payroll
- Payroll generation, pending update, and payment status marking
- Employee payslip retrieval
- Payroll audit log on generated/updated/paid records
- Payroll analytics
- Frontend PDF/payslip utility

### Tasks
- Task creation, update, status/progress update, comments, and soft delete
- Admin/HR task access
- Manager department-scoped task access
- Employee assigned-task access
- Task statistics and filtering

### Recruitment Management and ATS
- MongoDB-backed overview metrics, hiring funnel, monthly trends, department openings, candidate sources, and interview status charts
- Job requisitions with unique IDs, database-backed department/hiring manager selection, manager then HR/Admin approval, open/close/archive, search, filters, sorting, and pagination
- Candidate profiles and job applications with unique IDs, duplicate application prevention, profile photos, private resume storage/download, candidate notes, comments, and status history
- Drag-and-drop hiring pipeline with board/list views and confirmed final hiring/rejection decisions
- Interview scheduling, calendar/list views, feedback, rescheduling/cancellation, Asia/Kolkata date/time handling, and interviewer/candidate conflict checks
- Offer creation and manager then HR/Admin approval, expiry/response tracking, branded PDF preview/download, and candidate-to-employee conversion
- Employee-facing internal job listings and own-application access with internal recruitment fields and feedback excluded from responses
- Reuses employee ID generation and account activation; conversion creates an inactive account and returns a one-time activation link without sending email or creating a shared password

### Performance and Talent Management
- MongoDB-backed dashboard metrics, review-cycle workflows, score trends, goal progress, department score aggregation, and competency-gap analytics
- Review-cycle creation and lifecycle: Draft, Open, Calibration, Completed
- Employee OKRs/KRAs with key results, weighted goals, progress/status history, and per-employee cycle weight limits
- Self and manager reviews with configurable rating weights, server-calculated scores, submission, HR/Admin finalization, locking, and reopening history
- Confidential 360-degree feedback with respondent identifiers excluded from API responses and a minimum three-response visibility threshold
- Asia/Kolkata one-on-one scheduling, conflict checks, notes, rescheduling, status workflow, action items, and conversion of action items into existing Tasks
- Competency library and employee self-assessments/authorized manager or HR assessments
- Confidential appraisals with promotion, salary, and bonus recommendations; approval decisions do not alter User salary or Payroll records
- Performance improvement plans with milestones, status transitions, outcomes, and history
- Department-scoped succession planning with successor readiness, strengths, and development needs
- Role-scoped reports with actual goal/review records and CSV exports
- Branded A4 PDF report export containing scoped goals and finalized manager reviews; excludes appraisal compensation data
- Backend authorization uses existing Admin/HR roles, employee self-access, and the existing Department.head relationship for Manager team scope
- Performance page and charts are lazy-loaded from the existing Dashboard navigation, with responsive and dark-mode layouts

### Performance Final Quality Review
- Employee review lists are limited to own self-reviews and finalized manager reviews; managers are scoped to their authorized department and cannot see unpublished team reviews
- Draft review edits and submissions enforce the cycle state and matching review deadline; finalization and reopening are restricted to Calibration
- 360-degree feedback summaries remain hidden during Open cycles and continue to require at least three responses after the cycle closes
- Goal progress is calculated from key-result averages when present, otherwise from manual progress; dashboard completion uses goal weights
- Goal editor now supports editing individual key-result progress; secondary action controls and chart legends have dark-mode contrast
- Appraisal salary/bonus recommendations remain out of employee APIs and reports, and do not write to salary or payroll records
- Performance exports include a VividNex-branded PDF generated from the authorized report API response

### Learning Management
- MongoDB-backed course catalog and authoring with nested modules, chapters, lessons, quizzes, assignments, resources, and course lifecycle controls
- Learner enrollment, assignment/approval, progress tracking, prerequisite checks, quiz attempts and server-side scoring, assignment submission/revision/grading, and completion rules
- Learning paths, skills development and verification, learner interests/preferences, course feedback, and recommendations
- Scheduled instructor-led sessions with RSVP, attendance, feedback, and participant-scoped meeting-link visibility
- Private course and assignment file storage with MIME/extension and file-signature validation, size restrictions, and authenticated download endpoints
- Certificates with renewal/revocation, branded PDF generation and QR-based public verification
- Role- and department-scoped team dashboards and CSV reports; employee responses exclude internal recruitment/performance information
- Learning page, charts, course builder, player, and public certificate verification page are integrated into existing dashboard/router navigation

### Employee Onboarding Management
- Explicit HR/Admin initiation for existing employees or already-converted Recruitment candidates; conversion never starts onboarding automatically or creates another account
- Reusable onboarding templates with required documents, policy/course snapshots, checklist tasks, department/designation targeting, and probation duration
- Employee self-service portal for validated personal/address/emergency, education and employment details, private documents, encrypted bank details, policy acknowledgement, asset acknowledgement, LMS courses, personal checklist actions, meetings, probation feedback, and generated documents
- Role-scoped employee, HR/Admin, and assigned-manager workflows for checklists, status transitions, contact assignments, first-week goals, feedback, reports, and manager introduction meetings
- Private, versioned employee document uploads/downloads with file signature/type/size validation and HR verification; bank account values use AES-256-GCM and masked responses, with no fallback encryption key
- Explicit employee policy acknowledgement with an unchecked confirmation control; policy versions and acknowledgement versions are retained
- Asset request/approval/allocation/employee acknowledgement/return, LMS enrollment reuse, and probation review/feedback/HR decision workflows
- Manager API responses redact profile, document, policy, asset, and bank requirement details; employee responses are limited to their own onboarding record
- HR/Admin-generated VividNex-branded onboarding PDFs with stored snapshots; no automatic emails or offer delivery
- Onboarding page, charts, and PDF preview are lazy-loaded and integrated into the existing Dashboard switch and role-aware sidebar; Recruitment conversion modal offers a separate manual transition to onboarding
- Private file storage defaults to `backend/private-onboarding`; uploads are not statically served and no database records were changed during implementation or validation

### Employee Offboarding and Exit Management
- Added employee resignation/retirement/termination cases with draft, submission, manager/HR decisions, withdrawal, early release and notice buyout requests, configured notice rules, Asia/Kolkata date handling, audit history, and HR-confirmed exit dates
- Added private clearance, assigned-asset return evidence, task handover/reassignment history, consent-based confidential exit interviews, independently approved final settlement drafts, HR dispute handling, alumni and rehire eligibility decisions, and approved/issued exit documents
- Account deactivation is a confirmation-gated Admin/HR action that preserves the User record, revokes active sessions, and requires completed clearances, settlement and exit-date prerequisites; it does not change payroll or initiate payment
- Backend: `Offboarding`, `OffboardingConfig`, `ExitClearance`, `KnowledgeTransfer`, `ExitInterview`, `FinalSettlement`, `ExitDocument`, and `ExitFile` models; offboarding controllers/routes/access and private-storage services; `offboardingRules.js` and `offboardingTime.js`; focused rule and storage tests
- Frontend: lazy-loaded Offboarding/My Exit page, case detail workflow, charts, service calls, private-document access, branded exit PDF generation, paginated alumni list and HR/Admin rehire eligibility editing; registered in existing Dashboard and sidebar
- Integration changes: registered `/api/offboarding` in `backend/server.js`; added offboarding task/asset audit references to existing `Task` and `AssetAllocation`; documented optional `OFFBOARDING_STORAGE_DIR` in `backend/.env.example`
- Private files are stored outside static serving, limited to validated PDF/PNG/JPEG files up to 10 MB, and use restricted file permissions. Notice policy rules must be configured by HR/Admin; no legal or statutory entitlement assumptions are encoded.
- No dependencies were installed, no live MongoDB data or payroll records were accessed or changed, and no external email or payment was initiated

### Employee Offboarding Verification (2026-12-16)

| Check | Status | Result |
|---|---|---|
| Backend automated tests | **Passed** | 47/47 tests across existing modules and offboarding rules/private storage |
| Backend syntax checks | **Passed** | Offboarding controllers, routes, models, services and utilities parse successfully |
| Offboarding route registration | **Passed** | Protected router loads without a database connection and exposes 56 method/path entries |
| Frontend ESLint | **Passed** | `npm run lint` completed without errors or suppressed rules |
| Frontend production build | **Passed** | `npm run build` completed; Offboarding page, charts and case detail are emitted as lazy-loaded chunks |
| Dashboard/sidebar integration | **Passed** | Admin/HR/Manager use Offboarding; Employee uses My Exit; both render the lazy-loaded page |
| Real MongoDB replica-set, role-account authorization, transactional deactivation, and payroll isolation | **Not Tested** | No database connection or records were accessed; verify with disposable replica-set data and role-specific accounts before production |
| Browser, mobile, dark-mode, and full workflow interaction | **Not Tested** | Lint/build passed; no browser-driven session was run |
| Document storage deployment | **Requires Configuration** | Optionally set `OFFBOARDING_STORAGE_DIR` to a private persistent directory outside static/web roots; default is `backend/private-offboarding` |
| Notice rules | **Requires Configuration** | HR/Admin must configure applicable notice rules and holidays; submission is blocked if no unambiguous rule applies |
| Email/calendar/payments | **Not Configured** | No automatic email, calendar invitation, or payment integration is included |

### Employee Onboarding Verification (2026-12-16)

| Check | Status | Result |
|---|---|---|
| Backend automated tests | **Passed** | 38/38 tests, including onboarding validation, private storage, route registration, encryption, and manager data redaction |
| Backend syntax checks | **Passed** | Onboarding controllers, config controller, routes, and rules parse successfully |
| Frontend ESLint | **Passed** | `npm run lint` completed without errors or warning suppression |
| Frontend production build | **Passed** | `npm run build` completed successfully; Onboarding, charts, and letter preview are emitted as separate lazy-loaded chunks |
| Dashboard/sidebar integration | **Passed** | Onboarding is reachable through the shared Dashboard module switch for all roles; role-specific tabs and content are enforced by the page and API |
| Recruitment conversion handoff | **Passed** | Successful conversion offers an explicit “Start onboarding separately” navigation; no automatic onboarding is created |
| Live MongoDB replica-set integration | **Not Tested** | No database connection or records were accessed; transactional onboarding and LMS enrollment flows require an isolated replica-set test database |
| Browser, mobile, dark-mode, and real role-account flows | **Not Tested** | Production build and lint passed, but no browser-driven session was run |
| Bank encryption deployment configuration | **Requires Configuration** | Set `ONBOARDING_BANK_ENCRYPTION_KEY` to a secure 32-byte key (canonical Base64 or 64-character hex) in the deployment secret manager; never use a source-code fallback |
| External email/meeting-provider integration | **Not Configured** | No email or external meeting invitations are sent; meeting links are manually provided |

### Learning Verification

| Check | Status | Result |
|---|---|---|
| Backend automated tests | **Passed** | 27 tests passed, including Learning rules, protected/public route registration, private storage permissions/signature checks, Performance and Recruitment rules, and profile-photo processing |
| Backend syntax check | **Passed** | `node --check controllers/learningController.js` |
| Frontend ESLint | **Passed** | `npm run lint` completed without errors after moving `savePreferences` to component scope |
| Frontend production build | **Passed** | `npm run build` completed successfully; Learning, charts, certificate PDF, and other dashboard modules are emitted as separate chunks |
| Learning route/controller registration | **Passed** | Test verifies protected Learning handlers and public certificate verification route registration |
| Live MongoDB integration and role-account workflows | **Not Tested** | No database connection or records were accessed; requires a disposable test database and role-specific accounts |
| Browser, mobile, and dark-mode visual checks | **Not Tested** | No browser-driven visual or interaction test was run |
| External email/meeting-provider integration | **Not Configured** | No external messages were sent; session meeting links are user-provided and access-controlled |

## Performance Review Verification (2026-12-16)

| Check | Status | Result |
|---|---|---|
| Backend automated tests | **Passed** | 19 tests passed, including Performance business rules, recruitment rules, and profile-photo processing |
| Frontend ESLint | **Passed** | `npm run lint` completed without errors |
| Frontend production build | **Passed** | `npm run build` completed without warnings or errors |
| Backend controller/route/model imports | **Passed** | Performance controller, routes, and related models loaded without connecting to MongoDB |
| Performance PDF generation | **Passed** | Generated a non-empty PDF from synthetic, in-memory goal and review data |
| Dashboard navigation | **Passed** | Performance page is lazy-loaded and rendered from the existing Dashboard module switch |
| Live database authorization/integration | **Not Tested** | No MongoDB connection or real records were accessed; requires an isolated test database and role-specific accounts |
| Browser/mobile/dark-mode visual verification | **Not Tested** | Build and JSX paths verified; interactive visual testing was not run |

No live database records, payroll data, or external services were accessed or changed during this review.

### User and Profile
- Admin user role/status management
- My profile retrieval and update
- Password change
- Admin dashboard and role navigation

### UI Architecture
- React/Vite SPA
- Dashboard layout with desktop/mobile sidebar
- Role-filtered sidebar navigation
- Light/dark theme persistence
- Employee, manager, HR, and admin dashboard experiences
- Existing VividNex branding/logo

## Incomplete / Placeholder Modules

| Module | Current State | Missing Work |
|---|---|---|
| Forgot password | Frontend form exists | Backend reset request, secure reset token, reset route, and email delivery integration |
| Centralized Documents | Step 61 implementation is present; final checks pending | Rerun tests/lint/build after final privacy and expiry-status edits; live DB and browser checks remain untested |
| Offboarding | Implemented | Manual verification with disposable MongoDB replica-set data, role-specific accounts, and browser-based workflows remains |
| Performance | Implemented | Manual verification using an isolated MongoDB replica set and role-specific test accounts remains |
| Learning | Implemented | Manual verification using an isolated MongoDB replica set and role-specific test accounts remains |
| Reports | Sidebar entry exists | No route, controller, model, or UI module |
| Helpdesk | Sidebar entry exists | No route, controller, model, or UI module |
| Notifications | Sidebar entry exists | No route, controller, model, or UI module |
| AI Assistant | Floating button and empty AIChat component exist | Component is not connected to a working assistant or API |
| Generic dashboard fallback | Displays “under development” | Replace with implemented modules or remove unavailable entries |

## Existing Issues and Integration Risks

1. **Manager directory scope:** `/api/employees` allows Manager role access, but `getEmployees` does not restrict the result to the manager's department. Managers may receive records outside their authorized team.
2. **Frontend API configuration:** Axios uses a hardcoded `http://localhost:5001/api` base URL. A Vite environment variable is not currently used.
3. **Pagination gaps:** Leave, payroll lists, departments, tasks, attendance history/team, and analytics endpoints do not consistently provide pagination.
4. **Forgot password:** The UI only displays a toast and no password-reset API exists.
5. **Environment documentation:** Backend and frontend `.env.example` files were added during the initial inspection; keep them synchronized with future configuration changes.
6. **Frontend lint:** Full lint now passes with `eslint-plugin-react` JSX reference tracking; the core unused-variable rule remains enabled without a `motion` exception.
7. **Bundle size:** Dashboard pages and charts are code-split; production build no longer emits the 500 KB chunk warning.
8. **Dependency audit:** Sharp is updated to patched `0.35.6` in frontend and backend. Backend audit still reports two critical MongoDB Node driver advisories through Mongoose 8 and two moderate nodemon/minimatch development advisories; no force fixes were applied.
9. **Audit coverage:** Payroll and task changes have partial audit/activity logs. Centralized audit logging is not implemented across all modules.
10. **Employee route detail restriction:** `/api/employees/:id` restricts access to Admin/HR and has no Employee self-view route, while employees use profile APIs instead.
11. **Manager department scoping:** Department and employee-directory APIs need careful role/department verification before adding or changing functionality.
12. **Sensitive document/private file handling:** Recruitment resumes use authenticated private downloads; profile photos remain stored as Base64 data, and no general-purpose secure document module exists.
13. **Backend centralized error handling:** Server middleware exists, but many route/controller paths return local errors and not a shared error shape.
14. **Testing:** Recruitment has isolated business-rule tests; broader existing-module and browser-level automated coverage remains limited.
15. **External service credentials:** No real email delivery integration exists.
16. **Database operations:** No new database records, migrations, collections, or real payroll data were accessed or changed during inspection.

## API Endpoint Inventory

### Authentication
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Account Activation
- `POST /api/account/activate`
- `POST /api/account/regenerate/:id`

### Profile
- `GET /api/profile`
- `PUT /api/profile`
- `POST /api/profile/photo`
- `DELETE /api/profile/photo`
- `PUT /api/profile/change-password`

### Employees
- `GET /api/employees/stats`
- `GET /api/employees`
- `POST /api/employees`
- `GET /api/employees/:id`
- `PUT /api/employees/:id`
- `DELETE /api/employees/:id`

### Departments
- `GET /api/departments`
- `POST /api/departments`
- `GET /api/departments/:id/members`
- `PUT /api/departments/:id`
- `PUT /api/departments/:id/assign`
- `DELETE /api/departments/:id`

### Attendance
- `POST /api/attendance/check-in`
- `POST /api/attendance/check-out`
- `POST /api/attendance/break-start`
- `POST /api/attendance/break-end`
- `GET /api/attendance/today`
- `GET /api/attendance/my`
- `GET /api/attendance/team`
- `GET /api/attendance/analytics`

### Leave
- `POST /api/leaves/apply`
- `GET /api/leaves/balance`
- `GET /api/leaves/my`
- `PUT /api/leaves/:id/cancel`
- `GET /api/leaves/requests`
- `PUT /api/leaves/:id/review`
- `GET /api/leaves/analytics`

### Payroll
- `GET /api/payroll/my`
- `GET /api/payroll/employees`
- `GET /api/payroll/analytics`
- `GET /api/payroll`
- `POST /api/payroll/generate`
- `PUT /api/payroll/:id`
- `PUT /api/payroll/:id/pay`
- `GET /api/payroll/:id/audit`

### Tasks
- `GET /api/tasks/stats`
- `GET /api/tasks/employees`
- `GET /api/tasks`
- `POST /api/tasks`
- `GET /api/tasks/:id`
- `PUT /api/tasks/:id`
- `PATCH /api/tasks/:id/status`
- `POST /api/tasks/:id/comments`
- `DELETE /api/tasks/:id`

### Recruitment
- `GET /api/recruitment/overview`
- `GET /api/recruitment/departments`
- `GET /api/recruitment/managers`
- `GET /api/recruitment/interviewers`
- `GET /api/recruitment/jobs`
- `POST /api/recruitment/jobs`
- `GET /api/recruitment/jobs/:id`
- `PUT /api/recruitment/jobs/:id`
- `POST /api/recruitment/jobs/:id/submit`
- `POST /api/recruitment/jobs/:id/manager-decision`
- `POST /api/recruitment/jobs/:id/approval`
- `PATCH /api/recruitment/jobs/:id/state`
- `GET /api/recruitment/applications/my`
- `GET /api/recruitment/candidates`
- `POST /api/recruitment/candidates`
- `GET /api/recruitment/candidates/:id`
- `PUT /api/recruitment/candidate-profiles/:id`
- `POST /api/recruitment/candidate-profiles/:id/photo`
- `GET /api/recruitment/candidates/:id/resume`
- `PATCH /api/recruitment/candidates/:id/status`
- `PUT /api/recruitment/candidates/:id/notes`
- `POST /api/recruitment/candidates/:id/comments`
- `GET /api/recruitment/interviews`
- `POST /api/recruitment/interviews`
- `PATCH /api/recruitment/interviews/:id`
- `PUT /api/recruitment/interviews/:id/feedback`
- `GET /api/recruitment/offers`
- `GET /api/recruitment/offers/manager`
- `POST /api/recruitment/offers`
- `POST /api/recruitment/offers/:id/manager-decision`
- `POST /api/recruitment/offers/:id/resubmit`
- `POST /api/recruitment/offers/:id/approval`
- `POST /api/recruitment/offers/:id/response`
- `POST /api/recruitment/offers/:id/convert`

### Performance
- `GET /api/performance/dashboard`
- `GET /api/performance/analytics`
- `GET /api/performance/report`
- `GET /api/performance/employees`
- `GET /api/performance/feedback/peers`
- `GET /api/performance/cycles`
- `POST /api/performance/cycles`
- `PATCH /api/performance/cycles/:id/status`
- `GET /api/performance/goals`
- `POST /api/performance/goals`
- `PUT /api/performance/goals/:id`
- `GET /api/performance/reviews`
- `POST /api/performance/reviews`
- `PUT /api/performance/reviews/:id`
- `POST /api/performance/reviews/:id/submit`
- `POST /api/performance/reviews/:id/finalize`
- `POST /api/performance/reviews/:id/reopen`
- `POST /api/performance/feedback`
- `GET /api/performance/feedback/:employeeId/:cycleId`
- `GET /api/performance/appraisals`
- `POST /api/performance/appraisals`
- `PATCH /api/performance/appraisals/:id/decision`
- `GET /api/performance/check-ins`
- `POST /api/performance/check-ins`
- `PATCH /api/performance/check-ins/:id`
- `POST /api/performance/check-ins/:id/actions/:actionId/task`
- `GET /api/performance/competencies`
- `POST /api/performance/competencies`
- `GET /api/performance/skills`
- `PUT /api/performance/skills`
- `GET /api/performance/improvement-plans`
- `POST /api/performance/improvement-plans`
- `PATCH /api/performance/improvement-plans/:id`
- `GET /api/performance/succession-plans`
- `POST /api/performance/succession-plans`
- `PUT /api/performance/succession-plans/:id`

### Learning
- `GET /api/learning/overview`, `/courses`, `/courses/:id`, `/courses/:id/thumbnail`, `/courses/:id/resources/:key`, `/courses/:id/feedback`
- `POST /api/learning/courses`, `/courses/:id/resources`, `/courses/:courseId/enroll`, `/courses/:courseId/assign`, `/courses/:id/feedback`
- `PUT /api/learning/courses/:id`; `PATCH /api/learning/courses/:id/status`; `POST /api/learning/courses/:id/duplicate`
- `GET /api/learning/enrollments`; `PATCH /api/learning/enrollments/:id/decision|withdraw|progress`
- `POST /api/learning/enrollments/:id/lessons/:lessonId/quiz/start|assignment`; `GET /api/learning/enrollments/:id/lessons/:lessonId/attempts`
- `PATCH /api/learning/quiz-attempts/:attemptId`; `POST /api/learning/quiz-attempts/:attemptId/submit`; `GET /api/learning/quiz-attempts/pending`; `PATCH /api/learning/quiz-attempts/:attemptId/grade`
- `GET /api/learning/assignments`; `GET /api/learning/assignments/:id/revisions/:revisionId/file`; `PATCH /api/learning/assignments/:id/grade`
- `GET /api/learning/paths`; `POST /api/learning/paths`; `PUT /api/learning/paths/:id`; `PATCH /api/learning/paths/:id/archive`; `POST /api/learning/paths/:id/assign`
- `GET /api/learning/recommendations`, `/profile/preferences`, `/skills`; `PUT /api/learning/profile/preferences`; `POST /api/learning/skills/verify`
- `GET /api/learning/sessions`; `POST /api/learning/sessions`, `/sessions/:id/rsvp`, `/sessions/:id/feedback`; `PATCH /api/learning/sessions/:id`, `/sessions/:id/attendance`
- `GET /api/learning/certificates`, `/team`, `/reports`; `PATCH /api/learning/certificates/:id/renew|revoke`
- Public minimal-data verification: `GET /api/learning/public/certificates/:token`

### Employee Onboarding
- `GET /api/onboarding/overview`, `/reports`, `/options`, `/`, `/:id`, `/:id/activity`
- `POST /api/onboarding`; `PATCH /api/onboarding/:id/profile|status|assignments`
- `GET /api/onboarding/me`, `/me/documents`, `/me/bank-details`, `/me/letters`
- `PATCH /api/onboarding/:id/checklist/:taskId`; `POST /api/onboarding/:id/checklist/:taskId/link-task`
- `POST /api/onboarding/:id/goals`; `PATCH /api/onboarding/:id/goals/:goalId`; `POST /api/onboarding/:id/manager-feedback`
- `GET|POST|PUT|PATCH /api/onboarding/templates...` for template management and activation
- `GET|POST|PATCH /api/onboarding/policies...`; `POST /api/onboarding/policies/:policyId/versions|acknowledge`
- `GET|POST|PATCH /api/onboarding/assets...` for asset workflows and employee acknowledgement
- `GET /api/onboarding/:id/documents`; `POST /api/onboarding/:id/documents`; `GET /api/onboarding/documents/:documentId/versions/:version/download`; `PATCH /api/onboarding/documents/:documentId/verify`
- `GET|POST /api/onboarding/meetings`; `PATCH /api/onboarding/meetings/:meetingId`
- `GET /api/onboarding/probation`; `PATCH /api/onboarding/probation/:id/feedback`; `POST /api/onboarding/probation/:id/decision`
- `GET|POST /api/onboarding/:id/letters`; `POST /api/onboarding/me/bank-details`; `PATCH /api/onboarding/:id/bank-details/verify`

### Employee Offboarding
- `GET /api/offboarding/dashboard|options|configuration|reports|alumni|me`; `PUT /api/offboarding/configuration`
- `GET|POST /api/offboarding`; `GET|PATCH /api/offboarding/:id`; `POST /api/offboarding/:id/submit|cancel|manager-review|hr-review|withdrawal|withdrawal/decision|early-release|early-release/decision|buyout|buyout/decision|deactivate`
- `GET /api/offboarding/:id/notice-progress|clearances|assets|handover|handover/options|interview|settlement|settlement/sources|documents`
- `PATCH /api/offboarding/:id/clearances/:itemId|handover/:itemId|interview|confirmed-exit-date|rehire-eligibility`; `POST /api/offboarding/:id/assets/:assetId/return|handover|handover/reassign-task|interview/schedule|settlement/submit|settlement/approve|settlement/payment-record|settlement/complete|settlement/dispute|settlement/dispute/resolve|workflow/advance`
- `PUT /api/offboarding/:id/interview/schedule|settlement`; `PATCH /api/offboarding/:id/settlement/visibility`
- `POST /api/offboarding/:id/files`; `GET /api/offboarding/files/:fileId`; `POST /api/offboarding/:id/documents|documents/:documentId/approve|documents/:documentId/issue`; `GET /api/offboarding/:id/documents/:documentId/data`

### Centralized Documents (Step 61)
- `GET|POST /api/documents`; `GET /api/documents/options|folders|overview`
- `GET /api/documents/retention`; `PUT /api/documents/retention/:category`
- `GET /api/documents/requirements|requirements/me|requirements/compliance`; `PUT /api/documents/requirements/:category`
- `GET|PUT /api/documents/:id`; `POST /api/documents/:id/versions`; `GET /api/documents/:id/preview|download|history`
- `PATCH /api/documents/:id/star|verify|archive`

### User Administration
- `GET /api/admin/users`
- `PUT /api/admin/users/:id/role`
- `PUT /api/admin/users/:id/status`

## Database Models and Relationships

- `User`: employee identity, role, department, activation state, profile, session state
- `Department`: department metadata and department head reference
- `Counter`: employee ID sequence
- `Attendance`: employee attendance, breaks, working time, leave attendance
- `Leave`: employee leave request and approval workflow
- `Payroll`: employee salary, deductions, payment status, and audit history
- `Task`: task assignment, progress, comments, activities, and soft deletion
- `JobOpening`: job requisitions, department/hiring-manager references, and approval state
- `Candidate`: candidate profile and private resume metadata/content
- `RecruitmentApplication`: candidate/job relationship, source, pipeline status/history, notes, and comments
- `RecruitmentInterview`: schedule, interviewers, feedback, and status
- `RecruitmentOffer`: offer terms, approval workflow, response, and conversion state
- Recruitment reuses `User`, `Department`, and `Counter` for access control, relationships, and unique ID generation
- `Offboarding`: employee exit case, employee snapshot, configured notice snapshot, decisions, alumni eligibility, and audit history
- `OffboardingConfig`: versioned notice rules and exit interview questions
- `ExitClearance`, `KnowledgeTransfer`, `ExitInterview`, `FinalSettlement`, `ExitDocument`, and `ExitFile`: clearance checklist, handover/task history, confidential interview, independently approved settlement, issued document snapshots, and private file metadata
- Offboarding relates to existing `User`, `Task`, `AssetAllocation`, `Payroll` (read-only settlement references), and recruitment interviews; no payroll mutation or payment flow is performed
- `PerformanceCycle`: cycle dates, deadlines, lifecycle, creator, and status history
- `PerformanceGoal`: employee OKR/KRA targets, weights, key results, progress, and history
- `PerformanceReview`: self/manager ratings, score, status, finalization, and history
- `PerformanceFeedback`: anonymous 360 comments and ratings; respondent reference is excluded from query/API results
- `PerformanceCheckIn`: employee-manager one-on-ones, notes, action items, and linked Task references
- `PerformanceCompetency` / `PerformanceSkill`: competency catalogue and employee self/assessed ratings
- `PerformanceAppraisal`: confidential promotion/compensation recommendations and approval history; no payroll side effects
- `PerformancePlan`: improvement plan milestones, status, outcome, and history
- `PerformanceSuccessionPlan`: role/department succession candidates and readiness assessments
- `LearningCourse`: course metadata and embedded curriculum, lesson resources, quizzes, and assignments
- `LearningEnrollment`: learner/course relationship, lesson progress, quiz/assignment outcomes, and completion state
- `LearningQuizAttempt`: server-scored quiz attempts and manual short-answer grading
- `LearningAssignmentSubmission`: learner submissions and revision/file metadata
- `LearningCertificate`: completion certificate state, verification token, renewal, and revocation
- `LearningPath` / `LearningPathAssignment`: ordered courses and assigned learner/path progress
- `LearningSession`: instructor-led session schedule, registration, attendance, and feedback
- `LearningFeedback`: course feedback and rating
- `LearningProfile`: learner interests and selected skills
- `Onboarding`: employee onboarding workflow, profile, template snapshot, assignments, goals, manager feedback, and audit history
- `OnboardingTemplate`: reusable onboarding requirements and checklist definitions
- `OnboardingChecklist`: per-employee assigned tasks, status history, and optional links to existing Tasks
- `EmployeeDocument`: private, versioned identity/education/other onboarding documents with verification history
- `ManagedDocument`: centralized private document library, employee/department/company scope, metadata, versions, verification history, stars and access log
- `DocumentRequirement`: HR-configured company/department document requirements and due periods
- `DocumentRetentionPolicy`: category-specific retention period for new uploads; no automatic deletion
- `EmployeeBankDetails`: encrypted bank account fields, masked metadata, verification state, and audit history
- `AssetAllocation`: onboarding asset assignment, acknowledgement, return, and history
- `CompanyPolicy` / `PolicyAcknowledgement`: versioned private policy content and immutable employee/version acknowledgements
- `ProbationReview`: joining/probation dates, manager feedback, HR decision, and history
- `OnboardingGeneratedDocument`: authorized generated-PDF document number and immutable data snapshot
- `OnboardingMeeting`: manager/employee introduction meeting schedule, status, and history

Key indexes include:
- Unique employee ID and email indexes
- Unique employee/month payroll index
- Unique employee/date attendance index
- Partial unique open-attendance index
- Task department/status/assignee indexes
- Leave employee/year/status index
- Unique candidate email and candidate/job application indexes
- Unique job ID, candidate ID, and one-offer-per-application indexes
- Interview time/status and offer status/expiry indexes
- Performance cycle/status, employee/cycle goal, unique reviewer-cycle review, anonymous feedback, check-in scheduling, employee/competency skill, appraisal, improvement plan, and succession department indexes

## Required Environment Variables

The existing backend `.env` was inspected only by variable name. Its value was not read or modified.

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection |
| `JWT_SECRET` | JWT signing and verification |
| `JWT_EXPIRES_IN` | Configured JWT expiration value used by future settings |
| `PORT` | Backend port |
| `CLIENT_URL` | Frontend origin and activation-link base |
| `NODE_ENV` | Development/production cookie behavior |
| `LEARNING_STORAGE_DIR` | Optional private directory for Learning course resources and assignment uploads; defaults to `backend/private-learning` |
| `ONBOARDING_STORAGE_DIR` | Optional private directory for onboarding documents; defaults to `backend/private-onboarding` |
| `DOCUMENT_STORAGE_PROVIDER` | Optional central document storage adapter; currently supports `local`, reusing `ONBOARDING_STORAGE_DIR` |
| `ONBOARDING_BANK_ENCRYPTION_KEY` | Required to accept bank details: 32-byte key as canonical Base64 or 64-character hex; no fallback key is used |

Recommended frontend variable:

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Axios API base URL |

No `.env.example` existed before the initial inspection; backend and frontend examples were created then. Recruitment requires no additional environment variables. Candidate conversion uses the existing `MONGO_URI` MongoDB deployment and `CLIENT_URL` activation-link base; MongoDB transactions require a replica set (MongoDB Atlas supports this).

## New Files Created

- `PROJECT_PROGRESS.md`
- `backend/.env.example`
- `frontend/.env.example`
- `backend/models/JobOpening.js`
- `backend/models/Candidate.js`
- `backend/models/RecruitmentApplication.js`
- `backend/models/RecruitmentInterview.js`
- `backend/models/RecruitmentOffer.js`
- `backend/models/PerformanceCycle.js`
- `backend/models/PerformanceGoal.js`
- `backend/models/PerformanceReview.js`
- `backend/models/PerformanceFeedback.js`
- `backend/models/PerformanceCheckIn.js`
- `backend/models/PerformanceCompetency.js`
- `backend/models/PerformanceSkill.js`
- `backend/models/PerformanceAppraisal.js`
- `backend/models/PerformancePlan.js`
- `backend/models/PerformanceSuccessionPlan.js`
- `backend/models/LearningCourse.js`
- `backend/models/LearningEnrollment.js`
- `backend/models/LearningQuizAttempt.js`
- `backend/models/LearningAssignmentSubmission.js`
- `backend/models/LearningCertificate.js`
- `backend/models/LearningPath.js`
- `backend/models/LearningPathAssignment.js`
- `backend/models/LearningSession.js`
- `backend/models/LearningFeedback.js`
- `backend/models/LearningProfile.js`
- `backend/controllers/recruitmentController.js`
- `backend/controllers/performanceController.js`
- `backend/controllers/performanceTalentController.js`
- `backend/controllers/learningController.js`
- `backend/controllers/learningPublicController.js`
- `backend/routes/recruitmentRoutes.js`
- `backend/routes/performanceRoutes.js`
- `backend/routes/learningRoutes.js`
- `backend/routes/learningPublicRoutes.js`
- `backend/middleware/recruitmentUpload.js`
- `backend/middleware/recruitmentPhotoUpload.js`
- `backend/services/employeeProvisioning.js`
- `backend/services/profilePhotoService.js`
- `backend/services/learningStorage.js`
- `backend/utils/recruitmentRules.js`
- `backend/utils/performanceRules.js`
- `backend/utils/learningRules.js`
- `backend/services/performanceAccess.js`
- `backend/tests/recruitmentRules.test.js`
- `backend/tests/performanceRules.test.js`
- `backend/tests/profilePhotoService.test.js`
- `backend/tests/learningRules.test.js`
- `backend/tests/learningRoutes.test.js`
- `backend/tests/learningStorage.test.js`
- `frontend/src/pages/Recruitment.jsx`
- `frontend/src/pages/Performance.jsx`
- `frontend/src/pages/Learning.jsx`
- `frontend/src/pages/CertificateVerification.jsx`
- `frontend/src/components/performance/PerformanceCharts.jsx`
- `frontend/src/components/learning/LearningCharts.jsx`
- `frontend/src/components/learning/LearningPlayer.jsx`
- `frontend/src/components/learning/LearningCourseBuilder.jsx`
- `frontend/src/components/recruitment/RecruitmentBoard.jsx`
- `frontend/src/components/recruitment/RecruitmentForms.jsx`
- `frontend/src/components/recruitment/CandidateDrawer.jsx`
- `frontend/src/components/recruitment/RecruitmentOverview.jsx`
- `frontend/src/components/recruitment/OfferPreview.jsx`
- `frontend/src/utils/recruitmentUtils.js`
- `frontend/src/utils/downloadOfferLetter.js`
- `frontend/src/utils/learningCertificatePdf.js`
- `backend/models/Onboarding.js`
- `backend/models/OnboardingTemplate.js`
- `backend/models/OnboardingChecklist.js`
- `backend/models/EmployeeDocument.js`
- `backend/models/EmployeeBankDetails.js`
- `backend/models/AssetAllocation.js`
- `backend/models/CompanyPolicy.js`
- `backend/models/PolicyAcknowledgement.js`
- `backend/models/ProbationReview.js`
- `backend/models/OnboardingGeneratedDocument.js`
- `backend/models/OnboardingMeeting.js`
- `backend/controllers/onboardingController.js`
- `backend/controllers/onboardingPeopleController.js`
- `backend/controllers/onboardingConfigController.js`
- `backend/routes/onboardingRoutes.js`
- `backend/services/onboardingBankEncryption.js`
- `backend/services/onboardingStorage.js`
- `backend/services/onboardingService.js`
- `backend/utils/onboardingRules.js`
- `backend/tests/onboardingBankEncryption.test.js`
- `backend/tests/onboardingRoutes.test.js`
- `backend/tests/onboardingRules.test.js`
- `backend/tests/onboardingStorage.test.js`
- `frontend/src/pages/Onboarding.jsx`
- `frontend/src/components/onboarding/OnboardingCharts.jsx`
- `frontend/src/components/onboarding/OnboardingProfileSteps.jsx`
- `frontend/src/components/onboarding/OnboardingTemplateEditor.jsx`
- `frontend/src/components/onboarding/OnboardingLetterPreview.jsx`
- `frontend/src/utils/onboardingPdf.js`

## Modified Files

- `PROJECT_PROGRESS.md` - record Recruitment features, endpoint inventory, testing, and remaining work
- `backend/server.js` - mount recruitment routes and initialize recruitment indexes
- `backend/controllers/employeeController.js` - reuse shared employee provisioning for existing employee creation
- `backend/package.json` - add built-in Node test runner script
- `backend/package.json` and `backend/package-lock.json` - update Sharp to patched version 0.35.6
- `backend/controllers/profileController.js` - route profile image processing through the tested Sharp service
- `backend/server.js` - mount Performance APIs and initialize Performance model indexes
- `frontend/package.json` and `frontend/package-lock.json` - add `eslint-plugin-react` and update Sharp to 0.35.6
- `frontend/eslint.config.js` - account for Framer Motion imports referenced as JSX members
- `frontend/src/App.jsx` - lazy-load Dashboard and use exact lowercase filename
- `frontend/src/pages/dashboard.jsx` - lazy-load modules and charts; render Recruitment and Performance from the existing dashboard navigation
- `frontend/src/pages/Recruitment.jsx` - lazy-load pipeline, analytics, candidate drawer, and offer preview
- `frontend/src/components/dashboard/Sidebar.jsx` - add role-aware Recruitment navigation
- `PROJECT_PROGRESS.md` - document the Performance module, APIs, model relationships, tests, and remaining work
- `frontend/src/index.css` - add scoped Recruitment dark-mode styling
- `frontend/src/pages/Tasks.jsx` and `frontend/src/components/tasks/{TaskBoard,TaskCard,TaskDetails,TaskForm,TaskList}.jsx` - match task utility import casing
- `backend/server.js` - mount protected Learning APIs and public certificate verification
- `backend/.env.example` - document `LEARNING_STORAGE_DIR`
- `backend/.gitignore` - exclude private Learning uploads
- `backend/controllers/learningController.js` - implement LMS workflows and authorization
- `backend/utils/learningRules.js` - validate access, progress, quizzes, certificates, feedback, and sessions
- `backend/routes/learningRoutes.js` - register protected Learning endpoints
- `backend/tests/learningRules.test.js` and `backend/tests/learningRoutes.test.js` - cover rules and route/controller registration
- `frontend/src/pages/dashboard.jsx` - connect Learning module through existing dashboard navigation
- `frontend/src/App.jsx` - lazy-load public certificate verification
- `frontend/package.json` and `frontend/package-lock.json` - add `qrcode` for certificate QR codes
- `frontend/src/pages/Learning.jsx` - move `savePreferences` to component scope so the preference form handler is accessible and lint-clean
- `backend/server.js` - register onboarding APIs and initialize onboarding model indexes
- `backend/models/Task.js` - add optional unique onboarding-checklist integration reference
- `backend/controllers/onboardingController.js` - keep assigned manager tasks/probation reviewers synchronized and redact private requirement state from manager detail responses
- `backend/controllers/onboardingPeopleController.js` - expose whether active policies are assigned to the employee's onboarding
- `backend/utils/onboardingRules.js` - validate onboarding profile/workflow rules and manager response redaction
- `backend/tests/onboardingRules.test.js` - cover profile validation, completion rules, and private manager response fields
- `backend/.env.example` and `backend/.gitignore` - document onboarding storage/key settings and exclude private onboarding uploads
- `frontend/src/pages/dashboard.jsx` - lazy-load Onboarding and connect its navigation callback
- `frontend/src/pages/Recruitment.jsx` - provide an explicit, separate transition from converted employees to onboarding
- `frontend/src/components/dashboard/Sidebar.jsx` - add Onboarding navigation
- `PROJECT_PROGRESS.md` - document onboarding scope, APIs, data models, configuration, and test results

## Testing Results

| Check | Result |
|---|---|
| Backend automated tests | Passed: 16/16, including Performance scoring, validation, anonymous-feedback threshold, access rules, and in-memory Sharp processing |
| Backend JavaScript syntax check | Passed for Performance controllers, routes, access service, rules, tests, and server |
| Backend route/controller import check | Passed for Performance route/controller modules without connecting to MongoDB |
| Frontend lint | Passed: `npm run lint` |
| Frontend production build | Passed with no Vite chunk-size warning; Performance page and charts are separate lazy-loaded chunks |
| VS Code Problems diagnostic | Fixed TS1261 by matching `App.jsx` import casing to `pages/dashboard.jsx`; production build and lint pass afterward |
| Import path/casing scan | Passed for all relative frontend and backend imports; corrected Dashboard and Task utility casing |
| Sharp compatibility | `0.35.6` supports the installed Node 20.20.2 runtime; generated-image tests verify WebP output, 400x400 resize, and unsupported-format rejection |
| Frontend production dependency audit | Passed: zero vulnerabilities with `npm audit --omit=dev` |
| Backend dependency audit | Two critical MongoDB driver advisories and two moderate nodemon/minimatch development advisories remain; no force upgrades were run |
| Database/API runtime integration | Not run; no MongoDB records were read or changed. Use a disposable replica-set database for end-to-end testing because action-item Task creation uses a transaction |
| External email/offer delivery | Not configured or attempted; offer approval and PDF download are local workflows only |
| Learning frontend lint | Passed: `npm run lint` |
| Learning frontend production build | Passed: `npm run build`; generated Learning and chart chunks |
| Backend automated tests after Learning additions | Passed: 27/27, including LMS business rules, route registration, and private upload validation |
| Learning API runtime integration | Not tested; no MongoDB records were accessed or changed |
| Learning browser/mobile/dark-mode interactions | Not tested; no browser visual run was performed |
| Onboarding backend automated tests | Passed: 38/38, including private bank encryption/storage and manager-response redaction |
| Onboarding frontend lint/build | Passed: frontend ESLint and production Vite build |
| Onboarding database/browser integration | Not tested: no MongoDB records or live role accounts were accessed |

## Remaining Development Work

1. Manually exercise Recruitment workflows with isolated test accounts and a non-production MongoDB replica set; verify role boundaries, upload/download, interview conflicts, approvals, and conversion.
2. Move the frontend API base URL to `VITE_API_URL`.
3. Restrict Manager employee and department data to their department in existing directory APIs.
4. Add pagination and consistent filtering/sorting to remaining non-Recruitment list APIs.
5. Implement secure forgot/reset password workflow if approved.
6. Manually exercise Learning workflows with isolated test accounts and a disposable MongoDB replica set; verify role boundaries, enrollments, grading, uploads/downloads, sessions, and certificate verification.
7. Implement Reports, Helpdesk, and Notifications modules.
8. Connect AI Assistant or remove the incomplete entry.
9. Add centralized error response handling and audit logging across existing modules.
10. Add automated tests for existing modules and browser-level Recruitment and Learning workflows.
11. Review compatible MongoDB Node driver and nodemon/minimatch updates to resolve remaining backend advisories without forced upgrades.
12. Reports remains an unimplemented sidebar placeholder; no Reports page exists to lazy-load.
13. Performance Manager scope relies on the existing `Department.head` assignment because the User model has no individual reporting-manager field; ensure department heads are maintained before expecting team access.
14. Onboarding bank submission remains unavailable until `ONBOARDING_BANK_ENCRYPTION_KEY` is configured securely.
15. Onboarding workflows still need end-to-end testing against a disposable MongoDB replica set and browser checks using isolated Admin, HR, Manager, and Employee accounts; no live database data was accessed or changed.
