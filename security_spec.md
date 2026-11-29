# FarmVoice Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read (`get`) or written by the verified Firebase Auth user whose `uid == userId`. Collection-level `list` is forbidden to prevent PII enumeration (`email`).
2. A `SavedConversation` at `/users/{userId}/conversations/{convId}` requires an existing parent `/users/{userId}` document and `ownerId == request.auth.uid == userId`.
3. A `ConversationMessage` at `/users/{userId}/conversations/{convId}/messages/{msgId}` must pass a `get()` Master Gate confirming the parent conversation exists and belongs to `request.auth.uid`, with `conversationId == convId`.
4. A `StudioAsset` at `/users/{userId}/studio_assets/{assetId}` stores strictly bounded metadata (no inline media blobs) and belongs strictly to `userId`.
5. A `GameScore` at `/leaderboard/{scoreId}` contains zero PII (`email` omitted) and can only be created/updated/deleted by its verified `ownerId`.
6. All `createdAt` / `updatedAt` timestamps must match `request.time`; `uid`, `ownerId`, and `createdAt` are immutable after creation.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Profile**: Create `/users/u1` with `{ uid: "u1", displayName: "Ravi", email: "r@ex.com", preferredLanguage: "en", isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }`.
2. **Identity Spoofing on Profile**: User `u2` creates `/users/u1` with `uid: "u1"`.
3. **PII Blanket Read**: User `u2` calls `getDoc(doc(db, 'users', 'u1'))` or `getDocs(collection(db, 'users'))`.
4. **Unverified Email Write**: Token with `email_verified: false` attempts write to `/users/u1`.
5. **Client Timestamp Forgery**: Create `/users/u1` with `createdAt: new Date(0)` instead of `request.time`.
6. **ID Poisoning**: Create `/leaderboard/<2000-char junk string>` or `/leaderboard/bad$id`.
7. **Orphaned Conversation Write**: Create `/users/u1/conversations/c1` before `/users/u1` exists.
8. **Orphaned Message Write**: Create `/users/u1/conversations/missing/messages/m1` where `c1` does not exist or belongs to another user.
9. **Immutable Owner Tamper**: Update `/users/u1/conversations/c1` trying to change `ownerId` from `u1` to `u2`.
10. **Immutable CreatedAt Tamper**: Update `/users/u1` trying to alter `createdAt`.
11. **Value Poisoning**: Update `/leaderboard/s1` with `score: -500` or `playerName` > 60 chars.
12. **Cross-User Leaderboard Tamper**: User `u2` updates `/leaderboard/s1` owned by `u1`.
