# Privacy readiness review

Use this engineering checklist with the project owner and qualified counsel before any rollout involving GDPR, CCPA or India DPDP. No legal compliance or certification is asserted.

- [ ] Inventory employee, applicant, survey, payroll, attachment, backup and audit data by purpose, location, owner and recipients.
- [ ] Confirm applicability, notices, processing grounds, retention periods, legal holds, deletion procedures and vendor arrangements. No automated purge runs.
- [ ] Test identity checks and handling for access, correction, archival and consent withdrawal. Recording an HR response alone does not implement a change.
- [ ] Verify department transfers, session revocation, private downloads, restored backups, restricted log readers and offboarding access with synthetic accounts.
- [ ] Review transport encryption, secret rotation, storage encryption and backup restoration with the operator.
- [ ] Review access to anonymous responses, submission timing and infrastructure logs. Limit access to survey keys. Rotating a key mid-survey can defeat duplicate prevention.
- [ ] Define incident response, reporting contacts, escalation deadlines and evidence handling with counsel.
- [ ] Validate monitoring of audit write errors. Current activity logging is best effort and has no immutable storage. It records route templates and omits anonymous survey and feedback submissions.

## Activity integrity

An operator can provide a dedicated random ACTIVITY_SIGNING_KEY of at least 32 bytes separate from JWT_SECRET. With this option new activity entries carry an HMAC over the record ID, actor, method, module, route template, result and creation time. The activity page checks the current key on read. Preserve key versions separately for investigations. Changing the active key can show older records as mismatches. Unsigned records remain readable. A removed signature, a deleted row or a missed write cannot be detected reliably by this check. Independent immutable storage and monitoring remain necessary for stronger evidence.

Export records include the selected format when available. HMAC verification includes this field for new records and keeps the prior format for older rows. The browser export event records an attempt and cannot prove a file was saved. Suppress query strings at the proxy for partner redirects. Do not collect raw biometric data, partner tokens or document URIs in activity records.

### Preservation requests

An Admin records a case reference when applying or releasing a document hold. Use a case identifier without personal details. Check the hold history and versions before release. Held documents block edits, review and archive. Retention review does not delete data. Review storage backups separately and obtain authorization before disposal. Application history does not guarantee immutable storage.
