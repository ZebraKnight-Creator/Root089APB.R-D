# Security Specification - Type.link AI

## Data Invariants
1. A Form must have a valid ownerId matching the authenticated creator's UID.
2. A Submission must reference an existing Form.
3. Submissions can be written by anyone (if publicized) or only by authenticated users (depending on form settings, for now anyone can submit).
4. Users can only edit/delete their own forms.

## The Dirty Dozen Payloads

1. **Identity Spoofing**: Attempt to create a form with `ownerId: "someone_else"`.
2. **Shadow Field Injection**: Attempt to add `admin: true` to a User document.
3. **Ghost Form**: Create a submission for a non-existent `formId`.
4. **ID Poisoning**: Use a 2KB string as a `formId`.
5. **State Shortcut**: Attempt to update a form's `updatedAt` to a past date (must use `request.time`).
6. **Integrity Bypass**: Update a form and change its `ownerId`.
7. **Over-posting**: Create a form with extra keys not in the schema.
8. **PII Leak**: An unauthenticated user attempting to list all `users`.
9. **Resource Exhaustion**: Sending a 1MB string into a `description` field.
10. **Terminal State Break**: (Not applicable yet, but could be for "locked" forms).
11. **Email Spoofing**: User profile creation where `email_verified` is hacked.
12. **Orphaned Writes**: Creating a submission where `formId` existsAfter check fails.

## Test Runner (Planned)
We will use a simulated suite to verify permission denied for these.
