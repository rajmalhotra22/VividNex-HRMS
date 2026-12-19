# Notifications, VividAI and analytics

## Delivery

Notifications are keyed by recipient and event. The user must be active and the category enabled. Unread state and archive history persist in MongoDB. EventSource carries refresh signals. The browser refetches records using the current cookie. It asks for browser permission only when requested. Device alerts omit employee details. This is a foreground feature.

The application worker scans the most recent source state every 30 seconds and stores a MongoDB checkpoint after a successful change scan. The first run looks back one hour. Multiple edits between scans may collapse to the latest state. Hourly scans use distinct reminder keys for training, tasks, open attendance, expiring documents, configured holidays, ticket SLA, asset warranties and private celebrations. Multiple workers can scan the same inputs. Unique keys deduplicate inserts. There is no guaranteed delivery of every intermediate transition. Monitor worker errors and review clock synchronization.

mailPreview.js renders branded HTML with escaped content using Nodemailer JSON transport. The reserved preview address cannot deliver mail through that transport. Preview remains the default. A separate emailDelivery preference opts in to configured Brevo or SMTP alerts. Account recovery and activation use expiring token ownership checks. See [configuration](PROVIDERS.md).

## Assistant boundaries

The default engine matches English and Hinglish topics and labels responses as structured FAQ. It looks up the signed-in employee’s data via predefined queries. It displays status and month for payslips. Calendar lookups use company or matching department. Policy excerpts include a title and effective version. Managers are directed to HR for policy access. The last 20 exchanges persist per account until cleared or displaced.

The optional OpenAI-compatible adapter uses AI_ENABLED, AI_PROVIDER, AI_MODEL, AI_BASE_URL and AI_API_KEY only on the server. The configured HTTPS endpoint receives allowlisted topic words. The application accepts only a recognized topic label. A failed call falls back to local matching. Do not enable it until vendor and data-processing review. No external provider was used during validation.

The assistant cannot execute generated database commands. Draft ticket and leave forms call existing authenticated handlers after confirmation. Resume parsing runs separately in a time-limited worker. It looks for explicit fields and compares words with a job’s required skills. Missing terms may reflect phrasing or document layout. Review against the original. No candidate ranking or decision is produced.

## Workflows and forecasts

An HR or Admin scan proposes bounded checks such as interview overlap, zero payroll totals and expiring documents. A confirmation rechecks current data. A reminder inserts a deduplicated notification if preferences permit. Other confirmations record review only. Failed reminders can be retried. After ten minutes an independent recovery check looks for the persisted notice. An undelivered action returns to Failed for human review. A fresh scan can refresh changed summaries. Do not use unbounded scans on large data sets without load testing.

Trends requires 12 consecutive complete months with five or more distinct subjects in every group. It estimates current-month counts with a trailing three-month moving average. The mean of nine absolute historical one-step errors is shown. There is no calibrated interval, causal explanation or individual scoring. Missing activity and withheld groups both prevent a forecast.

VividAI also reads the current account’s shift schedule and claim status. Questions about policy content search the effective version and return a matching excerpt. Résumé extraction handles multiline skills. Optional AI spelling suggestions use a fixed vocabulary of job terms, and local matching checks the submitted text. Alternate spellings never change the exact-match result or fill fields automatically.

Department attrition uses the workforce present before each month and completed exits during it. The chart reports percentages and error in percentage points. Five exits and five retained people are required. Records are classified by current department. Missing service dates or inconsistent exit history stop this calculation. Enrollments measure observed training demand and new tasks measure intake. Neither measures capacity. Skill gaps require a chosen benchmark and do not project overwritten history.
