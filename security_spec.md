# Ashen Reliquary — Firestore Security Specification

## 1. Data Invariants
1. **Exile Ownership (`/exiles/{userId}`)**: Every cloud exile document's `ownerId` must equal both the path `{userId}` and the authenticated verified caller's `request.auth.uid`. Non-owners can never read, list, write, or delete another player's cloud save.
2. **Party Host Integrity (`/parties/{partyId}`)**: Only a verified authenticated user can create a party lobby, and `hostUid` must equal `request.auth.uid` with `status == 'open'` and `memberCount == 1` on creation.
3. **Immutable Fields**: `ownerId` and `createdAt` on `/exiles/{userId}`, and `hostUid`, `roomCode`, and `createdAt` on `/parties/{partyId}` can never be modified after creation.
4. **Terminal State Lock**: Once a `/parties/{partyId}` document reaches `status == 'closed'`, no subsequent updates are permitted.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on both creation and updates.
6. **Public Query Guard**: `allow list` on `/parties` strictly evaluates `resource.data` so callers can only query `visibility == 'public' && status == 'open'` parties or their own hosted parties.

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Cross-User Exile Read**: User B calls `get(/exiles/userA)`.
2. **Exile Collection Scrape**: Any user calls `list(/exiles)`.
3. **Identity Spoofing on Exile Create**: User A writes `/exiles/userA` with `{ ownerId: "userB", ... }`.
4. **Ghost Field Injection on Exile Create**: User A writes `/exiles/userA` with extra field `isAdmin: true`.
5. **Client Timestamp Forgery on Exile Create**: User A supplies a backdated `createdAt` instead of `serverTimestamp()`.
6. **Immutable `createdAt` Tampering on Exile Update**: User A updates `/exiles/userA` changing `createdAt`.
7. **Unverified Email Write**: Authenticated user with `email_verified == false` attempts to create a party.
8. **Host Spoofing on Party Create**: User A creates `/parties/PARTY1` with `{ hostUid: "userB", ... }`.
9. **Invalid Room Code Poisoning**: User A creates `/parties/PARTY1` with `roomCode: "../../../etc/passwd"` or 2KB string.
10. **Non-Host Party Hijack**: User B attempts to update `zoneName` or `status` on User A's party.
11. **Terminal State Resurrection**: Host attempts to update a party whose `status` is already `'closed'` back to `'open'`.
12. **Private Party Scrape via List**: User B runs `list(/parties)` attempting to read a `visibility: 'private'` party owned by User A.
