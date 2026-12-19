# VividNex HRMS validation

Checks on 17 December 2026 used Node 20.20.2, synthetic inputs and temporary storage. The production application server was never started against a configured database. No production email, payment or deployment was attempted.

## Hosted verification on 19 December 2026

The [deployment report](FINAL_DEPLOYMENT_REPORT.md) records live Chrome route and login checks, HTTPS health and readiness, API origin and access tests, the dedicated Atlas snapshot transaction, preview-only employee invitations and the private document download across restart and redeploy. Delivery and OTP-dependent journeys remain unverified on Render.

## 19 December 2026 local verification

The [deployment report](FINAL_DEPLOYMENT_REPORT.md) supersedes earlier release notes. Node 20.20.2 passed 107 backend tests, syntax checks across 215 backend JS files, 173 application imports and static analysis. Frontend lint and build passed. The full local command is below. Run it from the workspace root with installed dependencies, a compatible cached MongoDB binary and Chrome. Remove QA_CHROME for installed Playwright Chromium.

```sh
npm --prefix backend test
node qa/static.js
node qa/config.js
node qa/checkDocs.js
npm --prefix frontend run lint
npm --prefix frontend run build
QA_VOLUME=1 QA_PRODUCTION=1 QA_ALL_ROLES=1 QA_DIST=frontend/dist QA_CHROME=1 node qa/isolated.js
```

The production build defaults to /api. Use that prefix for isolated testing. QA_PRODUCTION launches server.js and the admin script from a temporary directory with explicit synthetic environment values and its own loopback database. The API test uses a local proxy and switches synthetic addresses before Chrome so both clients exercise real IP limits. Mocked rejection messages and conversion conflicts are intentional. No external delivery is attempted. A separate HTTPS Chrome probe verified cross-site and same-site login, access, logout and revocation using temporary loopback origins. The four-role Chrome pass covered 101 sidebar visits. The Chrome account flow uses a synthetic server challenge, submits credentials and reloads the dashboard. Other sidebar visits use cookies from the fixture login API.

## Render preparation

The focused storage, mail and configuration tests passed (18 cases). `QA_GRIDFS=1 QA_PRODUCTION=1 node qa/isolated.js` passed with a disposable replica set, including multi-chunk file round trips across a database reconnect, pre-existing local keys, cross-scope denial and partial-upload cleanup. The API checks used GridFS for attachments. Brevo was mocked. Frontend lint and a build with the intended hosted API prefix passed. See the deployment report for live evidence.

## Earlier reproduction instructions

Run npm ci separately in backend, frontend and qa in a clean checkout with a compatible Node runtime. These commands assume dependencies are installed. The independent QA package can download a MongoDB binary for the first run. It launches a single disposable replica-set member, initializes model indexes and rejects any connection URI other than the generated loopback test database. Use an isolated CI runner.

```sh
npm --prefix backend test
node qa/static.js
npm --prefix frontend run lint
npm --prefix frontend run build
node qa/isolated.js
VITE_API_URL=/api npm --prefix frontend run build -- --outDir ../qa/artifacts/dist
QA_DIST=qa/artifacts/dist QA_CHROME=1 node qa/isolated.js
```

For bundled Chromium, install it using the Playwright CLI in qa and omit QA_CHROME. Set QA_SCREENSHOTS to a disposable output directory for synthetic captures. The original navigation test uses cookies from the login API. The expanded Chrome account test also submits the login form. It blocks requests outside the temporary origin. No Atlas URI or real account is required.

## Evidence

- Step 61 rerun passed 55 tests, 20 document route entries, syntax, lint and build. The expanded suite reached 77 passing tests at Step 81. Each intervening module passed backend tests, frontend lint and production build after fixes.
- The undefined-variable scan covered 149 backend source files at Step 81. Module imports were checked without listening or loading a database.
- Playwright with local Chrome navigated 27 Admin modules at 1360 × 844 and 22 Employee modules at 390 × 844 with dark mode. The run checked module loading, runtime exceptions, failed responses, viewport overflow and cache contents. Only the static offline page was cached. Selected screenshots were inspected. A page load does not establish every control or workflow works.
- The isolated suite created Admin, HR, Manager and two Employee accounts. A first run caught a missing default for the survey closed flag. Browser testing exposed an undefined Department reference in onboarding options. Static analysis found an additional undefined manager helper in probation review. All three were corrected and retested. Earlier checks also found an undefined policy variable, stale file sharing permissions, verification remaining after expiry edits and a lint failure in the export sanitizer.
- Generated a small synthetic PDF and verified local skill extraction. No real applicant files were used.

| Area | Coverage beyond lint and build | Outstanding checks |
|---|---|---|
| Authentication, profile, settings | Employee ID and email login, protected profile, recovery token replay and session revocation | Challenge accessibility, physical authenticator and email delivery |
| People and departments | Cross-team manager directory filter, chart cycle, onboarding options, probation lookup | Transfers, reassignment races, high-volume search |
| Attendance, calendar, leave, rosters | Overnight correction in transaction, self-approval denial, duplicate shifts, closure query and leave calculations | Full leave approval and cancellation, overnight checkout, shift moves, holiday imports |
| Payroll, expenses | Paise math, expense approvals, independent pay review and edit lock | PDF visual review, period closing, duplicate settlement, statutory review |
| Tasks, recruitment, performance, learning | Existing rule, storage and scoring tests, PDF extraction and module navigation | Full job to hire, grading, review cycles and assignment workflows |
| Onboarding, offboarding | Rules, private storage, encryption, scoped policy retrieval and route checks | Full exit, final settlement, payroll isolation and deactivation |
| Documents, notifications | Synthetic private PDF upload, preview, cross-owner denial, verification reset, concurrent notification deduplication, mark-all, repeated event and reminder scans | Archive, large files, reconnect, email provider, device notifications |
| Reports, forecasts | Scoped report API, suppression, backtest and insufficient history | Large queries, spreadsheet program interoperability, print pagination |
| Helpdesk, engagement, assets | Private notes, ticket ownership, duplicate poll denial, small cohort, conflicting assignment | SLA lifecycle, warranty and exit return evidence |
| Assistant, workflows, privacy | Scoped leave answer, manager-only data restrictions, queue permission and activity metadata | External model, stored prompts review, stale reminder actions, audit durability |
| PWA and integrations | Navigation and offline cache allowlist, ICS escaping | Installation on hardware, synchronization and provider credentials |

## Release decision

Training use only. Integration checks cover the paths listed above. Security review, dependency review, disaster recovery, full accessibility, end-to-end role coverage, production configuration, provider tests and load tests remain open. Do not treat a passing build as release approval.

## Deployment preparation follow-up

The suite reached 78 passing backend tests with the environment checks. The source scan covered 150 backend files. Both npm audits returned zero reported vulnerabilities after the backend upgrade to Mongoose 9.13.6 and nodemon 3.1.11. The synthetic API and Chrome suite was rerun with the new driver and exercised liveness and readiness before and after a MongoDB connection. The Compose and workflow YAML files parse. Docker is absent on this host. No remote build or deployment was run.

## Continuation checks

80 backend tests, lint and production build passed. Disposable API runs exercised document replacement, manager archive denial, compliance changes on verification and archival, SSE reconnection, weekly rotations, duplicate refusal, colleague consent and independent swap approval, report suppression and celebration consent withdrawal. The 49 browser visits passed on the build before the celebration preference wording change. The final calendar changes were checked through the API and unit tests. Workbook XML checks verified formula-like labels remain inline text and negative values remain numeric.

## Steps 62–65 follow-up

81 backend tests, lint, builds and 49 Chrome visits passed for each of the four milestones. API tests cover a 72-hour checkpoint gap, one recovered event over two passes, five survey respondents, five departures from ten, manager denial, 26 paginated tickets, stale claim versions, private receipt checks and claim reservation before independent pay approval. The browser also exercised the closed survey report form. The settlement recording branch remains untested. No payment or external email was initiated.

## Steps 66–83 continuation

The suite reached 84 backend tests. The static scan covered 157 backend JavaScript files before the final reference refresh. Each milestone included a production build, frontend lint, isolated API checks and Chrome validation. The browser runs from Step 66 used the affected modules with an authorized fallback for the employee where needed. Step 81 reran all 27 Admin and 22 Employee pages. The first full run caught ambiguous date labels in Rosters. The rerun passed after the calendar field was renamed First visible day.

- Tested next-day leave against an overnight shift, manager access after a transfer, reward approval and replay, private invoice upload and retrieval, chart fit and SVG contents, regional eligibility and blocked cross-team ICS access.
- Tested the optional login challenge via synthetic API fixtures, image refresh in Chrome, normalized time import validation and independent review, bulk payroll conflicts, revision history, half-day leave approval and cancellation.
- Checked assigned and withdrawn policy versions, generated DOCX evidence, workflow recovery, cohort quality checks and signed activity verification. Chrome downloaded a real XLSX workbook and checked the report data. The mobile drawer wrapped keyboard focus and returned it after Escape. Offline navigation displayed the static fallback without employee text.
- Actual SMTP, external AI, identity services, device synchronization, live payroll, deployment and hosted CI remain excluded. Manual hardware installation, screen-reader review, sustained load and full independent security testing remain outstanding.

For a focused browser rerun, set QA_MODULES to comma-separated exact menu labels that include a visible page for both roles. Omit it for the full suite. Use the isolated build and database instructions above.

## 18 December 2026 follow-up

Document recovery validation passed after the interrupted hold/history work: the targeted document suite passed 12/12, and the isolated MongoDB replica-set suite passed original/replacement version downloads, cross-owner denials, HR/Admin hold/release, rejection/resubmission decisions and archive protection. The suite also confirmed history metadata contains no storage keys. Docker remained unavailable.

The default production build, isolated API build, frontend lint, static scan of 160 backend files and configuration checks passed. The last full Chrome run visited 27 desktop Admin and 22 mobile Employee pages. It included choosing a skills benchmark and checking an empty cohort. The isolated API verified the five-person minimum, rejected an invalid benchmark and checked that only month and count were returned. Stored skills reflect latest assessments, so this view has no forecast.

The synthetic API also covered competing reviews, muted workflow reminders without an inbox write, transferred manager receipt denial, stale payroll reservation rollback, concurrent leave and roster approval, policy edits, activation replay, TOTP and recovery code reuse. A duplicate import broke the first run of the expanded test script. Consolidating the imports fixed it. Run `node --check qa/isolated.js` before starting the replica set.

The mail follow-up reached 86 passing backend tests. The new test parses in-memory Nodemailer JSON for activation and reset links, checks fragment preservation and HTML escaping, and checks rejection of non-web, malformed and credential-bearing actions. This does not verify mail delivery. All previously stated manual and provider limitations still apply.

The final roster regression issued simultaneous approvals from opposite sides of the same swap. One returned HTTP 204 and the other 403. Both participants received the expected shifts and neither retained a pending swap. The complete isolated API suite and targeted Chrome visits passed after both follow-ups (Settings and Dashboard for mail, Rosters and Dashboard for swaps, each in both layouts).
