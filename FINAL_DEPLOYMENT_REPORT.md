# VividNex HRMS deployment report

**19 December 2026 · Live college demonstration. External email is disabled.**

Open the [frontend](https://vividnex-hrms-frontend.onrender.com) and use the demo Admin account. The Admin was created once through the existing bootstrap script. Its password was entered locally and is absent from the repository and service settings. The test session was signed out.

| Resource | Verified deployment |
|---|---|
| GitHub | `7fb758b` on main. Subsequent handoff edits are documentation only. |
| Render static site | Reused the existing service. Root `frontend`, build `npm ci && npm run build`, publish `dist`. The production bundle uses [the hosted API prefix](https://vividnex-hrms-backend.onrender.com/api) with credentials. API operations live below that prefix. |
| [Render web service](https://vividnex-hrms-backend.onrender.com) | Created one free Singapore service after confirming none existed. Root `backend`, Node 22.24.0, `npm ci`, `npm start`, platform port, readiness path `/ready`. Frontend auto-deploy is enabled. API deploys are triggered explicitly for verified revisions. |
| API probes | [Liveness](https://vividnex-hrms-backend.onrender.com/health) and [database readiness](https://vividnex-hrms-backend.onrender.com/ready) returned HTTPS 200 after deployment and again after removal of temporary database access. |
| Database | Atlas M0 replica set in the dedicated VividNex HRMS project, database `vividnex_hrms`. TLS, driver ping, read-only snapshot transactions and the hosted database connection passed. Development points to a different Atlas project. |
| Storage | `DOCUMENT_STORAGE_PROVIDER=gridfs`. One private synthetic PDF was downloaded, the service restarted and redeployed, and the downloaded bytes still matched. |
| Mail | `MAIL_MODE=preview` by request. No production Brevo API key or SMTP password was installed. No live email was sent. Keep this mode until exposed credentials have been replaced and delivery is authorized. |

## Hosted acceptance checks

- **Routing.** Installed and read back the [Render rewrite](https://render.com/docs/redirects-rewrites) from `/*` to `/index.html`. Chrome direct navigation and refresh returned HTML with HTTP 200 for `/`, `/dashboard`, `/activate`, `/forgot-password`, `/locker-return` and a synthetic certificate path. Synthetic fragments displayed the OTP and new-password forms. An unauthenticated dashboard visit returned to login.
- **Authentication.** Server CAPTCHA loaded as a non-cacheable PNG and the interactive Admin login succeeded. The browser received a Secure, HttpOnly, SameSite=None session cookie. Profile and dashboard requests succeeded before and after refresh. Logout returned 200 and cleared the cookie and server session. Credentialed preflight returned 204 with the exact frontend origin. Empty login requests with missing or foreign origins returned 403.
- **Permissions.** Anonymous profile, employee, Admin user and document requests returned 401. Authenticated Admin actions succeeded. HR, Manager and activated Employee role comparisons remain covered by isolated tests only.
- **Employee creation.** One synthetic employee was created through the hosted API. Dashboard totals reflected the new pending account. The hosted invitation contained the correct frontend origin. Regeneration replaced the link, reset its 24-hour lifetime and accurately reported no delivery. There is no live OTP. Keep the employee pending and regenerate after enabling delivery. Do not create a duplicate.
- **Files.** The hosted API returned 201 for a private upload, withheld the storage key and served the same file across a restart and fresh deployment. The demo employee and synthetic file were retained. No existing records were deleted or migrated.
- **Runtime.** The first API build succeeded and startup validation correctly stopped on missing database and mail settings. After setup, Render reported the release live. The in-app notification worker updated its database checkpoint. Filtered logs showed a database connection and listener startup without critical errors in the configured deployments. Authenticated Chrome recorded zero page, console or server errors. Anonymous checks produced an expected 401 on the protected profile and 404 for an invalid certificate.
- **Untested live.** Brevo acceptance and mailbox receipt, hiring conversion mail, OTP issuance, resend, lockout, expiry, activation, Employee login, reset mail and password redemption await authorized delivery. The earlier simulated tests below describe their local coverage. AI, SSO, DigiLocker, DocuSign, external calendar publishing and attendance import are off. No payment or paid service was initiated.

## Credentials and network

The target had zero collections before startup. There was no Admin, reserved bootstrap ID or encrypted data. Verified the dedicated account had only readWrite on the target database, rotated its password and saved the encoded TLS URI to the backend. Added only the two shared Singapore /24 ranges supplied by [Render](https://render.com/docs/outbound-ip-addresses) to the [Atlas project access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/). Removed the temporary single workstation address after setup. All earlier entries remain and no global IPv4 rule was added.

Development uses a separate Atlas project. The Atlas role listing and authenticated session both confirmed that the local database user has only readWrite on the HRMS database. Its password was rotated separately and the ignored backend environment file was updated with owner-only access. The replacement credential passed a TLS ping and role check. The reloaded development process returned ready on port 5001. Local mail now defaults to preview so background jobs cannot use the old mail key.

Generated independent production JWT, activity signing, MFA, bank encryption and survey keys. Keep these stable and back them up securely before storing important data. Bootstrap values were passed only to the one-time script. `JWT_EXPIRES_IN` is unused. The application uses one-day or seven-day sessions. The API trusts one proxy hop, enforces the exact client origin for writes and enables server CAPTCHA. Test client IP attribution before changing proxies. Chrome was verified. Other browsers may restrict [cross-site cookies](https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/Third-party_cookies).

A bounded review of the available Git history, working files and built JavaScript found no confirmed secret matches. The reported exposures came from outside that evidence. The old JWT is excluded from Render. Revocation of the exposed [Brevo key](https://help.brevo.com/hc/en-us/articles/209467485-Create-and-manage-your-API-keys) and [Gmail app password](https://support.google.com/accounts/answer/185833) is unconfirmed. Retire both at the providers. Gmail needs no replacement for this deployment. Never publish secret values or invitation fragments.

## Persistence and operating limits

| Workflow | Storage |
|---|---|
| Employee profile photos, candidate photos and résumés | MongoDB records, unchanged |
| Managed documents, onboarding files, policies, ticket attachments, expense receipts and asset evidence | Shared private storage with GridFS for new files |
| Learning resources, thumbnails, assignments and exit evidence | Private GridFS files in distinct namespaces |
| Certificates and payslips | Generated PDF downloads from stored data |

The Azure Blob adapter covers new managed library versions only. GridFS covers all three former local roots without a paid disk. Old local files still require their original paths and old Azure keys require container access. No old files were moved. Include both `hrmsPrivate.files` and `hrmsPrivate.chunks` in any database backup. Persistence across a restart is separate from disaster recovery. Backup and restore have not been rehearsed.

[Render Free](https://render.com/docs/free) sleeps after 15 idle minutes, so the first request can be slow and scheduled scans pause. The workspace shares 750 free instance hours per month. The filesystem is ephemeral. [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) limits total storage to 0.5 GB, shared by files, data and indexes. Keep uploads small and monitor usage. This deployment is for synthetic classroom data.

## Reopening mail testing

Keep preview until a fresh Brevo key and verified sender are available. The backend has a production recipient restriction matching the approved test mailbox. Preserve that restriction for any live test. After approval, supply only the new backend key, select Brevo, redeploy and verify acceptance and actual receipt. Regenerate the pending invitation and test activation and recovery before relying on those workflows. See [provider setup](docs/PROVIDERS.md) and [the next actions](NEXT_ACTIONS.md).

## Earlier local validation

The following evidence predates hosting. The deployment and live findings above supersede the earlier release decision.

## Verification evidence

| Check | Result in this session |
|---|---|
| Backend | Initial 102/102 tests passed. Final `npm --prefix backend test` passed **107/107**, zero failed, cancelled or skipped. All 215 project JavaScript files under backend passed `node --check`, excluding dependencies. All 173 application modules loaded. The static undefined-variable scan passed on those 173 files. |
| Routes and configuration | Registered route inventory regenerated for **395 operations, 85 models and 138 relationships**. Configuration and documentation checks passed. The Compose and workflow checks parse YAML. |
| React and Vite | `npm --prefix frontend run lint` and `npm --prefix frontend run build` passed. Vite transformed 3,793 modules. Chrome exercised the built assets with the local `/api` prefix. |
| Database | Isolated replica-set suite passed including index initialization, transactions, concurrent approvals, rollback, duplicate checks and volumes of 100, 1,000 and 5,000 synthetic employees. Volume cases cover directory paging, manager scope, stats, reports and workbook totals. These are functional checks, without sustained concurrent load. |
| Browser | **101 role and page visits** passed in local Chrome. HR visited 27 modules at 1280 px, Manager 25 at 768 px, Admin 27 at 1360 px and Employee 22 at 390 px in dark mode. The suite checks navigation, HTTP and runtime errors, viewport overflow, focus, offline fallback and the cache allowlist. |
| Production process | Ran the real `node server.js` entry point in production mode on loopback with a temporary working directory and synthetic environment. Checked bootstrap twice, configured port, health, readiness, preflight, credentialed CORS, missing and foreign Origin denial for writes, cookie flags, invalid JWT, logout, revocation and SIGTERM shutdown. Disconnected readiness returned 503 in the isolated API suite. |
| Browser cookies | A separate temporary HTTPS probe used the real Express app and Chrome with a disposable certificate trusted for the test. Across localhost ports and between localhost and 127.0.0.1, login, profile, logout and profile returned **200, 200, 200, 401** with cross-site mode enabled. This checks one local Chrome policy. Real certificates, browser privacy settings and Render proxy behavior still require hosted validation. |
| Dependencies | npm audit reported zero known vulnerabilities for backend, frontend and QA. Offline `npm ci --dry-run --ignore-scripts` passed on temporary manifest and lockfile copies. Builds and tests used installed dependencies on Node 20.20.2. A clean Render Linux build, Docker and hosted CI were not executed. |

See [test commands and historical evidence](TEST_REPORT.md). The combined run used `QA_VOLUME=1 QA_PRODUCTION=1 QA_ALL_ROLES=1 QA_DIST=frontend/dist QA_CHROME=1 node qa/isolated.js`. The two local database names used by that command are guarded by generated loopback URIs. The test server accepts no external database option. The separate HTTPS probe was a one-time local check.

## Bugs found and fixed

- **Activation test drift.** The original integration run failed with HTTP 400 because the fixture supplied no OTP. The replacement exercises the real password and OTP checks. The first browser recovery run then consumed the same IP quota as the API fixtures. Separate test client addresses now exercise unchanged server limits. The API suite explicitly checks 429 responses.
- **Brevo migration.** Notification preferences still required SMTP while the UI advertised delivery. Settings mislabeled Brevo as SMTP. Both now use the selected service. Configuration identifies Brevo errors, the example and Compose expose the required names, and delivery requires HTTP 201 with a nonempty message ID. Redirects are rejected. Preview returns false for activation, sends no OTP and cannot produce a success notification.
- **Employee creation.** A rejected mail promise could enter the creation error handler after persistence. Creation now preserves HTTP 201, the existing account and the authorized recovery link even on mail failure. The form shows a delivery warning. Changing the mailbox clears outstanding reset and activation credentials. Validate a single address, and regenerate a pending invitation after an address change.
- **Recruitment.** Accepted internship offers used the job value `Internship` where employee validation expects `Intern`. Conversion now maps the value, checks references and uses the committed transaction result for a single post-commit send. Missing confirmation or a malformed ID fails validation. The original in-progress post-commit delivery work was retained.
- **Employee UI.** The hard-coded department list omitted newly created departments. The filter and employee form now include the authorized department response, retaining the existing choices and current employee value. The resend UI requires explicit confirmation. Existing branding, layouts and theme controls remain in place.
- **Authentication and hosting.** Strict-only cookies prevented cross-site sessions. A production-only opt-in now controls creation and clearing consistently, with origin checks on unsafe methods. Missing login payloads receive validation errors. The production build defaults to `/api` when no URL is supplied. The server uses the injected port and defaults to all IPv4 interfaces. Bootstrap waits for unique indexes and supports an explicit admin name.
- **Reference drift.** The old catalogue omitted resend and the activation OTP field. The revised API and database references include them. The hosting rewrite was subsequently applied and verified.

## Mail, activation and recovery

| Scenario | Observed result with synthetic accounts |
|---|---|
| Direct creation and conversion | Automatic request to the mocked Brevo endpoint included the intended database address, sender, text, HTML, private link and six-digit OTP. Accounts began inactive. A duplicate normalized address and repeat conversion were refused. |
| Transaction retry | Forced a transient MongoDB error after writing the account, offer and application. Two transaction attempts produced one committed employee, one converted offer, one hired application and one outbound request with the committed link. This guarantee covers callback retries. There is no durable outbound queue for a process crash after commit. |
| Preview, rejection and incomplete responses | Verified false delivery status in preview, on a simulated HTTP 503 and on HTTP 201 without a message ID. Simulated failure after conversion preserved the account. Browser checks covered warnings for creation and conversion, plus confirmed regeneration. Expected failure logs contain no message payloads. |
| Expiry and resend | Verified the stored link deadline of 24 hours and the OTP interval of five minutes. Verified hashed storage, missing and incorrect codes, five failed attempts, lockout, expiry, 60-second cooldown, resend, attempt reset, successful activation, replay rejection and clearing of credentials. Expiry tests moved synthetic timestamps into the past. |
| Regeneration and authorization | Employee regeneration was denied. Admin and HR regeneration succeeded and replaced the previous link. An email edit invalidated an outstanding invitation. Manager creation and conversion were denied. |
| Recovery | Known and unknown account requests returned the same public response. The mock captured a reset link with a 15-minute lifetime in the implementation. API replay and previous-session rejection passed. Chrome completed request, reset, CAPTCHA login with the changed password and dashboard refresh. |
| Status semantics | `emailSent: true` means provider acceptance. It cannot guarantee mailbox arrival. A private link alone is insufficient for activation. On failure, fix delivery and regenerate through Employees. Do not repeat creation or conversion. |

## Module regression coverage

All visible sidebar entries were included for each tested role. The table distinguishes sampled workflow checks from page navigation. ESS and MSS permissions are exercised through employee and manager views.

| Modules | Additional coverage |
|---|---|
| Dashboard, Employees, Departments, Organization, Settings, Privacy | Counts and paging, department creation and duplicate denial, manager scoping, synthetic employee form and invitations, SVG export, server challenge, TOTP, password renewal, recovery code reuse, signed activity and redaction |
| Attendance, Leave Management, Rosters, Calendar | Overnight corrections, leave caps, half-day approval and cancellation, leave and roster collisions, rotations and swap approvals, closure and calendar scope |
| Payroll and compliance, Expenses | Draft conflicts, revisions, journal balance, receipt isolation, reservation rollback and independent review locks. Statutory correctness, settlement and payment execution were outside the checks. |
| Recruitment, Onboarding, Offboarding and My Exit | DOCX evidence extraction, access denial, accepted offers through hire, onboarding options, probation, bank encryption and file storage tests, exit rules. Full interview, clearance and exit settlement journeys remain manual. |
| Performance, Learning, Tasks, Workflows, Notifications | Rule and scoring tests, private learning storage, task reminder recovery, approval conflicts, muting, alert opt-in, deduplication and event stream reconnection. Full review and course grading journeys remain open. |
| Documents, Helpdesk, Assets, Engagement | Uploads, versions, download permissions, history, holds, verification and archive, private ticket notes, invoices, assignment conflicts and survey privacy |
| Reports, Trends, AI Assistant | Scoped reports and actual XLSX download, aggregation thresholds, skill benchmarks, local scoped answers. External AI was disabled. |

## Earlier workspace file inventory

The list covers the original local review and the pre-existing in-progress edits retained in the same working tree. Generated builds and temporary test data are excluded.

- **Project root** — `DEVELOPMENT_ROADMAP.md`, `FINAL_DEPLOYMENT_REPORT.md`, `FINAL_PROJECT_STATUS.md`, `NEXT_ACTIONS.md`, `PROJECT_PROGRESS.md`, `README.md`, `TEST_REPORT.md`, `compose.yaml`
- **backend** — `.env.example`, `server.js`
- **backend/config** — `environment.js`, `sessionCookie.js`
- **backend/controllers** — `activationController.js`, `authController.js`, `employeeController.js`, `profileController.js`, `recruitmentController.js`
- **backend/routes** — `authRoutes.js`, `integrationsRoutes.js`, `notificationsRoutes.js`
- **backend/scripts** — `createAdmin.js`
- **backend/services** — `brevo.js`, `emailService.js`, `mailPreview.js`, `notifications.js`
- **backend/tests** — `environment.test.js`, `notifications.test.js`
- **backend/utils** — `recruitmentRules.js`
- **docs** — `API.md`, `ARCHITECTURE.md`, `AUTOMATION.md`, `DATABASE.md`, `DEPLOYMENT.md`, `ENDPOINTS.md`, `FEATURES.md`, `PROVIDERS.md`, `openapi.json`
- **frontend** — `.env.example`
- **frontend/src/components/employees** — `EmployeeForm.jsx`, `EmployeeTable.jsx`
- **frontend/src/pages** — `ActivateAccount.jsx`, `Employees.jsx`, `Recruitment.jsx`
- **frontend/src/services** — `api.js`
- **qa** — `accountFlows.js`, `checkDocs.js`, `config.js`, `isolated.js`, `production.js`, `reference.js`

The Brevo and email service files were already present and untracked at intake. The cookie helper and two QA helpers are new. Ensure all five files accompany any authorized release. The initial work also included the employee table, recruitment and employee screens, controllers, mail, configuration and notification changes.
