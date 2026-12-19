# Manager demonstration scripts

Use an authorized training database with synthetic employees and known examples. Never open real personnel files or switch to a live environment for a demonstration. Empty results are valid. The QA runner discards its own data after execution.

## Two minutes

**0:00–0:30** — “This is VividNex HRMS. I’m signed in as a training employee. The menu, profile and notifications follow this account.” Show the dashboard and press Ctrl or Command K.

**0:30–1:15** — “I can review my attendance and ask for a correction. A second person reviews the change.” Open Attendance and expand monthly activity. Show the work date and overnight explanation.

**1:15–2:00** — “The document library separates my private files from company resources. The inbox records updates. Live email and payments are disabled.” Show Documents, the bell and the validation report.

## Five minutes

**0:00–1:00** — Start with the employee view. Show the light and dark themes and mobile shortcuts. Explain how the session cookie is checked by the API.

**1:00–2:00** — Open Documents, demonstrate search and show the required-document summary. Explain the test that denies another employee access.

**2:00–3:00** — Open a synthetic Helpdesk ticket. Switch to a separate authorized HR browser context. Show assignment and distinguish an internal note from a public reply.

**3:00–4:00** — Open Reports. Choose a measure and dates with sufficient synthetic history. Explain suppression if no group reaches five people. Demonstrate the available exports.

**4:00–5:00** — Ask VividAI for “Meri chutti balance”. Explain the non-AI fallback and confirmation step. End with remaining provider configuration and the isolated test evidence.

## Ten minutes

| Time | Demonstrate | Say |
|---|---|---|
| 0–1 min | Role-aware dashboard and search | “The sidebar is filtered for convenience. The API checks the user again.” |
| 1–2 min | Attendance, calendar and roster | “An overnight shift uses its starting date. A correction is independently reviewed.” |
| 2–3 min | Document upload controls and verification | “We retain versions. Only authorized requests can retrieve the file.” |
| 3–4 min | Helpdesk and private notes | “The employee sees public history. Internal notes are filtered on the server.” |
| 4–5 min | Expenses and pay review | “An expense is reviewed in stages. The payroll lock requires a different reviewer.” Stop before recording any payment. |
| 5–6 min | Recruitment candidate form | “Local extraction suggests values with source evidence. HR reviews the original.” Use a synthetic text PDF. |
| 6–7 min | Onboarding, assets and exits | “These screens share allocations. Account deactivation is separately gated.” Avoid submitting an exit. |
| 7–8 min | Reports and Trends | “The count baseline requires 12 complete months with sufficient groups. Missing history blocks output.” |
| 8–9 min | Assistant and Workflows | “Answers use scoped queries. A reminder proposal is reviewed before execution.” |
| 9–10 min | Privacy and validation | “A local test created five synthetic accounts. Browser checks cover navigation, while complex workflow tests remain open.” |

## Optional demonstration checkpoints

In the disposable workspace show a claim search and its filtered CSV. Open Workflows and switch between Pending and Reviewed. In Trends choose Skill gaps and a benchmark. Explain why sparse history produces no estimate. Compare the structured assistant label with the provider configuration page. Keep external publication, SMTP, signing and payments disabled throughout.
