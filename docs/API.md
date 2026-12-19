# API guide

The current client uses /api. The same handlers are available through /api/v1. [All operations](ENDPOINTS.md) and [OpenAPI](openapi.json) cover registered routes, path parameters, access middleware and selected input shapes. Client generation requires additional response and request schemas. The operation list includes router-level access. For example, a session can reach a ticket update handler, but the handler still checks ownership and transitions.

## Examples for isolated accounts

All examples below describe synthetic inputs. Use the Axios instance in frontend/src/services/api.js. It sends cookies automatically. An ordinary UI must never read the JWT.

```js
const {data: session} = await api.post("/auth/login", {employeeId, password, remember: false})
const {data: profile} = await api.get("/profile")
const {data: result} = await api.get("/documents", {params:{page:1, limit:20, view:"starred"}})
```

Login returns success, message and a user summary, with the session set in a cookie. Profile returns user. Document list returns documents and pagination with page, limit, total and totalPages. Preview and download return bytes. Set responseType to blob for those requests.

| Example | Input | Response or effect |
|---|---|---|
| GET /notifications | page, archived and category query parameters | items, unread, prefs, categories, total |
| GET /notifications/stream | credentialed EventSource | SSE refresh messages. Refetch protected data |
| PATCH /notifications/all | no body | 204 after marking current inbox read |
| POST /reports | metric, group, from, to, optional arrays of departments and employee codes | label, scoped aggregate rows, options |
| POST /helpdesk | category, priority, description and optional multipart file | 201. Refetch ticket list to see assigned code |
| POST /expenses | kind, category, date, integer paise, center and purpose | 201 draft. Use returned actions from GET /expenses for later transitions |
| GET /rosters | from as YYYY-MM-DD | shifts and 31 days of eligible assignments |
| GET /calendar | start and end ISO days | authorized items, events, holiday dates and optional weekly offs |
| POST /corrections | date, start, end, minutes, reason | 201 request. A different eligible user must review |
| POST /assistant | question up to 500 characters | 201. GET the conversation to read messages |
| POST /recruitment/parse | HR multipart resume and optional job object ID | fields, evidence, supporting excerpts, missing terms. No save |
| GET /trends | optional metric, Skill gaps accepts benchmark 2–5 and returns no estimate | closed periods, rows and usable count. Estimate appears only with enough history |

Report example for a single calendar month using a synthetic training database

```json
{"metric":"Attendance","group":"Department","from":"2026-01-01","to":"2026-01-31","employees":[],"departments":[]}
```

Attendance sums working seconds. Late sums minutes on late rows. Overtime uses calculated shift minutes. Payroll totals net rupees, compensation totals gross rupees and reimbursements sum paise on reimbursed claims by creation month. Leave totals approved days by start date. Workforce counts active employees grouped by joining date. Hiring counts joiners and Exits counts completed processes. These are separate counts. Performance sums finalized scores. Training and Tasks sum progress points and Productivity counts completed tasks. Recruitment counts applications by distinct candidate threshold. Averages use records as the denominator. Salary metrics are HR/Admin only. Groups require five distinct subjects. Be aware of inference through repeated overlapping filters.

## Account invitations

Admin and HR receive a private activationLink and a Boolean emailSent after POST /employees, POST /recruitment/offers/{id}/convert with confirm set to true, or POST /account/regenerate/{id}. A 201 creation with emailSent false still created the account. Check configuration and regenerate from the employee directory. Never log the link or the response body. Regeneration supersedes the previous link and code.

The frontend reads the token from the /activate URL fragment. POST /account/activate requires token, six-digit otp as a string, password and confirmPassword. Links last 24 hours and codes last five minutes with five attempts. POST /account/resend-otp takes the token, keeps the link deadline and enforces 60 seconds between sends. A 429 may include retryAfter. Preview returns 503 for resend and cannot activate an account by itself.

POST /auth/forgot returns the same 202 message for known and unknown addresses within a mail mode. POST /auth/reset takes token, password and confirmation. Reset links last 15 minutes. Successful redemption revokes the current session.

## Errors and limits

Expect 400 for invalid fields, 401 for an expired session, 403 for unauthorized actions, 404 for absent records, 409 for state or uniqueness conflicts, 413 for size limits, 422 for unreadable resumes and 429 for throttling. Most errors include message. Some routes send a text status or a generic failure. Never assume the client can infer authorization from a missing button. Check the response before changing UI state.

The central library accepts up to ten files of 15 MB each. Candidate resume imports allow 5 MB and local parsing supports PDF or DOCX. The ticket and claim forms accept one optional private attachment. Tickets, claims, inventory and community pages return 25 rows. Claims and inventory CSV endpoints stream the full authorized filtered selection. See the corresponding route for precise filters. No public database credentials or API keys are issued by this application.

## Report definitions

For POST /reports, Engagement uses Survey grouping with no individual or department filters. Each row covers one closed survey published during the selected date range with at least five responses. Scores are points from 0 to 10. No voter tokens leave the API.

Attrition uses Department grouping with an optional departments array, no employee selection and an end date through today in India. People counts employees who joined before the start date and were still present at the start. Records counts completed exits from that cohort during the period. Total is 100 times records divided by people. Average is the same ratio as a fraction. Departments reflect current directory assignments. Multiple completed exits, inactive accounts without completed exits and missing joining dates are excluded. The report hides groups with fewer than five departures or five retained employees. Both reports require HR or Admin.

## Helpdesk query

GET /helpdesk accepts page starting at 1, q as literal text up to 80 characters, priority and status. Only authorized cases count toward total, overdue and mean resolution hours. Results contain 25 tickets per page. Search excludes notes and attachments. Avoid entering sensitive information in search terms because browser and proxy logs can contain query strings.

## Claim review

PUT /expenses/{id} accepts version from the draft __v plus kind, category, date, paise, purpose and center. POST /expenses/{id}/receipts takes multipart version and file. GET /expenses/{id}/receipts/{receipt} rechecks access. Draft attachments remain private to the claimant.

POST /expenses/{id} with action "Include in payroll" and month YYYY-MM reserves an approved claim against an unlocked review-required payroll. "Remove from payroll" releases the reservation before approval. Only HR or Admin other than the claimant can do this. The last editor cannot approve the payroll. Salary totals stay separate from reimbursementPaise. The existing payment recording action reconciles reserved claims in the same database transaction. No transfer is initiated. Standalone references can be recorded independently for unreserved claims. Optional links to previously paid months apply only to legacy payroll.

## Further inputs and boundaries

- When LOGIN_CAPTCHA is true, first request GET /auth/challenge. Present the image and supply its id as challengeId and the entered six characters as captcha to POST /auth/login. Refresh after a failed attempt. The code expires after three minutes.
- With ATTENDANCE_IMPORT enabled, HR or Admin can POST /corrections/import with an array of 1–100 records. Each requires employeeId, a unique eventId, date, start and end as HH:mm in India and minutes of breaks. Each pair enters the approval queue. Submit only time metadata. An earlier end time indicates the next day.
- POST /leaves/apply accepts portion Full, Morning or Afternoon. Half-day requests require one working date. The balance decreases by 0.5. A pending or approved request reserves that date against another application. Attendance remains open for the other half.
- POST /policies/batch accepts employeeIds, month, template ID and version from the template updatedAt. The whole batch of up to 100 employees remains pending independent review. An existing payroll or invalid employee rejects the batch.
- POST /assets/{id}/evidence accepts multipart kind and file. Photo requires JPEG, PNG or WebP. Invoice and Maintenance can also use PDF. File access requires HR or Admin.
- POST /calendar accepts one holiday or an array of up to 250. A Regional closure applies to an explicitly named department when region and department are both set. Do not assign such a closure to a department spanning multiple regions. There is no individual work-region mapping.
- GET /workflows accepts page and status. POST /workflows/{id} accepts Confirm, Cancel or Recover. Skipped means no inbox notice was created, including when a category was muted. Recovery checks for a persisted notification after a processing timeout and does not send another reminder.

## Authenticator operations

GET /auth/factor returns availability, enrollment status and the recovery count for the signed-in account. POST /auth/factor requires the current password and action Start, Enable or Disable. Start returns a setup secret for ten minutes. Enable requires the current authenticator code and returns recovery codes once. Disable requires a fresh code. Login accepts code when verification is enabled. Handle a 401 response with factor set by prompting for a fresh code. A 403 with expired set requests newPassword and confirmation. Never log these bodies.

## Leave and deduction configuration

Annual limits default to the existing leave policy. A separate annual rule can enable full calendar month accrual. Zero monthly credit retains full annual allocation. Additional leave types are configured per year. The following operations require HR or Admin.

| Endpoint | Input and behavior |
|---|---|
| POST /policies/type | year, type and limit add a unique type for that year |
| POST /policies/rules | year, type, monthly, carryCap and cashCap in nonnegative half-day increments |
| POST /policies/credits | employeeId, current year, type, action Carry or Encash, days and a unique reference to a reviewed approval. The employee cannot record their own adjustment |
| POST /policies/deductions | month, department, jurisdiction and policy reference for one department with a single applicable jurisdiction |
| GET /policies/deductions | month query. Returns unconfigured departments and a worksheet of recorded deductions from locked or paid payroll for configured departments |

A person joining partway through a month starts monthly accrual with the next full month. Carry entries use the prior year's unused balance and the applicable cap. Encashment deducts units from available leave. No valuation, eligibility formula, filing, disbursement or tax rate is supplied. Do not use the department worksheet where people in the same department have different applicable jurisdictions.

## Integration and reporting changes

Authenticated paths below are relative to /api. The provider guide lists required environment settings. Unconfigured partners remain disabled.

| Method and path | Access and input | Output or failure |
|---|---|---|
| GET /auth/challenge | Public | Providers, pending federated proof and optional CAPTCHA image |
| GET /auth/sso/{provider} and /callback | Public, GOOGLE or ENTRA | Redirects for a configured tenant, 404 when disabled |
| POST /auth/login | Local credentials or federated true with bound proof | Same session and existing MFA, CAPTCHA and expiry checks |
| GET /integrations | Admin | Provider configuration and eligible company holidays |
| POST /integrations/holidays | Admin, holiday ID, exact title, date, destination and confirm true | 204 accepted, 409 stale or repeated, 502 unconfirmed |
| GET /integrations/personal | Signed in | locker availability flag |
| POST /integrations/locker/start and /finish | User confirms then supplies returned state and code | Redirect URL then issued name and issuer list, 403 expired state |
| POST /integrations/signature | Admin, envelope UUID | Status only, disabled 403 or provider failure 502 |
| GET /policies/journal | Admin or HR, month YYYY-MM | INR journal JSON, 404 no locked entries, 409 inconsistent amounts |
| GET /expenses, /assets, /engagement | Signed in, page and optional literal q up to 80 characters | Scoped items and total. Claims include paise by status. Inventory includes available count |
| GET /expenses/export.csv, /assets/export.csv | Same filters, inventory limited to HR and Admin | CSV attachment without private evidence |
| DELETE /reports/{id} | Report owner | 204 removed, 404 absent or not owned |
| POST /helpdesk/articles/{id}/archive | HR or Admin | 204 removed from public list, 404 missing |
| GET /trends | HR or Admin, metric and department for Department attrition | Monthly percentages, opening people, exits and gated forecast |
| POST /recruitment/parse | HR or Admin, multipart resume, optional job ID and aliases=true | Local fields, evidence, suggestions and mode, 422 unreadable |
| GET /privacy | Signed in, module, page and requestPage | At most 40 activity rows and 20 scoped requests, moreLogs and moreRequests |
| POST /privacy/export | Signed in, type SVG, CSV, PDF or Excel XLSX | 204 records export intent, 400 unsupported format |

PUT /notifications/preferences accepts muted categories, browser, emailPreview and emailDelivery booleans. Simulated mail preferences never opt an account into live email. Keep passwords, bearer tokens and identity metadata out of application logs.

### Document holds and personal actions

- Admins send `PATCH /documents/:id/hold` with a boolean `held` and a 3–120 character `reference`. Use the held and retention views for review. Release a hold explicitly before changing the document. No scheduled deletion runs.
- Holiday requests accept optional `eligibleIds` for up to 250 selected employees in the eligible department. Omit the list for the whole scope. IDs specify eligibility independently of inferred location.
- Send `PATCH /notifications/:id` with `{"restore":true}` as the recipient to restore an archived notification. Community members can join and withdraw from upcoming events.
