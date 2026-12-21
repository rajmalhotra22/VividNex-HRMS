# Server integration setup

The training profile needs no provider account. Review the training defaults in the configuration reference below. Configure only the selected service in the server secret manager. Restart the isolated service after changes. Production flags identify runtime configuration and do not prove a connection. Use an approved sandbox and fictitious accounts first. This project has not sent live emails, created external events, posted journals, initiated payments or verified any real provider.

## Mail and notifications

1. Use MAIL_MODE=preview for classroom sessions. Activation and recovery links are rendered in memory and discarded. Existing simulation preferences do not enable real alerts.
2. For approved Render delivery use NODE_ENV=production, an exact HTTPS CLIENT_URL, MAIL_MODE=brevo, BREVO_API_KEY and BREVO_FROM. Configure the [Brevo sender and domain](https://developers.brevo.com/docs/send-a-transactional-email). The HTTPS adapter requires HTTP 201 with a message ID. This confirms provider acceptance only. See the [Render handoff](../FINAL_DEPLOYMENT_REPORT.md) before testing. On other eligible infrastructure the alternative MAIL_MODE=smtp uses SMTP_HOST, SMTP_FROM, SMTP_USER, SMTP_PASSWORD and SMTP_PORT. Port 465 uses implicit TLS and 587 requires STARTTLS.
3. Activation and reset links go to the account matched by the unexpired token digest. Active employees separately enable Email inbox alerts in Notifications. Muted categories stay muted. Mail failure does not undo an inbox insert. There is no retry spool or bounce processor. A new account link can be requested if delivery fails.
4. Enable NOTIFICATIONS_ENABLED for scheduled scans. Preserve cookies and disable proxy buffering for /api/notifications/stream. Run a single worker unless routing or shared event delivery has been tested.

For controlled hosted testing, BREVO_ALLOWED_RECIPIENT limits production Brevo sends to one exact mailbox. A blank or invalid configured value fails startup in Brevo mode. Keep the demo in preview until replacement credentials are approved.

For development, the Brevo adapter restricts delivery to BREVO_TEST_RECIPIENT, falling back to SMTP_TEST_RECIPIENT for an existing designated test mailbox. The SMTP allow-all switch has no effect on Brevo. A designated address can still receive real mail. Keep MAIL_MODE=preview for local work without explicit delivery approval.

## Identity

Register a confidential web client in [Google Workspace](https://developers.google.com/identity/openid-connect/openid-connect) or a single [Microsoft Entra tenant](https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc). Use the same HTTPS origin for app and /api. Register the exact CLIENT_URL followed by /api/auth/sso/GOOGLE/callback or /api/auth/sso/ENTRA/callback. Exclude callback query strings, headers and cookies from logs at every proxy.

Supply GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET or ENTRA_CLIENT_ID, ENTRA_CLIENT_SECRET and ENTRA_TENANT_ID (tenant UUID). SSO_SUBJECTS is a server-only JSON object. Its top-level keys are GOOGLE and/or ENTRA. Each contains a dictionary from the exact issuer-specific OIDC sub claim to the existing 24-character User MongoDB ID. Obtain both identifiers through authorized administration and independently confirm ownership. Never match on display names or email. Do not paste mappings in source or chat.

Set SSO_ENABLED=true only in the approved production-mode sandbox. Start on the login page. The callback checks state, nonce, issuer and PKCE through [openid-client](https://github.com/panva/openid-client). Complete the local security challenge and any active second factor within five minutes. Renew expired passwords with local sign-in. No account creation or role mapping is performed. Test unmapped identities, mismatch, stale session and replay before rollout.

## Holidays

Set HOLIDAY_PUBLISH=true in the approved production-mode sandbox with one or more destinations. In Admin Settings open Install and integrations. Confirm a company holiday title, date and destination. Only upcoming company holidays are eligible. A provider acknowledgement records acceptance. Each destination and holiday pair is reserved once. Inspect pending or unconfirmed entries against provider records before reconciling. No automatic retransmission, recurring synchronization, changes or cancellation propagation exists.

- For [Google Calendar](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert) set GOOGLE_CALENDAR_ID and GOOGLE_CALENDAR_TOKEN for a dedicated calendar with event creation permission.
- For [Outlook](https://learn.microsoft.com/en-us/graph/api/user-post-events?view=graph-rest-1.0) set OUTLOOK_CALENDAR_ID and a delegated OUTLOOK_CALENDAR_TOKEN with Calendars.ReadWrite for the correct mailbox. Refresh both providers' short-lived tokens outside this application.
- For an approved HTTPS receiver set HOLIDAY_WEBHOOK_URL and a unique HOLIDAY_WEBHOOK_SECRET of at least 32 random bytes. Verify X-VividNex-Signature as hex HMAC-SHA256 over X-VividNex-Timestamp in milliseconds, a literal dot and the exact request bytes. Compare in constant time, reject stale timestamps and deduplicate by event id. Only id, type, date and title are sent.

## Documents

- The hosted demo uses [MongoDB GridFS](https://www.mongodb.com/docs/drivers/node/current/crud/gridfs/) with DOCUMENT_STORAGE_PROVIDER=gridfs. New uploads use the application database. Preserve both file and chunk collections. Existing local and Azure references continue to use their original storage.
- For a private [Azure Blob container](https://learn.microsoft.com/en-us/rest/api/storageservices/put-blob), disable public access, restrict network access and provision a short-lived HTTPS container SAS with read, create, write and cleanup delete permissions. Set DOCUMENT_STORAGE_PROVIDER=azure and AZURE_DOCUMENT_CONTAINER_SAS to the private container URL including the SAS. Never expose that URL to Vite. New library keys start with azure-. Existing local versions and other modules use the private volume. Keep both volumes and credentials when rolling back. Test upload, preview, download and cleanup with disposable documents. Rehearse credential rotation and restore.
- For [DocuSign envelope status](https://developers.docusign.com/docs/esign-rest-api/reference/envelopes/envelopes/get/) set DOCUSIGN_ENABLED=true, DOCUSIGN_ACCOUNT_ID, DOCUSIGN_ORIGIN to the assigned HTTPS API origin and DOCUSIGN_TOKEN to an authorized OAuth access token. Use the demo account first. Admin Settings accepts an existing envelope UUID and shows status only. Envelope creation, invitations and signature collection are out of scope for this adapter.
- For [DigiLocker partner access](https://img1.digitallocker.gov.in/assets/img/Digital%20Locker%20Authorized%20Partner%20API%20Specification%20v1.10.pdf) obtain requester approval and verify current endpoints against the partner agreement before enabling. Register CLIENT_URL followed by /locker-return as the web callback and serve that route through SPA fallback. Set DIGILOCKER_ENABLED=true, DIGILOCKER_CLIENT_ID and DIGILOCKER_CLIENT_SECRET only after approval. Settings opens a user-initiated consent flow. A one-use state is bound to the signed-in user for five minutes. Only issued titles and issuers are displayed. The app does not store partner tokens, import files or verify identities. The published API contract was mocked. No provider sandbox was contacted.

## Attendance and payroll

Set ATTENDANCE_IMPORT=true for HR/Admin file review. Accept JSON arrays or unquoted UTF-8 CSV with exact header `employeeId,eventId,date,start,end,minutes`. Provide up to 100 pairs per file, at most 64,000 bytes in the UI. Use unique event IDs, YYYY-MM-DD dates, India local HH:mm times and integer break minutes. An earlier end means the next day. Do not upload biometrics. A different reviewer checks entries. Proprietary device polling requires a vendor specification.

Payroll → statutory deduction review exports a JSON journal of approved or paid payroll, grouped by department. Each line contains a record count, account, debitPaise and creditPaise. Use INR minor units. Map gross compensation, salary payable, deduction clearing, expense clearing and reimbursement payable to approved ledger accounts. Reconcile by month and department, remove any prior import of the same snapshot in the target review workspace, and verify both sides balance. No bank details, individual salaries, payment instructions or vendor posting API are included.

## AI

Use AI_ENABLED=false for local structured answers and text parsing. A reviewed HTTPS OpenAI-compatible base URL ending at the API prefix goes in AI_BASE_URL. Set AI_PROVIDER=openai-compatible, AI_MODEL, AI_API_KEY and AI_ENABLED=true on the server only. The application appends /chat/completions. Test with a mock endpoint first. Assistant requests contain allowlisted topic words. The optional recruitment action sends only recognized job vocabulary after confirmation. No résumé text or policy document is sent. An exact on-document alias is still only a suggestion. A human must review before saving.

## Configuration reference

Use local environment files for development and service settings for deployment. Supply your own secrets privately. Values with a VITE_ prefix are public.

### Backend

```dotenv
# MongoDB
MONGO_URI=

# Authentication
JWT_SECRET=
# Login tokens last one day or seven days with Remember Me.
# Set none only for a cross-site HTTPS production frontend with an exact CLIENT_URL.
COOKIE_SAME_SITE=strict

# Server
PORT=5001
# Optional local binding override. Leave unset on Render.
BIND_HOST=
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Private LMS upload storage (defaults to backend/private-learning)
LEARNING_STORAGE_DIR=

# Private onboarding document storage (defaults to backend/private-onboarding)
ONBOARDING_STORAGE_DIR=

# local requires durable directories. gridfs uses the connected DB for all new private files.
# azure covers new managed library versions only. Older files keep their original backend.
DOCUMENT_STORAGE_PROVIDER=local

# Private offboarding document storage (defaults to backend/private-offboarding)
OFFBOARDING_STORAGE_DIR=

# Required to accept bank details. Generate a unique 32-byte key for this environment
# and store it in the secret manager; do not use a shared or source-controlled value.
ONBOARDING_BANK_ENCRYPTION_KEY=

# Disable background notifications with false. Email defaults to memory previews.
NOTIFICATIONS_ENABLED=true

# Comma-separated employee IDs of HR or Admin finance reviewers
FINANCE_REVIEWERS=

# Stable random secret for per-survey duplicate prevention. Falls back to JWT_SECRET.
SURVEY_SECRET=

# Optional keyword-only intent routing. Disabled by default.
AI_ENABLED=false
AI_PROVIDER=openai-compatible
AI_MODEL=
AI_BASE_URL=
AI_API_KEY=

# Set only after verifying the exact reverse proxy chain.
TRUST_PROXY_HOPS=0

# Optional three-minute, one-use server login image challenge
LOGIN_CAPTCHA=false

# HR-only import of paired times into the independent review queue
ATTENDANCE_IMPORT=false

# One-time bootstrap only. Remove from the runtime after provisioning.
ADMIN_EMAIL=
ADMIN_PASSWORD=
ADMIN_NAME=

# Optional independent high-entropy audit key, at least 32 bytes
ACTIVITY_SIGNING_KEY=

# Optional independent 32-byte encryption key encoded as 64 hexadecimal characters
MFA_ENCRYPTION_KEY=
PASSWORD_MAX_AGE_DAYS=0

# Preview never delivers. Use brevo with a verified sender for Render.
MAIL_MODE=preview
BREVO_API_KEY=
BREVO_FROM=
# Optional production training restriction. When present, only this mailbox can receive mail.
# BREVO_ALLOWED_RECIPIENT=
# Development only. Brevo permits just this mailbox or the legacy SMTP_TEST_RECIPIENT.
BREVO_TEST_RECIPIENT=

# Alternative SMTP transport and development-only test controls
SMTP_LOCAL_TEST=false
SMTP_ALLOW_ALL_RECIPIENTS=false
SMTP_TEST_RECIPIENT=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=

# One-way company holiday publishing. Admin confirmation required.
HOLIDAY_PUBLISH=false
GOOGLE_CALENDAR_ID=
GOOGLE_CALENDAR_TOKEN=
OUTLOOK_CALENDAR_ID=
OUTLOOK_CALENDAR_TOKEN=
HOLIDAY_WEBHOOK_URL=
HOLIDAY_WEBHOOK_SECRET=

# Managed document library only. Private Azure container SAS URL, never exposed in Vite.
AZURE_DOCUMENT_CONTAINER_SAS=

# Requires same-origin production /api reverse proxy. Map issuer-specific sub to User ObjectId.
SSO_ENABLED=false
SSO_SUBJECTS=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
ENTRA_CLIENT_ID=
ENTRA_CLIENT_SECRET=
ENTRA_TENANT_ID=

# Read-only document partners. Enable only after provider approval.
DIGILOCKER_ENABLED=false
DIGILOCKER_CLIENT_ID=
DIGILOCKER_CLIENT_SECRET=
DOCUSIGN_ENABLED=false
DOCUSIGN_ACCOUNT_ID=
DOCUSIGN_ORIGIN=https://demo.docusign.net
DOCUSIGN_TOKEN=
```

### Frontend

```dotenv
# Local Vite development. For production use /api behind a proxy or the full HTTPS API prefix.
VITE_API_URL=http://localhost:5001/api
```
