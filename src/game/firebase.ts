import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CoopPartyListing } from './coopTypes';
import { GameState, OriginId } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup Firestore connection check per Firebase integration specification
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

// Strip undefined values so Firestore native maps accept nested GameState cleanly
function sanitizeForFirestore<T>(val: T): T {
  if (val === undefined) return null as unknown as T;
  if (val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = sanitizeForFirestore(v);
    }
  }
  return out as T;
}

function clampString(str: string, min: number, max: number, fallback: string): string {
  const trimmed = str.trim().slice(0, max);
  return trimmed.length >= min ? trimmed : fallback;
}

function clampOrigin(origin: OriginId): OriginId {
  if (origin === 'shadow' || origin === 'occultist') return origin;
  return 'vanguard';
}

export async function saveExileToCloud(user: User, state: GameState): Promise<void> {
  if (!user.emailVerified) return;
  const path = `exiles/${user.uid}`;
  const ref = doc(db, 'exiles', user.uid);
  const displayName = clampString(
    user.displayName || state.exileName || 'Exile',
    1,
    40,
    'Exile'
  );
  const cleanExile = sanitizeForFirestore({
    ...state,
    recentDrops: state.recentDrops.slice(0, 6),
    paused: false,
  });

  const commonFields = {
    displayName,
    origin: clampOrigin(state.origin),
    level: Math.max(1, Math.min(100, Math.round(state.level))),
    highestAtlasTier: Math.max(0, Math.min(16, Math.round(state.highestAtlasTier))),
    campaignCompleted: Boolean(state.campaignCompleted),
    totalKills: Math.max(0, Math.round(state.totalKills)),
    exileData: cleanExile,
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, commonFields);
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        ...commonFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadExileFromCloud(user: User): Promise<GameState | null> {
  if (!user.emailVerified) return null;
  const path = `exiles/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'exiles', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data && data.exileData && typeof data.exileData === 'object') {
      return data.exileData as GameState;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerPublicParty(
  user: User,
  params: {
    roomCode: string;
    name: string;
    hostName: string;
    hostOrigin: OriginId;
    hostLevel: number;
    zoneName: string;
    areaLevel: number;
    mode: 'campaign' | 'atlas' | 'pinnacle';
    visibility: 'public' | 'private';
  }
): Promise<string | null> {
  if (!user.emailVerified) return null;
  const cleanCode = params.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (cleanCode.length < 4) return null;

  const partyId = `party_${cleanCode}`;
  const path = `parties/${partyId}`;
  try {
    await setDoc(doc(db, 'parties', partyId), {
      roomCode: cleanCode,
      name: clampString(params.name, 2, 48, `${params.hostName}'s Party`),
      hostUid: user.uid,
      hostName: clampString(params.hostName, 1, 40, 'Exile'),
      hostOrigin: clampOrigin(params.hostOrigin),
      hostLevel: Math.max(1, Math.min(100, Math.round(params.hostLevel))),
      zoneName: clampString(params.zoneName, 1, 80, 'Act 1-1: Ashen Shore'),
      areaLevel: Math.max(1, Math.min(100, Math.round(params.areaLevel))),
      mode: params.mode,
      visibility: params.visibility,
      status: 'open',
      memberCount: 1,
      maxMembers: 4,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return partyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHostedParty(
  user: User,
  partyId: string,
  patch: {
    zoneName: string;
    areaLevel: number;
    mode: 'campaign' | 'atlas' | 'pinnacle';
    hostLevel: number;
    memberCount: number;
  }
): Promise<void> {
  if (!user.emailVerified || !partyId) return;
  const path = `parties/${partyId}`;
  const clampedCount = Math.max(1, Math.min(4, Math.round(patch.memberCount)));
  try {
    await updateDoc(doc(db, 'parties', partyId), {
      zoneName: clampString(patch.zoneName, 1, 80, 'Act 1-1: Ashen Shore'),
      areaLevel: Math.max(1, Math.min(100, Math.round(patch.areaLevel))),
      mode: patch.mode,
      hostLevel: Math.max(1, Math.min(100, Math.round(patch.hostLevel))),
      memberCount: clampedCount,
      status: clampedCount >= 4 ? 'full' : 'open',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // If host migrated or doc already closed, ignore cleanly without crashing gameplay
    console.warn('Skipped Firestore party update:', error instanceof Error ? error.message : error);
  }
}

export async function closeHostedParty(user: User, partyId: string): Promise<void> {
  if (!user.emailVerified || !partyId) return;
  const path = `parties/${partyId}`;
  try {
    await deleteDoc(doc(db, 'parties', partyId));
  } catch (error) {
    console.warn('Could not remove hosted party doc:', path, error instanceof Error ? error.message : error);
  }
}

export async function fetchPublicParties(user: User | null): Promise<CoopPartyListing[]> {
  if (!user || !user.emailVerified) return [];
  const path = 'parties';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      where('status', '==', 'open'),
      limit(25)
    );
    const snap = await getDocs(q);
    const now = Date.now();
    const maxAgeMs = 20 * 60 * 1000;
    return snap.docs
      .filter((d) => {
        const data = d.data();
        const updatedMs =
          data.updatedAt && typeof data.updatedAt.toMillis === 'function'
            ? data.updatedAt.toMillis()
            : now;
        return now - updatedMs <= maxAgeMs;
      })
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          roomCode: String(data.roomCode || ''),
          name: String(data.name || 'Co-op Party'),
          hostUid: String(data.hostUid || ''),
          hostName: String(data.hostName || 'Exile'),
          hostOrigin: clampOrigin(data.hostOrigin as OriginId),
          hostLevel: Number(data.hostLevel || 1),
          zoneName: String(data.zoneName || 'Act 1-1'),
          areaLevel: Number(data.areaLevel || 1),
          mode: (data.mode === 'atlas' || data.mode === 'pinnacle' ? data.mode : 'campaign') as
            | 'campaign'
            | 'atlas'
            | 'pinnacle',
          visibility: data.visibility === 'private' ? 'private' : 'public',
          status: data.status === 'full' ? 'full' : data.status === 'closed' ? 'closed' : 'open',
          memberCount: Number(data.memberCount || 1),
          maxMembers: 4,
        };
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
