# VividNex HRMS deployment report

**19 December 2026 · Deployment in progress. Hold real employee use.**

Render confirmed the existing static site uses main, frontend, npm ci && npm run build, dist and the intended API prefix. Installed the catch-all rewrite. Direct HTTPS checks returned 200 for dashboard, activation, password recovery, locker return and a synthetic certificate path. The dedicated HRMS Atlas project differs from local development. Use GridFS for new private uploads. Exposed mail and signing secrets must be replaced before use.

## Previous local review and original blockers

The following evidence predates this rollout.

The public frontend needs a history fallback. The backend, database access, mail sender and durable file storage still need hosting configuration and acceptance checks. No deployment, push, purchase, credential rotation, real email or production database operation was performed. Tests used generated accounts, temporary files, a disposable MongoDB replica set and a mocked Brevo HTTPS endpoint. The existing local environment file was preserved.

## Public frontend and launch blockers

Read-only requests to [the published site](https://vividnex-hrms-frontend.onrender.com) returned HTTP 200 at `/` and for the referenced JavaScript bundle. **`/activate`, `/forgot-password` and `/dashboard` all returned HTTP 404.** A link fragment never reaches the hosting server, so the missing route prevents the form from opening even with a valid token. The published bundle selected `https://vividnex-hrms-backend.onrender.com/api` and enabled credentials. This identifies the intended API prefix only. The pending backend hostname and live API have not been verified.

| Blocker | What clears it |
|---|---|
| Static site refresh and emailed links | In the Render static site's **Redirects/Rewrites** settings, add source `/*`, destination `/index.html`, action **Rewrite**. Keep any API handling ahead of the SPA rule. Recheck response status, page content and direct navigation. See [Render routing](https://render.com/docs/redirects-rewrites). |
| Authentication across two Render hosts | Confirm the actual API hostname and build prefix. Separate onrender.com subdomains are different sites under the [Public Suffix List](https://publicsuffix.org/list/public_suffix_list.dat). Use the cookie configuration below and test the target browsers. |
| Database access | Provision an authorized, transaction-capable Atlas database with TLS, application database user and restricted egress allowlist. No Atlas connection was made. |
| Private files | Provide durable, backed-up storage for all three local roots. Test persistence across restarts and redeploys before accepting uploads. |
| Account delivery | Verify the Brevo sender, configure server-only credentials and obtain approval for a synthetic mailbox test. Confirm both HTML and plain-text links retain their fragments. |
| Release artifact | The workspace contains uncommitted work. Include the new server configuration and both mail modules. A deployment sourced from the current commit alone would omit these changes. |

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
- **Reference drift.** The old catalogue omitted resend and the activation OTP field. The revised API and database references include them. The public hosting 404s remain unresolved until the Render dashboard change is authorized.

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

## Security and credential handling

- The root, backend and frontend ignore rules exclude local environment files. Private learning, onboarding and exit roots were checked with `git check-ignore`. No tracked private uploads or credential files were found. The local scan covered the one commit available in this repository. The example files contain no configured secrets.
- A local comparison of sensitive environment values and common credential patterns against the working files, local Git history and built assets produced no match. The published entry bundle had no match for checked local values. Values were not printed. This is a bounded scan of available files and history. It cannot establish what may have appeared in other repositories, pasted material, provider logs or dashboards.
- **Local delivery risk addressed.** The existing development settings enabled a wide SMTP recipient override, which Brevo previously inherited. The Brevo adapter now accepts only `BREVO_TEST_RECIPIENT` in development, falling back to the single legacy `SMTP_TEST_RECIPIENT`. Production addressing is unchanged. The original SMTP transport still honors its explicit development flags. For ordinary local work use preview mode. A designated mailbox can still receive real mail. No local environment values were changed.
- **No specific leaked credential was confirmed by these checks.** Use separate production secrets. The ignored configuration includes legacy SMTP credentials. Retire the old Gmail app password once the migration is accepted and revocation is authorized. If previously exposed, rotate `BREVO_API_KEY`, the Atlas user password in `MONGO_URI`, `JWT_SECRET` and any exposed SMTP or bootstrap credentials. Plan data migration before replacing encryption keys. No credential was changed.
- JWT verification requires HS256, the active database session and an enabled, activated, nondeleted user. The server uses HttpOnly cookies with Secure in production. The activity log stores route templates. Keep request bodies, fragments, authorization headers, cookies and OAuth query strings out of proxy and application logs. Only authorized creation and regeneration views should display invitation links.
- Review access, recovery, payroll policy, backups and monitoring before introducing real data. npm audit and the regression suite do not establish a full security or compliance assessment.

## Render configuration

### Mandatory for this rollout

| Scope | Names and settings |
|---|---|
| Backend web service | Root `backend`, Node runtime, build `npm ci`, start `npm start` which runs `node server.js`. Use a supported runtime consistent with CI, such as Node 22. Set `NODE_ENV=production`. Let Render supply `PORT`. Leave `BIND_HOST` unset for `0.0.0.0`. Use `/ready` for the [health check](https://render.com/docs/health-checks) and `/health` for liveness. See [Render web services](https://render.com/docs/web-services). |
| API startup | `MONGO_URI` with the intended database name, a unique high-entropy `JWT_SECRET` of at least 32 bytes, and `CLIENT_URL=https://vividnex-hrms-frontend.onrender.com` without a trailing slash. Change the origin if using a custom frontend domain. The code uses one-day JWTs or seven days for remembered logins. `JWT_EXPIRES_IN` is unused. |
| Frontend static site | Root `frontend`, build `npm ci && npm run build`, publish `dist`. Set public `VITE_API_URL` to the confirmed HTTPS backend prefix ending in `/api`, without a trailing slash. Rebuild after any change. Use `/api` only with a working same-origin proxy. Never put secrets in Vite variables. |
| Cross-site hosts | For the separate Render hostnames, use `COOKIE_SAME_SITE=none` in production. Allow credentialed requests from the exact client origin. Axios and EventSource already include credentials. Writes require that Origin. Validate `TRUST_PROXY_HOPS` against the actual trusted chain for rate limiting. Use 1 only after confirming a single trusted hop. |
| Email-dependent workflows | `MAIL_MODE=brevo`, `BREVO_API_KEY`, `BREVO_FROM`. Register the sender and authenticate the domain. Verify transactional permissions and quota. The adapter posts over HTTPS to the [Brevo transactional API](https://developers.brevo.com/reference/send-transac-email). See [sender setup](https://developers.brevo.com/docs/send-a-transactional-email). Preview is suitable for isolated checks only. |
| Durable uploads | For example, mount a private disk at `/var/data`, then set `ONBOARDING_STORAGE_DIR=/var/data/onboarding`, `LEARNING_STORAGE_DIR=/var/data/learning` and `OFFBOARDING_STORAGE_DIR=/var/data/exits`. Set `DOCUMENT_STORAGE_PROVIDER=local` for the local library. Confirm read/write permissions and coordinated backup and restore. |

For broader browser compatibility, prefer HTTPS frontend and API hosts under the same registrable domain or a verified same-origin reverse proxy. Keep `COOKIE_SAME_SITE=strict` there. Preserve Origin and cookies, multipart limits and unbuffered notification streams. Some browsers restrict [third-party cookies](https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/Third-party_cookies) even with [SameSite=None and Secure](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie). Check login, refresh, logout and SSE on actual target devices.

**Free tier limitation.** [Render free web services](https://render.com/docs/free) spin down after 15 idle minutes, share a 750-hour monthly workspace allowance, lose local files on restarts or spin-down and block outbound SMTP ports 25, 465 and 587. Scheduled scans pause while asleep. HTTPS Brevo avoids these SMTP ports. [Persistent disks](https://render.com/docs/disks) require a paid service. Azure storage covers new managed library versions only. Learning, exits, onboarding, receipts, ticket attachments and other local files still need durable paths. A free service with temporary storage is unsuitable for real uploads. No service was purchased.

### Conditional requirements and optional integrations

| When used | Configuration |
|---|---|
| Initial administrator | One-time `ADMIN_EMAIL`, `ADMIN_PASSWORD`, recommended `ADMIN_NAME`. Remove after provisioning. |
| Onboarding bank details | `ONBOARDING_BANK_ENCRYPTION_KEY` must be 32 independent random bytes encoded as 64 hex characters or canonical base64. Back it up securely before collecting data. |
| Authenticator and security options | `MFA_ENCRYPTION_KEY` requires 64 hex characters representing a distinct 32-byte key. Preserve it for enrolled users. `ACTIVITY_SIGNING_KEY` needs at least 32 independent bytes for signed activity. `PASSWORD_MAX_AGE_DAYS` controls renewal. Set `LOGIN_CAPTCHA=true` for the three-minute server challenge and verify fonts and Sharp. With the flag off the visual check is client-side only. |
| Operational settings | `NOTIFICATIONS_ENABLED` controls background scans. Start with one API process. `FINANCE_REVIEWERS` lists approved HR or Admin employee IDs. `SURVEY_SECRET` should be stable. `ATTENDANCE_IMPORT` enables the review queue. |
| Optional external services | Keep `AI_ENABLED`, `SSO_ENABLED`, `HOLIDAY_PUBLISH`, `DIGILOCKER_ENABLED` and `DOCUSIGN_ENABLED` off until configured and approved. SSO requires a same-origin proxy. `AZURE_DOCUMENT_CONTAINER_SAS` is needed only with the Azure library provider. SMTP settings and local test overrides are unnecessary for Brevo. See [all variable names](backend/.env.example) and [provider instructions](docs/PROVIDERS.md). |

## Remaining deployment steps

1. Obtain authorization to publish the reviewed workspace and change hosting. Include the new files below, preserve unrelated edits and exclude local secrets, test output and private data. Confirm the approved runtime, hosting region and storage plan.
2. Add the SPA rewrite on the existing static site. Verify direct loads and refreshes of `/dashboard`, `/activate`, `/forgot-password`, `/locker-return` and certificate paths return the SPA. Test token-bearing links only through authorized synthetic accounts.
3. Prepare a separate staging database. Use a [transaction-capable MongoDB deployment](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/) with a least-privilege database user and TLS. Obtain the backend service's regional ranges from **Connect → Outbound** and add those ranges to the [Atlas IP access list](https://www.mongodb.com/docs/atlas/connect-to-cluster/). [Render egress ranges](https://render.com/docs/outbound-ip-addresses) can be shared. Verify DNS, connectivity, indexes and transaction behavior. Avoid a global allowlist.
4. Configure the web service, storage mounts, keys, origin, cookies and Brevo as above. Confirm the backend hostname, build the frontend against the resulting API prefix and deploy only within the approved scope. Confirm `/health` and `/ready` return 200. Readiness checks the database connection, so test email and storage separately.
5. On an authorized **empty** target only, confirm no existing Admin or VN001. Supply the bootstrap variables through a secret manager and run `node scripts/createAdmin.js` once from `backend` with the target `MONGO_URI`. Use a unique password of at least 12 characters and at most 72 UTF-8 bytes. The script uses VN001 and a predefined name unless ADMIN_NAME is set. If an Admin exists it exits without resetting that account. Remove bootstrap variables and verify login. Never run this as the service start command.
6. With explicit permission, use a controlled synthetic mailbox for sender acceptance, receipt, fragment preservation, spam placement, expiry, resend, failed delivery and recovery. Exercise the real proxy and privacy settings across supported browsers. Check each role, private file access, durable storage after a restart, SSE, backup restoration and transaction rollback.
7. Review the evidence before any production cutover. If readiness, authentication, storage or delivery fails, stop the rollout and return to the last compatible build and configuration. Keep database, file and encryption key versions coordinated. Never restore a test backup over live data.

## Workspace file inventory

The list covers this review and the pre-existing in-progress edits retained in the same working tree. Generated builds and temporary test data are excluded.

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
