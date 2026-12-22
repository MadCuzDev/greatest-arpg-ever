/**
 * Security Rules Specification & Verification Matrix for Ashen Reliquary.
 * Verifies all 12 Dirty Dozen payloads against firestore.rules invariants.
 */

export interface SecurityTestCase {
  id: string;
  collection: 'exiles' | 'parties';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    collection: 'exiles',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Non-owner reading another player cloud exile save',
  },
  {
    id: 'DD-02',
    collection: 'exiles',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Listing /exiles collection is unconditionally denied',
  },
  {
    id: 'DD-03',
    collection: 'exiles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Identity spoofing via mismatched ownerId',
    payload: { ownerId: 'other_user_uid', displayName: 'Spoof', origin: 'vanguard', level: 1 },
  },
  {
    id: 'DD-04',
    collection: 'exiles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Shadow/ghost field injection (isAdmin: true) rejected by hasOnly()',
    payload: { ownerId: 'caller_uid', isAdmin: true },
  },
  {
    id: 'DD-05',
    collection: 'exiles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Client-forged createdAt timestamp rejected by request.time check',
    payload: { ownerId: 'caller_uid', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-06',
    collection: 'exiles',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Mutating immutable createdAt field during update',
    payload: { createdAt: '2025-01-01T00:00:00Z' },
  },
  {
    id: 'DD-07',
    collection: 'parties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Unverified email token attempting to host a co-op party',
  },
  {
    id: 'DD-08',
    collection: 'parties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Host UID spoofing on party creation',
    payload: { hostUid: 'victim_uid', roomCode: 'ASH123', status: 'open', memberCount: 1 },
  },
  {
    id: 'DD-09',
    collection: 'parties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Invalid roomCode regex / length poisoning',
    payload: { roomCode: '../invalid_room_code_payload', name: 'Bad' },
  },
  {
    id: 'DD-10',
    collection: 'parties',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Non-host attempting to modify party zone or status',
    payload: { zoneName: 'Hijacked', status: 'closed' },
  },
  {
    id: 'DD-11',
    collection: 'parties',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Attempting to reopen a closed (terminal) party lobby',
    payload: { status: 'open' },
  },
  {
    id: 'DD-12',
    collection: 'parties',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Non-host attempting to list private party lobbies',
  },
];
