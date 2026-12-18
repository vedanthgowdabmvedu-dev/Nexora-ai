# NEXORA AI — Firestore Security Specification

## Data Invariants
1. **Strict UID Isolation**: Every document across `users`, `preferences`, `conversations`, `messages`, `projects`, `uploaded_files`, `usage_records`, and `support_tickets` belongs to exactly one `userId` matching `request.auth.uid`.
2. **PII Isolation**: User emails and account metadata in `users/{userId}` can only be read or modified by the owning user. No blanket signed-in reads exist.
3. **Immutable Ownership & Timestamps**: `userId` and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **No Self-Upgraded Billing Plans**: Clients cannot mutate `plan` from `free` to `pro` or `ultra` directly. On profile create, `plan` must equal `'free'`.
5. **Relational Integrity**: Creating a `messages` document requires an existing parent `conversations/{conversationId}` owned by `request.auth.uid`.
6. **Bounded Fields & Arrays**: All strings enforce `.size()` maximums; `attachmentNames` is bounded to `<= 5` items with string type check on index 0 when non-empty.
7. **Secure List Queries**: Every `allow list` validates `resource.data.userId == request.auth.uid`.

## Adversarial Test Payloads ("Dirty Dozen")
1. **Identity Spoofing (Conversation)**: Authenticated user A creates conversation with `userId: "userB"`. -> DENIED.
2. **Shadow Field Injection (User)**: Authenticated user updates profile with extra field `isAdmin: true`. -> DENIED.
3. **Plan Escalation (User)**: Authenticated user updates `plan: "ultra"`. -> DENIED.
4. **PII Blanket Read (User)**: User A calls `get /users/userB`. -> DENIED.
5. **Query Scraping (Conversations)**: User A lists `/conversations` without `where('userId', '==', uid)`. -> DENIED.
6. **ID Poisoning**: Creating `/projects/` with a 150-character document ID containing spaces or slashes. -> DENIED.
7. **Orphan Message**: Creating a message referencing non-existent `conversationId`. -> DENIED.
8. **Cross-User Message**: Creating a message in User B's conversation. -> DENIED.
9. **Array Exhaustion**: Creating a message with 50 entries in `attachmentNames`. -> DENIED.
10. **Timestamp Spoofing**: Creating a conversation with a client-forged `createdAt` in the past. -> DENIED.
11. **Value Poisoning (Update)**: Renaming a conversation with a 500-char title or integer. -> DENIED.
12. **Usage Tampering**: Updating a `usage_records` doc to decrease `count` back to `0`. -> DENIED.
