# API operations

395 registered method and path combinations. Prefix each path with `/api` or `/api/v1`. The role column describes the router guard only. Session means a valid cookie is required. Controllers can further restrict managers, owners, participants and workflow states. A question mark marks an optional input. See [API guide](API.md) for examples and response conventions.

| Operation | Router access | Selected body keys |
|---|---|---|
| `GET /auth/sso/{provider}` | Public | See handler |
| `GET /auth/sso/{provider}/callback` | Public | See handler |
| `GET /auth/challenge` | Public | See handler |
| `POST /auth/login` | Public | employeeId? password? federated? remember? challengeId? captcha? code? newPassword? confirmation? |
| `GET /auth/factor` | Session | See handler |
| `POST /auth/factor` | Session | action password code? |
| `GET /auth/me` | Session | See handler |
| `POST /auth/logout` | Session | See handler |
| `POST /auth/forgot` | Public | email |
| `POST /auth/reset` | Public | token password confirmation |
| `GET /auth/history` | Session | See handler |
| `GET /employees/stats` | Admin, HR | See handler |
| `GET /employees` | Admin, HR, Manager | See handler |
| `POST /employees` | Admin, HR | See handler |
| `GET /employees/{id}` | Admin, HR | See handler |
| `PUT /employees/{id}` | Admin, HR | See handler |
| `DELETE /employees/{id}` | Admin | See handler |
| `POST /account/activate` | Public | token otp password confirmPassword |
| `POST /account/resend-otp` | Public | token |
| `POST /account/regenerate/{id}` | Admin, HR | See handler |
| `GET /profile` | Session | See handler |
| `PUT /profile` | Session | See handler |
| `POST /profile/photo` | Session | See handler |
| `DELETE /profile/photo` | Session | See handler |
| `PUT /profile/change-password` | Session | currentPassword newPassword confirmPassword |
| `GET /departments` | Admin, HR, Manager | See handler |
| `POST /departments` | Admin, HR | See handler |
| `GET /departments/{id}/members` | Admin, HR, Manager | See handler |
| `PUT /departments/{id}` | Admin, HR | See handler |
| `PUT /departments/{id}/assign` | Admin, HR | See handler |
| `DELETE /departments/{id}` | Admin, HR | See handler |
| `GET /admin/users` | Admin | See handler |
| `PUT /admin/users/{id}/role` | Admin | See handler |
| `PUT /admin/users/{id}/status` | Admin | See handler |
| `POST /attendance/check-in` | Session | workMode? |
| `POST /attendance/check-out` | Session | See handler |
| `POST /attendance/break-start` | Session | See handler |
| `POST /attendance/break-end` | Session | See handler |
| `GET /attendance/today` | Session | See handler |
| `GET /attendance/my` | Session | See handler |
| `GET /attendance/team` | Admin, HR | See handler |
| `GET /attendance/analytics` | Admin, HR | See handler |
| `POST /leaves/apply` | Session | leaveType startDate endDate reason portion? |
| `GET /leaves/balance` | Session | See handler |
| `GET /leaves/my` | Session | See handler |
| `PUT /leaves/{id}/cancel` | Session | See handler |
| `GET /leaves/requests` | Admin, HR, Manager | See handler |
| `PUT /leaves/{id}/review` | Admin, HR, Manager | See handler |
| `GET /leaves/analytics` | Admin, HR | See handler |
| `GET /payroll/my` | Session | See handler |
| `GET /payroll/employees` | Admin, HR | See handler |
| `GET /payroll/analytics` | Admin, HR | See handler |
| `GET /payroll` | Admin, HR | See handler |
| `POST /payroll/generate` | Admin, HR | See handler |
| `PUT /payroll/{id}` | Admin, HR | See handler |
| `PUT /payroll/{id}/pay` | Admin, HR | See handler |
| `GET /payroll/{id}/audit` | Admin | See handler |
| `GET /tasks/stats` | Session | See handler |
| `GET /tasks/employees` | Admin, HR, Manager | See handler |
| `GET /tasks` | Session | See handler |
| `POST /tasks` | Admin, HR, Manager | See handler |
| `GET /tasks/{id}` | Session | See handler |
| `PUT /tasks/{id}` | Admin, HR, Manager | See handler |
| `PATCH /tasks/{id}/status` | Session | See handler |
| `POST /tasks/{id}/comments` | Session | See handler |
| `DELETE /tasks/{id}` | Admin, HR | See handler |
| `POST /recruitment/parse` | Admin, HR | resume job? aliases? |
| `GET /recruitment/overview` | Admin, HR | See handler |
| `GET /recruitment/departments` | Session | See handler |
| `GET /recruitment/managers` | Admin, HR | See handler |
| `GET /recruitment/interviewers` | Admin, HR, Manager | See handler |
| `GET /recruitment/jobs` | Session | See handler |
| `POST /recruitment/jobs` | Admin, HR | See handler |
| `GET /recruitment/jobs/{id}` | Session | See handler |
| `PUT /recruitment/jobs/{id}` | Admin, HR | See handler |
| `POST /recruitment/jobs/{id}/submit` | Admin, HR | See handler |
| `POST /recruitment/jobs/{id}/manager-decision` | Manager | See handler |
| `POST /recruitment/jobs/{id}/approval` | Admin, HR | See handler |
| `PATCH /recruitment/jobs/{id}/state` | Admin, HR | See handler |
| `GET /recruitment/applications/my` | Employee | See handler |
| `GET /recruitment/candidates` | Admin, HR, Manager, Employee | See handler |
| `POST /recruitment/candidates` | Admin, HR | See handler |
| `GET /recruitment/candidates/{id}` | Admin, HR, Manager, Employee | See handler |
| `PUT /recruitment/candidate-profiles/{id}` | Admin, HR | See handler |
| `POST /recruitment/candidate-profiles/{id}/photo` | Admin, HR | See handler |
| `GET /recruitment/candidates/{id}/resume` | Admin, HR, Manager, Employee | See handler |
| `PATCH /recruitment/candidates/{id}/status` | Admin, HR, Manager | See handler |
| `PUT /recruitment/candidates/{id}/notes` | Admin, HR | See handler |
| `POST /recruitment/candidates/{id}/comments` | Admin, HR, Manager | See handler |
| `GET /recruitment/interviews` | Admin, HR, Manager | See handler |
| `POST /recruitment/interviews` | Admin, HR | See handler |
| `PATCH /recruitment/interviews/{id}` | Admin, HR | See handler |
| `PUT /recruitment/interviews/{id}/feedback` | Admin, HR, Manager | See handler |
| `GET /recruitment/offers` | Admin, HR | See handler |
| `GET /recruitment/offers/manager` | Manager | See handler |
| `POST /recruitment/offers` | Admin, HR | See handler |
| `POST /recruitment/offers/{id}/manager-decision` | Manager | See handler |
| `POST /recruitment/offers/{id}/resubmit` | Admin, HR | See handler |
| `POST /recruitment/offers/{id}/approval` | Admin, HR | See handler |
| `POST /recruitment/offers/{id}/response` | Admin, HR | See handler |
| `POST /recruitment/offers/{id}/convert` | Admin, HR | confirm |
| `GET /performance/dashboard` | Session | See handler |
| `GET /performance/analytics` | Session | See handler |
| `GET /performance/report` | Session | See handler |
| `GET /performance/employees` | Session | See handler |
| `GET /performance/feedback/peers` | Manager, Employee | See handler |
| `GET /performance/cycles` | Session | See handler |
| `POST /performance/cycles` | Admin, HR | See handler |
| `PATCH /performance/cycles/{id}/status` | Admin, HR | See handler |
| `GET /performance/goals` | Session | See handler |
| `POST /performance/goals` | Admin, HR, Manager, Employee | See handler |
| `PUT /performance/goals/{id}` | Admin, HR, Manager, Employee | See handler |
| `GET /performance/reviews` | Session | See handler |
| `POST /performance/reviews` | Admin, HR, Manager, Employee | See handler |
| `PUT /performance/reviews/{id}` | Admin, HR, Manager, Employee | See handler |
| `POST /performance/reviews/{id}/submit` | Admin, HR, Manager, Employee | See handler |
| `POST /performance/reviews/{id}/finalize` | Admin, HR | See handler |
| `POST /performance/reviews/{id}/reopen` | Admin, HR | See handler |
| `POST /performance/feedback` | Manager, Employee | See handler |
| `GET /performance/feedback/{employeeId}/{cycleId}` | Session | See handler |
| `GET /performance/appraisals` | Admin, HR, Manager | See handler |
| `POST /performance/appraisals` | Admin, HR, Manager | See handler |
| `PATCH /performance/appraisals/{id}/decision` | Admin, HR | See handler |
| `GET /performance/check-ins` | Session | See handler |
| `POST /performance/check-ins` | Admin, HR, Manager, Employee | See handler |
| `PATCH /performance/check-ins/{id}` | Admin, HR, Manager, Employee | See handler |
| `POST /performance/check-ins/{id}/actions/{actionId}/task` | Admin, HR, Manager | See handler |
| `GET /performance/competencies` | Session | See handler |
| `POST /performance/competencies` | Admin, HR | See handler |
| `GET /performance/skills` | Session | See handler |
| `PUT /performance/skills` | Admin, HR, Manager, Employee | See handler |
| `GET /performance/improvement-plans` | Session | See handler |
| `POST /performance/improvement-plans` | Admin, HR, Manager | See handler |
| `PATCH /performance/improvement-plans/{id}` | Admin, HR, Manager | See handler |
| `GET /performance/succession-plans` | Admin, HR, Manager | See handler |
| `POST /performance/succession-plans` | Admin, HR, Manager | See handler |
| `PUT /performance/succession-plans/{id}` | Admin, HR, Manager | See handler |
| `GET /learning/public/certificates/{token}` | Public | See handler |
| `GET /learning/overview` | Session | See handler |
| `GET /learning/courses` | Session | See handler |
| `POST /learning/courses` | Admin, HR | See handler |
| `POST /learning/courses/{id}/resources` | Admin, HR | See handler |
| `GET /learning/courses/{id}/thumbnail` | Session | See handler |
| `GET /learning/courses/{id}/resources/{key}` | Session | See handler |
| `GET /learning/courses/{id}` | Session | See handler |
| `PUT /learning/courses/{id}` | Admin, HR | See handler |
| `PATCH /learning/courses/{id}/status` | Admin, HR | See handler |
| `POST /learning/courses/{id}/duplicate` | Admin, HR | See handler |
| `POST /learning/courses/{courseId}/enroll` | Session | See handler |
| `POST /learning/courses/{courseId}/assign` | Admin, HR, Manager | See handler |
| `GET /learning/courses/{id}/feedback` | Session | See handler |
| `POST /learning/courses/{id}/feedback` | Session | See handler |
| `GET /learning/enrollments` | Session | See handler |
| `PATCH /learning/enrollments/{id}/decision` | Admin, HR, Manager | See handler |
| `PATCH /learning/enrollments/{id}/withdraw` | Session | See handler |
| `PATCH /learning/enrollments/{id}/progress` | Session | See handler |
| `POST /learning/enrollments/{id}/lessons/{lessonId}/quiz/start` | Session | See handler |
| `GET /learning/enrollments/{id}/lessons/{lessonId}/attempts` | Session | See handler |
| `POST /learning/enrollments/{id}/lessons/{lessonId}/assignment` | Session | See handler |
| `PATCH /learning/quiz-attempts/{attemptId}` | Session | See handler |
| `POST /learning/quiz-attempts/{attemptId}/submit` | Session | See handler |
| `GET /learning/quiz-attempts/pending` | Admin, HR, Manager | See handler |
| `PATCH /learning/quiz-attempts/{attemptId}/grade` | Admin, HR, Manager | See handler |
| `GET /learning/assignments` | Session | See handler |
| `GET /learning/assignments/{id}/revisions/{revisionId}/file` | Session | See handler |
| `PATCH /learning/assignments/{id}/grade` | Admin, HR, Manager | See handler |
| `GET /learning/paths` | Session | See handler |
| `POST /learning/paths` | Admin, HR | See handler |
| `PUT /learning/paths/{id}` | Admin, HR | See handler |
| `PATCH /learning/paths/{id}/archive` | Admin, HR | See handler |
| `POST /learning/paths/{id}/assign` | Admin, HR, Manager | See handler |
| `GET /learning/recommendations` | Session | See handler |
| `GET /learning/profile/preferences` | Session | See handler |
| `PUT /learning/profile/preferences` | Session | See handler |
| `GET /learning/skills` | Session | See handler |
| `POST /learning/skills/verify` | Admin, HR, Manager | See handler |
| `GET /learning/sessions` | Session | See handler |
| `POST /learning/sessions` | Admin, HR, Manager | See handler |
| `PATCH /learning/sessions/{id}` | Admin, HR | See handler |
| `POST /learning/sessions/{id}/rsvp` | Session | See handler |
| `PATCH /learning/sessions/{id}/attendance` | Admin, HR, Manager | See handler |
| `POST /learning/sessions/{id}/feedback` | Session | See handler |
| `GET /learning/certificates` | Session | See handler |
| `PATCH /learning/certificates/{id}/renew` | Admin, HR | See handler |
| `PATCH /learning/certificates/{id}/revoke` | Admin, HR | See handler |
| `GET /learning/team` | Admin, HR, Manager | See handler |
| `GET /learning/reports` | Session | See handler |
| `GET /onboarding/overview` | Admin, HR, Manager | See handler |
| `GET /onboarding/reports` | Admin, HR, Manager | See handler |
| `GET /onboarding/options` | Admin, HR | See handler |
| `GET /onboarding/me` | Employee | See handler |
| `GET /onboarding/me/documents` | Employee | See handler |
| `GET /onboarding/me/bank-details` | Employee | See handler |
| `POST /onboarding/me/bank-details` | Employee | See handler |
| `GET /onboarding/me/letters` | Employee | See handler |
| `GET /onboarding/templates` | Admin, HR | See handler |
| `POST /onboarding/templates` | Admin, HR | See handler |
| `PUT /onboarding/templates/{id}` | Admin, HR | See handler |
| `PATCH /onboarding/templates/{id}/status` | Admin, HR | See handler |
| `GET /onboarding/policies/acknowledgements` | Admin, HR | See handler |
| `GET /onboarding/policies` | Admin, HR, Employee | See handler |
| `POST /onboarding/policies` | Admin, HR | See handler |
| `POST /onboarding/policies/{policyId}/versions` | Admin, HR | See handler |
| `PATCH /onboarding/policies/{policyId}` | Admin, HR | See handler |
| `GET /onboarding/policies/{policyId}/versions/{version}/download` | Admin, HR, Employee | See handler |
| `POST /onboarding/policies/{policyId}/acknowledge` | Employee | See handler |
| `GET /onboarding/assets` | Admin, HR, Employee | See handler |
| `POST /onboarding/assets` | Admin, HR | See handler |
| `PATCH /onboarding/assets/{assetId}/status` | Admin, HR | See handler |
| `POST /onboarding/assets/{assetId}/acknowledge` | Employee | See handler |
| `GET /onboarding/probation` | Admin, HR, Manager, Employee | See handler |
| `PATCH /onboarding/probation/{id}/feedback` | Manager, Employee | See handler |
| `POST /onboarding/probation/{id}/decision` | Admin, HR | See handler |
| `GET /onboarding/meetings` | Admin, HR, Manager, Employee | See handler |
| `POST /onboarding/meetings` | Admin, HR, Manager | See handler |
| `PATCH /onboarding/meetings/{meetingId}` | Admin, HR, Manager | See handler |
| `GET /onboarding/documents/{documentId}/versions/{version}/download` | Admin, HR, Employee | See handler |
| `PATCH /onboarding/documents/{documentId}/verify` | Admin, HR | See handler |
| `GET /onboarding` | Admin, HR, Manager | See handler |
| `POST /onboarding` | Admin, HR | See handler |
| `GET /onboarding/{id}` | Admin, HR, Manager, Employee | See handler |
| `PATCH /onboarding/{id}/profile` | Employee | See handler |
| `POST /onboarding/{id}/submit` | Employee | See handler |
| `PATCH /onboarding/{id}/status` | Admin, HR | See handler |
| `PATCH /onboarding/{id}/assignments` | Admin, HR | See handler |
| `POST /onboarding/{id}/goals` | Admin, HR, Manager | See handler |
| `PATCH /onboarding/{id}/goals/{goalId}` | Admin, HR, Manager, Employee | See handler |
| `POST /onboarding/{id}/manager-feedback` | Admin, HR, Manager | See handler |
| `GET /onboarding/{id}/documents` | Admin, HR, Employee | See handler |
| `POST /onboarding/{id}/documents` | Admin, HR, Employee | See handler |
| `GET /onboarding/{id}/bank-details` | Admin, HR, Employee, Manager | See handler |
| `POST /onboarding/{id}/bank-details` | Admin, HR, Employee, Manager | See handler |
| `PATCH /onboarding/{id}/bank-details/verify` | Admin, HR | See handler |
| `GET /onboarding/{id}/checklist` | Admin, HR, Manager, Employee | See handler |
| `PATCH /onboarding/{id}/checklist/{taskId}` | Admin, HR, Manager, Employee | See handler |
| `POST /onboarding/{id}/checklist/{taskId}/link-task` | Admin, HR, Manager | See handler |
| `GET /onboarding/{id}/activity` | Admin, HR, Manager, Employee | See handler |
| `GET /onboarding/{id}/letters` | Admin, HR, Employee | See handler |
| `POST /onboarding/{id}/letters` | Admin, HR | See handler |
| `GET /offboarding/dashboard` | Admin, HR, Manager, Employee | See handler |
| `GET /offboarding/options` | Admin, HR | See handler |
| `GET /offboarding/configuration` | Admin, HR | See handler |
| `PUT /offboarding/configuration` | Admin, HR | See handler |
| `GET /offboarding/reports` | Admin, HR, Manager | See handler |
| `GET /offboarding/alumni` | Admin, HR | See handler |
| `GET /offboarding/me` | Employee | See handler |
| `GET /offboarding/files/{fileId}` | Admin, HR, Manager, Employee | See handler |
| `GET /offboarding/interviews/upcoming` | Admin, HR, Manager, Employee | See handler |
| `GET /offboarding/{id}/notice-progress` | Admin, HR, Manager, Employee | See handler |
| `GET /offboarding/{id}/clearances` | Admin, HR, Manager, Employee | See handler |
| `PATCH /offboarding/{id}/clearances/{itemId}` | Admin, HR, Manager | See handler |
| `GET /offboarding/{id}/assets` | Admin, HR, Manager, Employee | See handler |
| `POST /offboarding/{id}/assets/{assetId}/return` | Admin, HR | See handler |
| `GET /offboarding/{id}/handover/options` | Admin, HR, Manager, Employee | See handler |
| `GET /offboarding/{id}/handover` | Admin, HR, Manager, Employee | See handler |
| `POST /offboarding/{id}/handover` | Admin, HR, Manager, Employee | See handler |
| `PATCH /offboarding/{id}/handover/{itemId}` | Admin, HR, Manager, Employee | See handler |
| `POST /offboarding/{id}/handover/reassign-task` | Admin, HR, Manager | See handler |
| `GET /offboarding/{id}/interview` | Admin, HR, Manager, Employee | See handler |
| `PUT /offboarding/{id}/interview/schedule` | Admin, HR | See handler |
| `PATCH /offboarding/{id}/interview` | Admin, HR, Employee | See handler |
| `GET /offboarding/{id}/settlement` | Admin, HR, Manager, Employee | See handler |
| `GET /offboarding/{id}/settlement/sources` | Admin, HR | See handler |
| `PUT /offboarding/{id}/settlement` | Admin, HR | See handler |
| `POST /offboarding/{id}/settlement/submit` | Admin, HR | See handler |
| `POST /offboarding/{id}/settlement/approve` | Admin, HR | See handler |
| `POST /offboarding/{id}/settlement/payment-record` | Admin, HR | See handler |
| `POST /offboarding/{id}/settlement/complete` | Admin, HR | See handler |
| `PATCH /offboarding/{id}/settlement/visibility` | Admin, HR | See handler |
| `POST /offboarding/{id}/settlement/dispute` | Employee | See handler |
| `POST /offboarding/{id}/settlement/dispute/resolve` | Admin, HR | See handler |
| `POST /offboarding/{id}/workflow/advance` | Admin, HR | See handler |
| `POST /offboarding/{id}/files` | Admin, HR, Manager, Employee | See handler |
| `GET /offboarding/{id}/documents` | Admin, HR, Employee, Manager | See handler |
| `POST /offboarding/{id}/documents` | Admin, HR | See handler |
| `POST /offboarding/{id}/documents/{documentId}/approve` | Admin, HR | See handler |
| `POST /offboarding/{id}/documents/{documentId}/issue` | Admin, HR | See handler |
| `GET /offboarding/{id}/documents/{documentId}/data` | Admin, HR, Employee, Manager | See handler |
| `GET /offboarding` | Admin, HR, Manager | See handler |
| `POST /offboarding` | Admin, HR, Employee | See handler |
| `GET /offboarding/{id}` | Admin, HR, Manager, Employee | See handler |
| `PATCH /offboarding/{id}` | Employee | See handler |
| `POST /offboarding/{id}/submit` | Admin, HR, Employee | See handler |
| `POST /offboarding/{id}/cancel` | Admin, HR, Employee | See handler |
| `POST /offboarding/{id}/manager-review` | Manager | See handler |
| `POST /offboarding/{id}/hr-review` | Admin, HR | See handler |
| `POST /offboarding/{id}/withdrawal` | Employee | See handler |
| `POST /offboarding/{id}/withdrawal/decision` | Admin, HR | See handler |
| `POST /offboarding/{id}/early-release` | Employee | See handler |
| `POST /offboarding/{id}/early-release/decision` | Admin, HR | See handler |
| `POST /offboarding/{id}/buyout` | Employee | See handler |
| `POST /offboarding/{id}/buyout/decision` | Admin, HR | See handler |
| `PATCH /offboarding/{id}/confirmed-exit-date` | Admin, HR | See handler |
| `PATCH /offboarding/{id}/rehire-eligibility` | Admin, HR | See handler |
| `POST /offboarding/{id}/deactivate` | Admin, HR | See handler |
| `GET /documents/options` | Admin, HR, Manager | See handler |
| `GET /documents/folders` | Admin, HR, Manager, Employee | See handler |
| `GET /documents/overview` | Admin, HR, Manager, Employee | See handler |
| `GET /documents/retention` | Admin, HR | See handler |
| `PUT /documents/retention/{category}` | Admin, HR | See handler |
| `GET /documents/requirements/me` | Admin, HR, Manager, Employee | See handler |
| `GET /documents/requirements/compliance` | Admin, HR, Manager | See handler |
| `GET /documents/requirements` | Admin, HR | See handler |
| `PUT /documents/requirements/{category}` | Admin, HR | See handler |
| `GET /documents` | Admin, HR, Manager, Employee | See handler |
| `POST /documents` | Admin, HR, Manager, Employee | files category title? visibility? employeeId? department? sharedWith? tags? folder? description? expiryDate? |
| `GET /documents/{id}` | Admin, HR, Manager, Employee | See handler |
| `PUT /documents/{id}` | Admin, HR, Manager, Employee | See handler |
| `POST /documents/{id}/versions` | Admin, HR, Manager, Employee | file |
| `GET /documents/{id}/preview` | Admin, HR, Manager, Employee | See handler |
| `GET /documents/{id}/download` | Admin, HR, Manager, Employee | See handler |
| `GET /documents/{id}/history` | Admin, HR | See handler |
| `PATCH /documents/{id}/star` | Admin, HR, Manager, Employee | See handler |
| `PATCH /documents/{id}/verify` | Admin, HR | status remarks? |
| `PATCH /documents/{id}/hold` | Admin | held reference |
| `PATCH /documents/{id}/archive` | Admin, HR | confirm |
| `GET /notifications/stream` | Session | See handler |
| `GET /notifications` | Session | See handler |
| `PUT /notifications/preferences` | Session | muted browser? emailPreview? emailDelivery? |
| `PATCH /notifications/{id}` | Session | archive? restore? |
| `GET /reports` | Admin, HR, Manager | See handler |
| `POST /reports` | Admin, HR, Manager | metric group from to departments? employees? name? |
| `DELETE /reports/{id}` | Admin, HR, Manager | See handler |
| `GET /helpdesk` | Session | See handler |
| `POST /helpdesk/articles` | Admin, HR | See handler |
| `POST /helpdesk/articles/{id}/archive` | Admin, HR | See handler |
| `POST /helpdesk/sla` | Admin, HR | See handler |
| `POST /helpdesk` | Session | category priority description file? |
| `GET /helpdesk/{id}/file` | Session | See handler |
| `POST /helpdesk/{id}` | Session | action note? agent? rating? |
| `GET /expenses/export.csv` | Session | See handler |
| `GET /expenses` | Session | See handler |
| `POST /expenses/limits` | Admin, HR | See handler |
| `POST /expenses` | Session | kind category date paise purpose center file? |
| `PUT /expenses/{id}` | Session | version kind category date paise purpose center |
| `POST /expenses/{id}/receipts` | Session | version file |
| `GET /expenses/{id}/receipts/{receipt}` | Session | See handler |
| `GET /expenses/{id}/file` | Session | See handler |
| `POST /expenses/{id}` | Session | action note? reference? month? |
| `GET /rosters` | Session | See handler |
| `POST /rosters/templates` | Admin, HR | name kind start end grace breakMinutes overtime |
| `POST /rosters` | Session | employeeId date shift |
| `POST /rosters/rotation` | Session | department start weeks sequence off? employees? |
| `POST /rosters/{id}/swap` | Session | action employeeId? |
| `POST /rosters/{id}` | Session | See handler |
| `GET /engagement` | Session | See handler |
| `POST /engagement/visibility` | Session | See handler |
| `POST /engagement` | Session | kind body date? employeeId? |
| `POST /engagement/{id}/review` | Admin, HR | decision? |
| `POST /engagement/{id}/respond` | Session | score? action? |
| `POST /assets/{id}/evidence` | Admin, HR | kind file |
| `GET /assets/{id}/evidence/{file}` | Admin, HR | See handler |
| `GET /assets/export.csv` | Admin, HR | See handler |
| `GET /assets` | Session | See handler |
| `POST /assets` | Admin, HR | assetId assetName category serialNumber? brand? model? location? vendor? warranty? purchaseDate? |
| `POST /assets/{id}` | Session | action employeeId? note? |
| `GET /organization` | Session | See handler |
| `POST /organization` | Admin, HR | employeeId manager? |
| `GET /calendar` | Session | See handler |
| `POST /calendar` | Admin, HR | See handler |
| `POST /calendar/week` | Admin, HR | See handler |
| `POST /calendar/{id}/archive` | Admin, HR | See handler |
| `GET /corrections` | Session | See handler |
| `POST /corrections/import` | Admin, HR | employeeId eventId date start end minutes |
| `POST /corrections` | Session | date start end minutes reason |
| `POST /corrections/{id}` | Session | decision status |
| `GET /policies/journal` | Admin, HR | See handler |
| `POST /policies/deductions` | Admin, HR | month department jurisdiction reference |
| `GET /policies/deductions` | Admin, HR | See handler |
| `POST /policies/rules` | Admin, HR | year type monthly carryCap cashCap |
| `POST /policies/credits` | Admin, HR | employeeId year type action days reference |
| `POST /policies/type` | Admin, HR | year type limit |
| `POST /policies/batch` | Admin, HR | employeeIds month template version |
| `GET /policies` | Admin, HR | See handler |
| `POST /policies/leave` | Admin, HR | See handler |
| `POST /policies/templates` | Admin, HR | See handler |
| `POST /policies/{id}/approve` | Admin, HR | version |
| `GET /assistant` | Session | See handler |
| `DELETE /assistant` | Session | See handler |
| `POST /assistant` | Session | question |
| `GET /workflows` | Admin, HR | See handler |
| `POST /workflows` | Admin, HR | See handler |
| `POST /workflows/{id}` | Admin, HR | action |
| `GET /trends` | Admin, HR | See handler |
| `GET /privacy` | Session | See handler |
| `POST /privacy` | Session | kind details |
| `POST /privacy/export` | Session | See handler |
| `POST /privacy/{id}` | Admin, HR | See handler |
| `GET /integrations/personal` | Session | See handler |
| `POST /integrations/locker/start` | Session | confirm |
| `POST /integrations/locker/finish` | Session | state code |
| `POST /integrations/signature` | Admin | envelope |
| `GET /integrations` | Admin | See handler |
| `POST /integrations/holidays` | Admin | holiday date title destination confirm |
| `GET /integrations/calendar.ics` | Session | See handler |
