# VividNex HRMS · 20-slide presentation

1. **VividNex HRMS** — A company training project for employee self-service and HR operations. Open with the portal’s role-aware navigation.
2. **The coordination problem** — Leave, attendance and team schedules share dates. Joining and exit workflows share equipment. Show one dependency between teams.
3. **The four roles** — Employees access their own records. Managers review assigned teams. HR handles processes. Admin controls accounts and global activity.
4. **Technology choices** — React, Vite and Tailwind in the browser. Express, Node.js, Mongoose and a transactional MongoDB replica set on the server.
5. **Request lifecycle** — A form calls Axios, middleware verifies the session, a handler checks scope and MongoDB persists the change. Use the architecture diagram.
6. **Authentication** — Employee ID or email, hashed passwords, session revocation and expiring reset tokens. Explain optional MFA, identity mapping and the default mail preview.
7. **Directory and hierarchy** — Department heads, independent reporting links and loop prevention. Chart changes do not change authorization.
8. **Time and attendance** — Work modes, breaks and missed punch review. Show an overnight example crossing midnight in India.
9. **Leave and holidays** — Annual limits, approved and pending days, company closures and approval stages. Regional dates remain informational.
10. **Payroll and expenses** — Exact amount calculations, reviewer locks, statements, claims and recorded reimbursements. The system moves no money.
11. **Recruitment** — Openings, applications, interview schedules and human-reviewed resume evidence. No automated ranking.
12. **Development** — Goals, review cycles, learning assignments and certificates. Keep confidential assessments separate from shared dashboards.
13. **Joining and exits** — Checklists, equipment, handover and clearance. Explain explicit confirmation before consequential changes.
14. **Document lifecycle** — Private file keys, version history, access checks, requirements and archives. Show the owner-edit verification reset.
15. **Service and engagement** — Ticket queues, internal notes, recognition and score-only surveys. Five responses and closure are required before survey results.
16. **Communication** — Persistent notifications, refresh signals and deduplication. Production SMTP requires configuration and alerts require separate consent.
17. **Reports and forecasts** — Suppression by distinct subjects, exports and trailing monthly averages. Discuss limitations of missing data.
18. **Assistant and workflows** — Local FAQ, optional topic routing and pre-approved functions. Human review guards writes.
19. **Evidence and operations** — Disposable database, desktop and mobile browser checks, health endpoints, isolated CI and private storage requirements.
20. **Next priorities** — Complete outstanding policy and workflow coverage, test provider connections separately and rehearse recovery before rollout.
