# 100 VividNex HRMS interview questions and answers

## Architecture

1. **What does the portal solve?** It connects employee self-service with HR reviews, evidence and status history.
2. **Why use React?** A page can update a form or module without reloading the full portal.
3. **What does Vite provide?** A development server on port 5173 and a production build of the frontend.
4. **What does Tailwind contribute?** Shared spacing, color, responsive and dark-mode utilities in the JSX.
5. **Where does Express run?** The backend listens on port 5001 by default.
6. **Why use Mongoose?** The models describe types, references, validation and indexes for MongoDB.
7. **Where is the view layer?** React pages and components present the data.
8. **What is a controller?** A handler that checks input, coordinates domain logic and returns a response.
9. **Why use services?** They share operations such as private storage and notification delivery across handlers.
10. **What is a replica set needed for here?** Several multi-record workflows rely on transactions.

## Browser and API

11. **How is a dashboard module selected?** activeMenu controls the renderPage switch in dashboard.jsx.
12. **Why lazy-load large pages?** The browser fetches module-specific code when needed.
13. **Which file defines menu groups?** frontend/src/components/dashboard/navigation.js.
14. **How do users find a module quickly?** Ctrl or Command K focuses search on supported desktop layouts.
15. **Where is the API URL set?** services/api.js reads VITE_API_URL and falls back to the local API.
16. **Why enable withCredentials?** The browser must include the session cookie on authorized requests.
17. **How does a protected page react to 401?** The dashboard interceptor navigates to login.
18. **How does useData avoid stale responses?** Its cleanup aborts the previous request and associates the result with its path.
19. **What does a module error boundary do?** It offers a reload path when a React module fails while rendering.
20. **What does the versioned API change?** The /api/v1 alias routes to the same handlers and authorization rules.

## Identity

21. **What login identifiers are supported?** Employee code and email, both passed through employeeId.
22. **How are passwords stored?** The application hashes them with bcrypt.
23. **Why cap input at 72 bytes?** The project rejects values beyond the password hashing input boundary.
24. **Why store a session ID alongside a signed token?** The database can revoke a validly signed session early.
25. **What happens on another login?** A new session ID replaces the previous one.
26. **What does remember-me change?** The signed session lasts seven days and the cookie persists across browser restarts.
27. **Where is the JWT kept?** In the HttpOnly token cookie.
28. **Why return the same recovery response?** The response should avoid disclosing whether an email is registered.
29. **What prevents a second reset using the same link?** Atomic redemption unsets the digest and expiry.
30. **What remains incomplete in login security?** Provider acceptance, physical authenticator testing and recovery drills remain. Server CAPTCHA, TOTP and SMTP require configuration.

## Directory and documents

31. **How is manager directory scope enforced?** The API overrides the department filter with the manager’s team.
32. **What happens without an assigned department?** Directory results for an unassigned manager are restricted to self.
33. **What creates a reporting cycle?** Following a manager chain returns to an already visited employee.
34. **How are competing graph edits handled?** The chart uses a shared optimistic version and unique company key.
35. **Does a chart link grant payroll access?** No. Payroll authorization is enforced separately.
36. **How do ManagedDocument and EmployeeDocument differ?** The first supports the general library. The second belongs to onboarding.
37. **How does the library protect stored paths?** Files receive generated names and client responses remove storage keys.
38. **How are upload types checked?** Extension, MIME allowlist, signature and size are checked.
39. **Why reverify after an owner changes expiry?** The reviewer approved an earlier version of the metadata.
40. **What does archival do?** It removes a record from ordinary access and retains the underlying content.

## Time and leave

41. **What timezone governs attendance dates?** Asia/Kolkata.
42. **How is an overnight shift represented?** An end time earlier than the start is placed on the following day.
43. **What protects against shift overlaps?** A unique compound index reserves employee and minute combinations.
44. **Can two shifts meet at a boundary?** The time intervals exclude their ending minute. A separate daily uniqueness rule limits starting dates.
45. **How are duplicate check-ins constrained?** Employee-date uniqueness and a partial index for open records.
46. **How are working seconds calculated?** Elapsed seconds minus recorded and active break time.
47. **Why require a separate correction reviewer?** The requester must not grant their own adjustment.
48. **What if leave already covers the corrected day?** Approval refuses to overwrite the leave-linked attendance record.
49. **What distinguishes remaining and available leave?** Available balance also subtracts pending requests.
50. **Where are closures applied?** Company and matching department dates affect new leave and working-day exit notices.

## Pay and assets

51. **Why use paise for claims?** Whole-number arithmetic avoids fractional currency rounding during accumulation.
52. **How are salary decimals validated?** The server parses up to two decimal places into integer paise.
53. **How is duplicate monthly pay prevented?** Payroll has a unique employee and month index.
54. **Who can approve new payroll?** An eligible HR or Admin reviewer distinct from the employee, generator and last editor.
55. **What protects approved pay from edits?** The update query requires a pending record with no approval timestamp.
56. **How are deductions calculated?** The calculator adds explicitly entered amounts. No automatic statutory rate is supplied.
57. **What is a claim fingerprint?** A combination of employee, category, date and paise used to flag duplicates.
58. **How is finance authority granted?** HR or Admin membership plus a configured employee ID in FINANCE_REVIEWERS.
59. **Does recording reimbursement transfer money?** No. It stores history and a reference.
60. **Why reuse AssetAllocation?** Inventory, onboarding and exits need a common identity and custody history.

## Talent and lifecycle

61. **How is an application linked?** RecruitmentApplication references a candidate and job opening.
62. **Why keep candidate and application separate?** The same candidate may apply to several openings.
63. **How does parsing assist HR?** It suggests explicit values with source excerpts for review.
64. **What does an unmatched skill imply?** The exact term was absent from extracted text. It says nothing conclusive about ability.
65. **Why parse inside a worker?** A separate execution context supports time and memory limits.
66. **Which resumes can be parsed?** Text-based PDF and DOCX within file limits.
67. **How is training progress represented?** LearningEnrollment links a learner to a course and records lesson progress.
68. **Why limit 360 feedback visibility?** A minimum response threshold reduces exposure of individual feedback.
69. **When does onboarding begin after conversion?** HR explicitly initiates it as a separate workflow.
70. **Why snapshot notice rules?** The case must retain the policy inputs used for its original calculation.

## Service and engagement

71. **What identifies a ticket?** A generated VN-prefixed code and its database object ID.
72. **How are private HR notes handled?** The response mapper removes internal entries for the requester.
73. **How is an SLA calculated?** A configured priority duration determines the due time for new tickets.
74. **Who can reopen a resolved ticket?** Its requester.
75. **When may satisfaction be recorded?** After the requester confirms closure.
76. **How are birthday celebrations shared?** Employees opt in. The feed presents the event without a birth year.
77. **What stops repeat survey responses?** An atomic update checks a per-survey keyed digest before incrementing totals.
78. **Are individual survey scores stored?** The score changes aggregate counters. A separate keyed digest marks participation.
79. **When are results shown?** The survey must be closed with at least five responses.
80. **How does eNPS work here?** The promoter count less detractor count is divided by responses and multiplied by 100.

## Automation and analysis

81. **What is sent over the event stream?** A refresh signal. A protected request fetches the actual content.
82. **How are duplicate notices prevented?** Recipient and event form a unique key for an insert-only upsert.
83. **What does a checkpoint save?** The time through which the worker successfully scanned source updates.
84. **What is an email preview?** A Nodemailer JSON message constructed in memory and discarded.
85. **What can the unconfigured assistant do?** Match supported topics and retrieve the current user’s scoped data.
86. **How is provider output constrained?** Only a known topic selects an assistant lookup. Recruitment checks suggested aliases against local source text.
87. **How does a reminder proposal become actionable?** A reviewer confirms it and the server checks current source data again.
88. **How does report suppression work?** A group needs five distinct subjects even if one person has many records.
89. **What forecast is implemented?** A three-month moving average after twelve usable months.
90. **What does MAE show?** Average absolute difference between earlier forecasts and observed counts.

## Engineering practice

91. **What is captured in activity logs?** Actor reference where available, method, module, route template, status and timestamps.
92. **Why omit query values from audit logs?** They may contain private search terms or credentials.
93. **What is cached offline?** Only a static disconnected page.
94. **Is the portal a native mobile app?** It is an installable web application with responsive layouts.
95. **How do tests isolate employee records?** The QA process creates its own loopback replica set and synthetic users.
96. **What did browser testing catch?** A missing Department import caused onboarding options to return 500.
97. **How can readiness differ from liveness?** The process can respond while its database connection is unavailable.
98. **Why persist uploads outside the container?** Replacing an image must not discard file content.
99. **How are API docs refreshed?** Run node qa/reference.js to inspect routers and schemas without starting the server.
100. **What would you prioritize before rollout?** Close high-impact workflow gaps, verify all role boundaries, test recovery and obtain operational review.
