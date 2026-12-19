# How a request moves through VividNex

The browser enters through frontend/src/main.jsx. App.jsx owns public login, recovery, activation and certificate routes. Dashboard fetches the current profile, tracks the selected module and lazy-loads its page. The sidebar and module search share components/dashboard/navigation.js. A permission-filtered menu reduces clutter. API authorization remains necessary even for hidden buttons.

```mermaid
flowchart LR
    UI[React page] --> Client[Axios with credentials]
    Client --> Server[Express middleware]
    Server --> Session[JWT and current User]
    Session --> Router[Route and role checks]
    Router --> Handler[Controller or route handler]
    Handler --> Rules[Services and utilities]
    Rules --> DB[(MongoDB replica set)]
    Rules --> Files[Private files]
    Handler --> Response[Scoped response]
    Response --> UI
```

## Example from the document library

1. Documents.jsx creates a multipart form. documentService.js posts to /documents.
2. server.js mounts documentRoutes.js. protect verifies the cookie and checks the active session. A second query loads current role and department.
3. The route enforces the file count and size. documentController.js checks employee targeting, category, sharing and department. documentRules.js contains reusable predicates.
4. documentStorage.js uses private onboarding storage. A generated key identifies the file. ManagedDocument holds version metadata and authorization fields.
5. The response strips storage keys and internal tracking fields. A separate authorized preview or download records access. Changing verified metadata as a private owner returns the file to review.
6. A failure during a multi-file upload triggers cleanup of the just-created documents and files. Filesystem operations are outside the MongoDB transaction boundary. Check for orphaned objects after an interrupted process.

## MVC and ownership

React is the view. Traditional modules use controllers under backend/controllers. Smaller domain routes also contain handlers. Mongoose schemas define shape, type checks, relationships and indexes. Some new schemas are registered by routes with the shared define helper. Domain services handle file storage, notification processing, reporting and assistant lookups. Do not send a Mongoose object straight to an untrusted client without checking fields.

```mermaid
erDiagram
    User ||--o{ Attendance : records
    User ||--o{ Leave : requests
    User ||--o{ Payroll : receives
    User ||--o{ Ticket : opens
    User ||--o{ Expense : claims
    User ||--o{ Roster : works
    User ||--o{ Notification : receives
    User ||--o{ Onboarding : joins
    User ||--o{ Offboarding : exits
    Onboarding ||--o{ EmployeeDocument : requires
    User o|--o{ ManagedDocument : owns
    User o|--o{ AssetAllocation : holds
    Candidate ||--o{ RecruitmentApplication : submits
    JobOpening ||--o{ RecruitmentApplication : attracts
    LearningCourse ||--o{ LearningEnrollment : contains
    User ||--o{ LearningEnrollment : studies
```

User.department contains a name. Department.head and the separately maintained reporting chart serve different purposes. Existing leave and performance logic still uses its own department or manager relationships. An organization chart change alone does not grant access. Retest team membership after department renames and transfers.

## Authentication

Login accepts an employee code or email in employeeId. bcrypt verifies the password. A new random session ID replaces the previous ID on User. The signed token uses an HttpOnly cookie, SameSite Strict by default and Secure in production. Production COOKIE_SAME_SITE=none requires an exact client Origin on writes. See the [deployment report](../FINAL_DEPLOYMENT_REPORT.md) for browser limitations. The remembered session lasts seven days and an ordinary token lasts one day. The middleware checks token validity, the current session ID and account state. Logout, password changes and successful reset invalidate the session. By default the visual code is client-side. LOGIN_CAPTCHA=true enables a server-issued image backed by a single-use digest and a three-minute expiration.

A reset request returns a uniform response. The server stores a SHA-256 digest and expiry. The link carries the random token in a fragment. The form removes the fragment from the displayed address. Redemption atomically checks the digest and expiry, replaces the bcrypt password and removes the reset fields. Preview-only mail discards the link. The configured Brevo or SMTP transport uses the account matched by the active digest. Review [provider configuration](PROVIDERS.md) first.

## Failure and consistency boundaries

Leave decisions and punch corrections use MongoDB transactions. Unique employee and date indexes protect attendance. A partial unique index limits open sessions. Roster minute reservations also protect overnight overlaps. Versioned updates protect document, workflow and asset edits. Avoid treating an audit event written after an HTTP response as a transactional ledger. Use the domain history and original database record when reconciling a failed operation.

## Integration boundaries

```mermaid
flowchart LR
  UI[React forms] --> Auth[Session and role checks]
  Auth --> HR[Scoped Express handlers]
  HR --> DB[(MongoDB replica set)]
  DB --> Worker[Reminder scans]
  Worker --> Inbox[Notice and SSE]
  Inbox --> UI
  Worker --> Mail[Preview, Brevo or SMTP]
  HR --> File[Library key resolver]
  File --> Disk[Private volume]
  File --> Cloud[Optional Azure container]
  HR --> Topics[Allowlisted vocabulary]
  Topics --> Model[Optional AI provider]
  HR --> Partner[Consent or Admin confirmation]
  Partner --> Out[Partner APIs]
  OIDC[OIDC callback] --> Grant[Five minute browser grant]
  Grant --> Auth
```

FederatedAttempt and LockerGrant are short-lived records. They are consumed with expiry checks regardless of the TTL cleanup schedule. HolidayDelivery reserves a unique holiday and destination before publishing. A timeout can leave delivery uncertain. Inspect provider records before any further action. Actor identities, file keys, contact details and credentials stay outside the calendar payload.
