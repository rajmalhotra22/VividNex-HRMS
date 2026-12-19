# Deployment preparation

See the [Render handoff](../FINAL_DEPLOYMENT_REPORT.md) for the current public frontend checks, blockers, environment names and rollout sequence. The root repository contains backend, frontend and qa. The hosted college demo uses main with mail preview and GridFS. Docker and hosted CI remain untested.

## Runtime

Use a Node version compatible with both lockfiles. Local checks ran on Node 20.20.2. CI and container recipes target Node 22. Use npm ci for each package in a clean checkout. The backend lock now resolves Mongoose 9.13.6 with MongoDB driver 7.9.1. Rehearse existing schema compatibility and index creation against a sanitized replica set before introducing it into a shared environment. No migration is supplied.

1. Create a separate nonproduction replica set. For Atlas, restrict the database account to the intended database, allow only the service egress addresses and require TLS. Avoid development access to live employee records.
2. Supply MONGO_URI and a strong unique JWT_SECRET through a secret store. Use at least 32 random bytes for the signing secret. CLIENT_URL must be an exact origin without a path or trailing slash. Use HTTPS in production. PORT defaults to 5001. JWT_EXPIRES_IN is unused. The login code explicitly uses one or seven days.
3. Configure ONBOARDING_BANK_ENCRYPTION_KEY before collecting bank data. Keep an encrypted backup of the exact 32-byte key. Changing it without migrating ciphertext would make previous values unreadable. Keep SURVEY_SECRET stable. Configure HR or Admin IDs for FINANCE_REVIEWERS. Keep AI_ENABLED false unless the keyword-only routing adapter has been reviewed. The default preview profile does not send mail.
4. Use DOCUMENT_STORAGE_PROVIDER=gridfs for new private uploads on ephemeral hosts. GridFS stores files in hrmsPrivate.files and hrmsPrivate.chunks in the application database. Include both collections in backups and monitor capacity. The Azure option covers managed library versions only. Keep old storage available because switching providers leaves older keys in place. For local files, mount persistent private directories for LEARNING_STORAGE_DIR, ONBOARDING_STORAGE_DIR and OFFBOARDING_STORAGE_DIR. Local documents, ticket attachments and receipts share onboarding storage. Include the private blob container in backups when enabled. The runtime account needs read and write access. Keep these outside web roots and disable static serving. The local provider assumes one coherent filesystem.
5. Build the frontend with VITE_API_URL set to the browser-facing API prefix, preferably /api behind a same-origin proxy. Never put secrets into VITE variables. Keep COOKIE_SAME_SITE=strict for same-site deployments. For separate onrender.com sites review the cross-site setting in the handoff. Forward the Origin header, allow event streams without buffering and accommodate multipart upload limits. Configure TRUST_PROXY_HOPS only for a verified, fixed proxy chain. Block direct access to the backend if trusting proxy headers.
6. Use /health for liveness and /ready for the Mongo connection state. Verify storage permissions separately. On SIGINT or SIGTERM the listener drains and closes remaining connections after ten seconds. Monitor database, audit and worker errors. Keep one API process initially. SSE signals are process-local. Clients periodically refresh their inbox.
7. Check login, all four roles, exit and leave transactions, document authorization, time calculations, notification reconnect and restore readiness with synthetic data before any cutover. Roll back to the previous tested image and compatible config if checks fail.

## Hosting options

**Render static frontend** — Use frontend as the root, npm ci && npm run build and dist as the publish directory. Add a Rewrite from /* to /index.html in the static site dashboard. Keep any real API proxy ahead of the SPA fallback. Verify direct sign-in, activation, password recovery and dashboard refresh. Configure the HTTP API prefix at build time.

**Vercel frontend** — Use frontend as the build root, npm run build and dist output. Configure a history fallback for the dashboard, activation, locker-return and certificate routes. Serve API routes through a same-origin reverse proxy or a reviewed same-site HTTPS domain. A frontend and API on unrelated hosting domains will conflict with strict cookies. Verify streaming through any proxy.

**Render API** — Use backend as the service root with npm ci and npm start. Inject environment values at runtime. Set /ready as the readiness path. Choose GridFS or attach private persistent storage, confirm outbound connectivity to the isolated replica set and configure the exact client origin. A stateless instance with an ephemeral filesystem cannot retain the documents.

**Docker** — compose.yaml expects externally supplied MONGO_URI, JWT_SECRET and CLIENT_URL. It uses an external replica set, a private named volume and an unprivileged static web server on loopback port 5173. Terminate HTTPS at a trusted edge and point CLIENT_URL to that public HTTPS origin. Check the Nginx forwarding headers against the actual edge and adjust trusted hops. The API image runs as node. Verify volume ownership before storing files. Do not include .env files or private storage in any build context. No automatic deployment job exists.

## Recovery drill

Record a common recovery timestamp for encrypted database snapshots and private file backups. Preserve secret versions separately. Restore to a fenced, empty replica set and isolated volumes. Disable external routing and background notifications there. Verify indexes, object counts, sample file hashes, bank key access using synthetic fixtures, authentication revocation and audit continuity. Record recovery time, failed checks and authorization before any switch. Never restore over the active environment as a test.

## Optional switches

The hosted demo enables LOGIN_CAPTCHA and leaves ATTENDANCE_IMPORT off. The server challenge uses Sharp, an installed font and a MongoDB TTL collection. Check local fonts and accessibility before enabling it. Time imports accept normalized paired times for independent review. Never connect a source containing raw biometrics. The optional ACTIVITY_SIGNING_KEY must be independent from the JWT secret. Review [audit limitations](PRIVACY.md) first. Set NOTIFICATIONS_ENABLED to false to disable periodic scans. Supply values outside source control. No live credentials are included.

Run `node qa/config.js` from the root after installing frontend dependencies to validate the YAML and example configuration. It does not start containers or connect to any service.

## Optional authenticator setup and password lifetime

MFA_ENCRYPTION_KEY must be an independent random 32-byte key encoded as 64 hex characters. When configured, Settings offers time-based authenticator enrollment with a manual Base32 setup key. Verify the displayed six-digit code before leaving the panel. Save the four one-use recovery codes separately from the authenticator. If a device is lost, use one code to sign in and another with the current password to disable the old authenticator before re-enrollment. Codes use a 30-second period. A just-used code cannot be used again. Synchronize server time. Losing or replacing the encryption key makes enrolled secrets unreadable. Arrange secure backup, migration, identity proofing and recovery procedures before enabling this option. No administrator bypass is provided.

PASSWORD_MAX_AGE_DAYS defaults to 0, which disables renewal. A positive lifetime is checked at login for accounts with a recorded passwordChangedAt. Legacy accounts without this timestamp keep their existing access until a recorded change. After expiry the login form requests a different password, confirmation and any configured factors. Current sessions use their existing lifetime. Reset transport follows MAIL_MODE. See [provider setup](PROVIDERS.md) and the [Docker checklist](DOCKER.md).
