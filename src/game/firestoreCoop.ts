import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { CoopClientCallbacks } from './coopClient';
import type {
  CoopCastPayload,
  CoopChatMessage,
  CoopDamageBroadcast,
  CoopMemberState,
  CoopMonsterKilledBroadcast,
  CoopMonsterSnapshot,
  CoopRoomSnapshot,
  ServerToClientMessage,
} from './coopTypes';
import type { ActiveRunTarget, BossVariantId, DamageType, OriginId, SkillId } from './types';

const WORLD_W = 2400;
const WORLD_H = 1800;
const MARGIN = 110;
const MAX_PARTY_SIZE = 4;
const ALLY_COLORS = ['#D4A853', '#38BDF8', '#34D399', '#C084FC'];
const RARE_AFFIXES = ['Hasted', 'Flame-Touched', 'Frostbound', 'Storm-Herald', 'Juggernaut', 'Void-Touched'];
const BIOME_PALETTES: Record<string, string[]> = {
  cathedral: ['#B91C1C', '#9CA3AF', '#D97706', '#A855F7'],
  ossuary: ['#CBD5E1', '#64748B', '#22C55E', '#60A5FA'],
  foundry: ['#F97316', '#EF4444', '#EAB308', '#A16207'],
  sanctum: ['#F59E0B', '#38BDF8', '#FDE047', '#C084FC'],
  voidspire: ['#9333EA', '#E11D48', '#3B82F6', '#A855F7'],
};
const VALID_BOSS_VARIANTS: ReadonlySet<string> = new Set([
  'act1_prelate',
  'act2_archlich',
  'act3_forgetitan',
  'act4_herald',
  'pinnacle_sovereign',
]);

// Google STUN servers (matches Helios Breach's P2P WebRTC signaling pattern)
const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

interface SimMonster extends CoopMonsterSnapshot {
  speed: number;
  xpValue: number;
  hitCooldown: number;
}

interface PendingHitEntry {
  seq: number;
  monsterId: string;
  damage: number;
  isCrit: boolean;
  element: DamageType;
}

interface RoomEventEntry {
  seq: number;
  kind: 'damage' | 'kill' | 'cleared' | 'portals_exhausted';
  damage?: CoopDamageBroadcast;
  kill?: CoopMonsterKilledBroadcast;
}

interface PlayerIdentityInput {
  uid?: string | null;
  name: string;
  origin: OriginId;
  level: number;
  maxHp: number;
  maxWard: number;
  primarySkillId: SkillId;
}

interface HostPeerLink {
  memberId: string;
  offerId: string;
  pc: RTCPeerConnection;
  ctrlDc: RTCDataChannel | null;
  stateDc: RTCDataChannel | null;
  open: boolean;
}

type P2PToHostPacket =
  | {
      t: 'state';
      x: number;
      y: number;
      facing: number;
      hp: number;
      maxHp: number;
      ward: number;
      maxWard: number;
      level: number;
      alive: boolean;
      primarySkillId: SkillId;
    }
  | {
      t: 'cast';
      cast: Omit<CoopCastPayload, 'clientId'>;
    }
  | {
      t: 'hit';
      monsterId: string;
      damage: number;
      isCrit: boolean;
      element: DamageType;
    }
  | {
      t: 'died';
    };

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeText(input: unknown, maxLen: number, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeRoomCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) code += alphabet[bytes[i] % alphabet.length];
  } else {
    for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function stripUndefined<T>(val: T): T {
  if (val === undefined) return null as unknown as T;
  if (val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefined(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = stripUndefined(v);
    }
  }
  return out as T;
}

function sanitizeRun(raw: ActiveRunTarget): ActiveRunTarget {
  const mode = raw.mode === 'atlas' || raw.mode === 'pinnacle' ? raw.mode : 'campaign';
  const biome =
    raw.biome === 'ossuary' ||
    raw.biome === 'foundry' ||
    raw.biome === 'sanctum' ||
    raw.biome === 'voidspire'
      ? raw.biome
      : 'cathedral';
  const cleaned: ActiveRunTarget = {
    mode,
    areaLevel: clamp(Math.round(raw.areaLevel || 1), 1, 100),
    name: sanitizeText(raw.name, 80, 'Act 1-1: Ashen Shore'),
    biome,
    bossName: sanitizeText(raw.bossName, 64, 'Warden of Ash'),
    killsToBoss: clamp(Math.round(raw.killsToBoss || 20), 8, 60),
    iiq: clamp(Number(raw.iiq || 0), 0, 1000),
    iir: clamp(Number(raw.iir || 0), 0, 1500),
    packSize: clamp(Number(raw.packSize || 0), 0, 200),
    monsterLifeMult: clamp(Number(raw.monsterLifeMult || 1), 0.5, 10),
    monsterDamageMult: clamp(Number(raw.monsterDamageMult || 1), 0.5, 10),
    monsterSpeedMult: clamp(Number(raw.monsterSpeedMult || 1), 0.5, 3),
    extraMonsterProj: clamp(Number(raw.extraMonsterProj || 0), 0, 6),
    twinBoss: Boolean(raw.twinBoss),
  };
  if (raw.isTown) cleaned.isTown = true;
  if (raw.isHideout) cleaned.isHideout = true;
  if (raw.townAct === 1 || raw.townAct === 2 || raw.townAct === 3 || raw.townAct === 4) {
    cleaned.townAct = raw.townAct;
  }
  if (raw.zoneId) cleaned.zoneId = raw.zoneId.slice(0, 64);
  if (raw.nextZoneId) cleaned.nextZoneId = raw.nextZoneId.slice(0, 64);
  if (raw.nextZoneLabel) cleaned.nextZoneLabel = raw.nextZoneLabel.slice(0, 80);
  if (raw.waystone) cleaned.waystone = stripUndefined(raw.waystone);
  if (mode !== 'campaign') {
    cleaned.portalsRemaining = clamp(Number(raw.portalsRemaining ?? 6), 1, 6);
  }
  if (raw.bossTitle) cleaned.bossTitle = sanitizeText(raw.bossTitle, 80, '');
  if (raw.bossVariant && VALID_BOSS_VARIANTS.has(raw.bossVariant)) {
    cleaned.bossVariant = raw.bossVariant as BossVariantId;
  }
  return stripUndefined(cleaned);
}

function getPartyScaling(memberCount: number) {
  const extra = Math.max(0, memberCount - 1);
  return {
    partyLifeMult: Number((1 + extra * 0.5).toFixed(2)),
    partyLootBonusPct: extra * 35,
  };
}

function toCompactMonster(m: SimMonster): CoopMonsterSnapshot {
  const out: CoopMonsterSnapshot = {
    id: m.id,
    x: Math.round(m.x),
    y: Math.round(m.y),
    hp: Math.round(m.hp),
    maxHp: Math.round(m.maxHp),
    radius: m.radius,
    isRare: m.isRare,
    isMagic: m.isMagic,
    isBoss: m.isBoss,
    archetype: m.archetype,
    color: m.color,
  };
  if (m.name) out.name = m.name;
  if (m.affixes && m.affixes.length > 0) out.affixes = m.affixes;
  if (m.bossPhase !== undefined) out.bossPhase = m.bossPhase;
  if (m.bossVariant) out.bossVariant = m.bossVariant;
  if (m.attackTelegraph !== undefined) out.attackTelegraph = Number(m.attackTelegraph.toFixed(2));
  return out;
}

function toTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function reportFirestoreError(err: unknown, op: OperationType, path: string): void {
  try {
    handleFirestoreError(err, op, path);
  } catch {
    // handleFirestoreError logs the structured JSON before throwing
  }
}

function waitIceGather(pc: RTCPeerConnection, timeoutMs = 2200): Promise<void> {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', onState);
      pc.removeEventListener('icecandidate', onCand);
      resolve();
    };
    const onState = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };
    const onCand = (e: RTCPeerConnectionIceEvent) => {
      if (!e.candidate) finish();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onState);
    pc.addEventListener('icecandidate', onCand);
  });
}

/**
 * Serverless Co-op Transport for GitHub Pages & static deployments.
 * Mirrors Helios Breach's architecture:
 * - Host-authoritative simulation running in the Host's browser (0ms host latency)
 * - Firebase Firestore signaling -> Dual WebRTC P2P DataChannels per guest
 *   ('arpg-ctrl' ordered reliable + 'arpg-state' unordered 15Hz stream)
 * - Automatic Firestore Relay fallback for any guest behind strict symmetric NATs
 */
export class FirestoreCoopSession {
  private callbacks: CoopClientCallbacks;
  private connected = false;
  private memberId: string | null = null;
  private roomCode: string | null = null;
  private isHost = false;
  private joinedEmitted = false;
  private closed = false;

  // Listeners & timers
  private unsubRoom: Unsubscribe | null = null;
  private unsubMembers: Unsubscribe | null = null;
  private unsubMessages: Unsubscribe | null = null;
  private hostSimTimer: number | null = null;
  private memberFlushTimer: number | null = null;

  // Local member state & throttled Firestore relay sync
  private localMember: CoopMemberState | null = null;
  private localCastSeq = 0;
  private localLastCast: Record<string, unknown> = {};
  private localHitSeq = 0;
  private localPendingHits: PendingHitEntry[] = [];
  private localDeathSeq = 0;
  private localRtcOffer: Record<string, unknown> = {};
  private lastMemberWriteAt = 0;
  private lastWrittenPos = { x: 0, y: 0, hp: 0, ward: 0, alive: true, level: 1, skill: '' };
  private memberWriteInFlight = false;
  private memberDirty = false;
  private memberUrgent = false;

  // WebRTC P2P state (Guest side)
  private guestPc: RTCPeerConnection | null = null;
  private guestCtrlDc: RTCDataChannel | null = null;
  private guestStateDc: RTCDataChannel | null = null;
  private guestP2PActive = false;
  private guestOfferId = '';
  private guestAppliedAnswerId = '';
  private lastGuestP2PStateSentAt = 0;

  // WebRTC P2P state (Host side: up to 3 guests)
  private hostPeers = new Map<string, HostPeerLink>();
  private hostRtcAnswers: Record<string, { id: string; type: string; sdp: string }> = {};

  // Shared observed state
  private partyName = '';
  private visibility: 'public' | 'private' = 'public';
  private hostClientId = '';
  private currentRun: ActiveRunTarget | null = null;
  private zoneRevision = 1;
  private members = new Map<string, CoopMemberState>();
  private seenCastSeqByMember = new Map<string, number>();
  private seenHitSeqByMember = new Map<string, number>();
  private seenDeathSeqByMember = new Map<string, number>();
  private seenMessageIds = new Set<string>();
  private lastProcessedEventSeq = 0;

  // Host-only simulation state
  private hostMonsters = new Map<string, SimMonster>();
  private hostKillsInZone = 0;
  private hostBossActive = false;
  private hostBossSpawnedThisRun = false;
  private hostExitPortalOpen = false;
  private hostPortalsRemaining: number | null = null;
  private hostSpawnTimer = 0.5;
  private hostNextMonsterSeq = 0;
  private hostNextEventSeq = 0;
  private hostRecentEvents: RoomEventEntry[] = [];
  private lastRoomWriteAt = 0;
  private roomWriteInFlight = false;
  private roomDirtyImmediate = false;
  private lastPublishedSummary = '';

  private unloadHandler: (() => void) | null = null;

  constructor(callbacks: CoopClientCallbacks) {
    this.callbacks = callbacks;
  }

  public getClientId(): string | null {
    return this.memberId;
  }

  public isConnected(): boolean {
    return this.connected && !this.closed;
  }

  private requireVerifiedUser() {
    const u = auth.currentUser;
    if (!u || !u.emailVerified) {
      this.callbacks.onRoomError?.(
        'Sign in with Google to host or join online co-op on GitHub Pages.'
      );
      return null;
    }
    return u;
  }

  private createMemberId(uid: string): string {
    const tag = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6) || 'exile';
    return `${uid.slice(0, 24)}_${tag}`;
  }

  public async createRoom(params: {
    partyName: string;
    visibility: 'public' | 'private';
    roomCode?: string;
    player: PlayerIdentityInput;
    run: ActiveRunTarget;
  }): Promise<void> {
    this.disconnect();
    this.closed = false;

    const u = this.requireVerifiedUser();
    if (!u) return;

    this.callbacks.onConnectionChange?.('connecting');

    const code = sanitizeRoomCode(params.roomCode || '') || generateRoomCode();
    const memberId = this.createMemberId(u.uid);
    const cleanRun = sanitizeRun(params.run);
    const cleanName = sanitizeText(params.partyName, 48, `${params.player.name}'s Party`);
    const safePartyName = cleanName.length >= 2 ? cleanName : `${params.player.name}'s Run`;

    this.roomCode = code;
    this.memberId = memberId;
    this.isHost = true;
    this.partyName = safePartyName;
    this.visibility = params.visibility === 'private' ? 'private' : 'public';
    this.hostClientId = memberId;
    this.currentRun = cleanRun;
    this.zoneRevision = 1;
    this.joinedEmitted = false;
    this.hostRtcAnswers = {};

    const hostMember: CoopMemberState = {
      clientId: memberId,
      uid: u.uid,
      name: sanitizeText(params.player.name, 40, 'Exile'),
      origin: params.player.origin,
      level: Math.max(1, Math.round(params.player.level || 1)),
      x: WORLD_W * 0.5,
      y: WORLD_H - 210,
      facing: -Math.PI / 2,
      hp: Math.max(1, Math.round(params.player.maxHp || 120)),
      maxHp: Math.max(1, Math.round(params.player.maxHp || 120)),
      ward: Math.max(0, Math.round(params.player.maxWard || 0)),
      maxWard: Math.max(0, Math.round(params.player.maxWard || 0)),
      alive: true,
      isHost: true,
      primarySkillId: params.player.primarySkillId,
      color: ALLY_COLORS[0],
    };

    this.localMember = hostMember;
    this.members.clear();
    this.members.set(memberId, hostMember);
    this.resetHostZoneState(cleanRun);

    const roomPath = `coopRooms/${code}`;
    const memberPath = `coopRooms/${code}/members/${memberId}`;

    try {
      await setDoc(doc(db, 'coopRooms', code), {
        roomCode: code,
        partyName: this.partyName,
        visibility: this.visibility,
        status: 'open',
        hostUid: u.uid,
        hostClientId: memberId,
        zoneRevision: 1,
        run: cleanRun,
        monsters: Array.from(this.hostMonsters.values()).slice(0, 24).map(toCompactMonster),
        recentEvents: [],
        killsInZone: 0,
        killsToBoss: cleanRun.killsToBoss,
        bossActive: false,
        bossHp: 0,
        bossMaxHp: 1,
        bossPhase: 1,
        exitPortalOpen: false,
        portalsRemaining: this.hostPortalsRemaining === null ? -1 : this.hostPortalsRemaining,
        memberCount: 1,
        rtcAnswers: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, roomPath);
      this.callbacks.onConnectionChange?.('disconnected');
      this.callbacks.onRoomError?.('Could not open cloud co-op room. Please try again.');
      this.cleanupLocalOnly();
      return;
    }

    try {
      await setDoc(doc(db, 'coopRooms', code, 'members', memberId), this.buildMemberCreateDoc(u.uid, code, hostMember));
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, memberPath);
      this.callbacks.onConnectionChange?.('disconnected');
      this.callbacks.onRoomError?.('Could not join your cloud co-op room.');
      this.cleanupLocalOnly();
      return;
    }

    this.connected = true;
    this.callbacks.onConnectionChange?.('connected');
    this.callbacks.onWelcome?.(memberId);

    void this.postMessageInternal(
      u.uid,
      code,
      'system',
      'Reliquary',
      `${hostMember.name} opened party "${this.partyName}" (Code: ${code}).`,
      true
    );

    this.startListeners(code);
    this.startHostLoop();
    this.startMemberFlushLoop();
    this.installUnloadHandler();

    const snapshot = this.buildHostSnapshot();
    this.joinedEmitted = true;
    this.callbacks.onRoomJoined?.(snapshot, [
      {
        id: `sys_init_${Date.now()}`,
        senderId: 'system',
        senderName: 'Reliquary',
        text: `${hostMember.name} opened party "${this.partyName}" (Code: ${code}).`,
        timestamp: Date.now(),
        system: true,
      },
    ]);
  }

  public async joinRoom(params: { roomCode: string; player: PlayerIdentityInput }): Promise<void> {
    this.disconnect();
    this.closed = false;

    const u = this.requireVerifiedUser();
    if (!u) return;

    const code = sanitizeRoomCode(params.roomCode);
    if (code.length < 4) {
      this.callbacks.onRoomError?.('Enter a valid 4-8 character room code.');
      return;
    }

    this.callbacks.onConnectionChange?.('connecting');
    const roomPath = `coopRooms/${code}`;

    let roomData: Record<string, unknown> | null = null;
    try {
      const snap = await getDoc(doc(db, 'coopRooms', code));
      if (!snap.exists()) {
        this.callbacks.onConnectionChange?.('disconnected');
        this.callbacks.onRoomError?.(`Room "${code}" not found or has already closed.`);
        return;
      }
      roomData = snap.data() as Record<string, unknown>;
    } catch (err) {
      reportFirestoreError(err, OperationType.GET, roomPath);
      this.callbacks.onConnectionChange?.('disconnected');
      this.callbacks.onRoomError?.(`Could not access room "${code}". It may be closed.`);
      return;
    }

    if (roomData.status !== 'open') {
      this.callbacks.onConnectionChange?.('disconnected');
      this.callbacks.onRoomError?.(`Room "${code}" is no longer open.`);
      return;
    }

    const existingCount = Number(roomData.memberCount || 1);
    if (existingCount >= MAX_PARTY_SIZE) {
      this.callbacks.onConnectionChange?.('disconnected');
      this.callbacks.onRoomError?.(`Party "${code}" is already full (4/4 Exiles).`);
      return;
    }

    const memberId = this.createMemberId(u.uid);
    const color = ALLY_COLORS[existingCount % ALLY_COLORS.length];
    const guestMember: CoopMemberState = {
      clientId: memberId,
      uid: u.uid,
      name: sanitizeText(params.player.name, 40, 'Exile'),
      origin: params.player.origin,
      level: Math.max(1, Math.round(params.player.level || 1)),
      x: WORLD_W * 0.5 + ((existingCount % 3) - 1) * 62,
      y: WORLD_H - 210 + (existingCount % 2) * 30,
      facing: -Math.PI / 2,
      hp: Math.max(1, Math.round(params.player.maxHp || 120)),
      maxHp: Math.max(1, Math.round(params.player.maxHp || 120)),
      ward: Math.max(0, Math.round(params.player.maxWard || 0)),
      maxWard: Math.max(0, Math.round(params.player.maxWard || 0)),
      alive: true,
      isHost: false,
      primarySkillId: params.player.primarySkillId,
      color,
    };

    const memberPath = `coopRooms/${code}/members/${memberId}`;
    try {
      await setDoc(doc(db, 'coopRooms', code, 'members', memberId), this.buildMemberCreateDoc(u.uid, code, guestMember));
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, memberPath);
      this.callbacks.onConnectionChange?.('disconnected');
      this.callbacks.onRoomError?.('Could not join co-op party. Please try again.');
      return;
    }

    this.roomCode = code;
    this.memberId = memberId;
    this.isHost = false;
    this.partyName = String(roomData.partyName || 'Co-op Party');
    this.visibility = roomData.visibility === 'private' ? 'private' : 'public';
    this.hostClientId = String(roomData.hostClientId || '');
    this.currentRun = sanitizeRun(roomData.run as ActiveRunTarget);
    this.zoneRevision = Number(roomData.zoneRevision || 1);
    this.localMember = guestMember;
    this.members.clear();
    this.members.set(memberId, guestMember);
    this.joinedEmitted = false;

    const initEvents = Array.isArray(roomData.recentEvents)
      ? (roomData.recentEvents as RoomEventEntry[])
      : [];
    this.lastProcessedEventSeq = initEvents.reduce((m, ev) => Math.max(m, Number(ev.seq || 0)), 0);

    this.connected = true;
    this.callbacks.onConnectionChange?.('connected');
    this.callbacks.onWelcome?.(memberId);

    void this.postMessageInternal(
      u.uid,
      code,
      'system',
      'Reliquary',
      `${guestMember.name} joined the party.`,
      true
    );

    this.startListeners(code);
    this.startMemberFlushLoop();
    this.installUnloadHandler();

    // Initiate non-blocking WebRTC P2P upgrade (Firestore relay works immediately while P2P connects!)
    void this.startGuestWebRTCUpgrade();
  }

  public leaveRoom(): void {
    this.disconnect();
  }

  public disconnect(): void {
    if (this.closed && !this.roomCode) return;
    this.closed = true;
    this.connected = false;

    const code = this.roomCode;
    const mid = this.memberId;
    const wasHost = this.isHost;
    const u = auth.currentUser;
    const localName = this.localMember?.name || 'Exile';

    this.cleanupLocalOnly();

    if (code && mid && u && u.emailVerified) {
      if (wasHost) {
        void updateDoc(doc(db, 'coopRooms', code), {
          status: 'closed',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } else {
        void this.postMessageInternal(
          u.uid,
          code,
          'system',
          'Reliquary',
          `${localName} left the party.`,
          true
        );
      }
      void deleteDoc(doc(db, 'coopRooms', code, 'members', mid)).catch(() => {});
    }

    this.callbacks.onConnectionChange?.('disconnected');
  }

  private closeAllWebRTC(): void {
    if (this.guestStateDc) {
      try {
        this.guestStateDc.close();
      } catch {}
      this.guestStateDc = null;
    }
    if (this.guestCtrlDc) {
      try {
        this.guestCtrlDc.close();
      } catch {}
      this.guestCtrlDc = null;
    }
    if (this.guestPc) {
      try {
        this.guestPc.close();
      } catch {}
      this.guestPc = null;
    }
    this.guestP2PActive = false;
    this.guestOfferId = '';
    this.guestAppliedAnswerId = '';
    this.localRtcOffer = {};

    for (const peer of this.hostPeers.values()) {
      try {
        peer.stateDc?.close();
      } catch {}
      try {
        peer.ctrlDc?.close();
      } catch {}
      try {
        peer.pc.close();
      } catch {}
    }
    this.hostPeers.clear();
    this.hostRtcAnswers = {};
  }

  private cleanupLocalOnly(): void {
    this.closeAllWebRTC();
    if (this.unsubRoom) {
      this.unsubRoom();
      this.unsubRoom = null;
    }
    if (this.unsubMembers) {
      this.unsubMembers();
      this.unsubMembers = null;
    }
    if (this.unsubMessages) {
      this.unsubMessages();
      this.unsubMessages = null;
    }
    if (this.hostSimTimer !== null) {
      window.clearInterval(this.hostSimTimer);
      this.hostSimTimer = null;
    }
    if (this.memberFlushTimer !== null) {
      window.clearInterval(this.memberFlushTimer);
      this.memberFlushTimer = null;
    }
    if (this.unloadHandler) {
      window.removeEventListener('beforeunload', this.unloadHandler);
      this.unloadHandler = null;
    }
    this.roomCode = null;
    this.memberId = null;
    this.isHost = false;
    this.joinedEmitted = false;
    this.localMember = null;
    this.members.clear();
    this.hostMonsters.clear();
    this.hostRecentEvents = [];
    this.localPendingHits = [];
    this.seenCastSeqByMember.clear();
    this.seenHitSeqByMember.clear();
    this.seenDeathSeqByMember.clear();
    this.seenMessageIds.clear();
    this.lastProcessedEventSeq = 0;
  }

  private installUnloadHandler(): void {
    if (this.unloadHandler) {
      window.removeEventListener('beforeunload', this.unloadHandler);
    }
    this.unloadHandler = () => {
      const code = this.roomCode;
      const mid = this.memberId;
      const wasHost = this.isHost;
      if (!code || !mid) return;
      if (wasHost) {
        void updateDoc(doc(db, 'coopRooms', code), {
          status: 'closed',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      void deleteDoc(doc(db, 'coopRooms', code, 'members', mid)).catch(() => {});
    };
    window.addEventListener('beforeunload', this.unloadHandler);
  }

  // ==================== WEBRTC P2P UPGRADE (HELIOS BREACH PATTERN) ====================

  private async startGuestWebRTCUpgrade(): Promise<void> {
    if (this.closed || this.isHost || typeof RTCPeerConnection === 'undefined') return;
    try {
      const pc = new RTCPeerConnection(ICE_CONFIG);
      this.guestPc = pc;
      this.guestOfferId = `off_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const ctrlDc = pc.createDataChannel('arpg-ctrl', { ordered: true });
      const stateDc = pc.createDataChannel('arpg-state', { ordered: false, maxRetransmits: 0 });
      this.guestCtrlDc = ctrlDc;
      this.guestStateDc = stateDc;

      const handleIncoming = (ev: MessageEvent) => {
        if (this.closed) return;
        let msg: ServerToClientMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
        } catch {
          return;
        }
        this.dispatchHostMessageToGuest(msg);
      };

      ctrlDc.onopen = () => {
        if (this.closed) return;
        this.guestP2PActive = true;
      };
      ctrlDc.onmessage = handleIncoming;
      stateDc.onmessage = handleIncoming;
      ctrlDc.onclose = () => {
        this.guestP2PActive = false;
      };
      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === 'disconnected' ||
          pc.connectionState === 'failed' ||
          pc.connectionState === 'closed'
        ) {
          this.guestP2PActive = false;
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitIceGather(pc, 2200);
      if (this.closed || this.guestPc !== pc || !pc.localDescription) return;

      this.localRtcOffer = {
        id: this.guestOfferId,
        type: pc.localDescription.type,
        sdp: pc.localDescription.sdp,
      };
      this.memberDirty = true;
      this.memberUrgent = true;
      void this.flushLocalMemberToFirestore();
    } catch {
      // Strict browser/NAT -> Firestore relay continues seamlessly
      this.guestP2PActive = false;
    }
  }

  private async hostAcceptGuestOffer(
    guestMemberId: string,
    offerObj: { id: string; type: string; sdp: string }
  ): Promise<void> {
    if (this.closed || !this.isHost || typeof RTCPeerConnection === 'undefined') return;
    const existing = this.hostPeers.get(guestMemberId);
    if (existing && existing.offerId === offerObj.id) return;
    if (existing) {
      try {
        existing.stateDc?.close();
        existing.ctrlDc?.close();
        existing.pc.close();
      } catch {}
      this.hostPeers.delete(guestMemberId);
    }

    try {
      const pc = new RTCPeerConnection(ICE_CONFIG);
      const link: HostPeerLink = {
        memberId: guestMemberId,
        offerId: offerObj.id,
        pc,
        ctrlDc: null,
        stateDc: null,
        open: false,
      };
      this.hostPeers.set(guestMemberId, link);

      pc.ondatachannel = (ev) => {
        const dc = ev.channel;
        if (dc.label === 'arpg-state') {
          link.stateDc = dc;
          dc.onmessage = (e) => this.handleGuestP2PPacket(guestMemberId, String(e.data));
          return;
        }
        link.ctrlDc = dc;
        dc.onopen = () => {
          link.open = true;
        };
        dc.onmessage = (e) => this.handleGuestP2PPacket(guestMemberId, String(e.data));
        dc.onclose = () => {
          link.open = false;
        };
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === 'disconnected' ||
          pc.connectionState === 'failed' ||
          pc.connectionState === 'closed'
        ) {
          link.open = false;
        }
      };

      await pc.setRemoteDescription({
        type: offerObj.type as RTCSdpType,
        sdp: offerObj.sdp,
      });
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await waitIceGather(pc, 2200);
      if (this.closed || !this.isHost || this.hostPeers.get(guestMemberId) !== link || !pc.localDescription) {
        return;
      }

      this.hostRtcAnswers[guestMemberId] = {
        id: offerObj.id,
        type: pc.localDescription.type,
        sdp: pc.localDescription.sdp,
      };
      this.roomDirtyImmediate = true;
      void this.flushHostRoomToFirestore(true);
    } catch {
      // Guest stays on Firestore relay seamlessly
    }
  }

  private handleGuestP2PPacket(guestMemberId: string, raw: string): void {
    if (!this.isHost || this.closed) return;
    let pkt: P2PToHostPacket;
    try {
      pkt = JSON.parse(raw) as P2PToHostPacket;
    } catch {
      return;
    }
    const mem = this.members.get(guestMemberId);
    if (!mem) return;

    if (pkt.t === 'state') {
      mem.x = clamp(Math.round(pkt.x), MARGIN, WORLD_W - MARGIN);
      mem.y = clamp(Math.round(pkt.y), MARGIN, WORLD_H - MARGIN);
      mem.facing = Number(clamp(pkt.facing, -Math.PI * 2, Math.PI * 2).toFixed(3));
      mem.hp = clamp(Math.round(pkt.hp), 0, 10000000);
      mem.maxHp = clamp(Math.round(pkt.maxHp), 1, 10000000);
      mem.ward = clamp(Math.round(pkt.ward), 0, 10000000);
      mem.maxWard = clamp(Math.round(pkt.maxWard), 0, 10000000);
      mem.level = Math.max(1, Math.round(pkt.level || 1));
      mem.alive = Boolean(pkt.alive);
      mem.primarySkillId = pkt.primarySkillId;
    } else if (pkt.t === 'cast') {
      const payload: CoopCastPayload = { clientId: guestMemberId, ...pkt.cast };
      this.callbacks.onRemoteCast?.(payload);
      this.broadcastP2PReliable({ type: 'player:cast', cast: payload }, guestMemberId);
    } else if (pkt.t === 'hit') {
      this.applyDamageOnHost(
        guestMemberId,
        String(pkt.monsterId).slice(0, 64),
        clamp(Math.round(pkt.damage), 1, 500000),
        Boolean(pkt.isCrit),
        pkt.element
      );
    } else if (pkt.t === 'died') {
      this.consumePortalOnHost(mem.name);
    }
  }

  private broadcastP2PReliable(msg: ServerToClientMessage, excludeMemberId?: string): void {
    if (this.hostPeers.size === 0) return;
    const raw = JSON.stringify(msg);
    for (const [mid, peer] of this.hostPeers.entries()) {
      if (mid === excludeMemberId || !peer.open || !peer.ctrlDc || peer.ctrlDc.readyState !== 'open') continue;
      if (peer.ctrlDc.bufferedAmount < 65536) {
        try {
          peer.ctrlDc.send(raw);
        } catch {}
      }
    }
  }

  private broadcastP2PState(msg: Extract<ServerToClientMessage, { type: 'room:tick' }>): void {
    if (this.hostPeers.size === 0) return;
    const raw = JSON.stringify(msg);
    for (const peer of this.hostPeers.values()) {
      if (!peer.open) continue;
      // Helios Breach MTU safety: unordered UDP/SCTP under 15.5KB, otherwise reliable fallback
      if (raw.length <= 15500 && peer.stateDc && peer.stateDc.readyState === 'open') {
        if (peer.stateDc.bufferedAmount < 32768) {
          try {
            peer.stateDc.send(raw);
          } catch {}
        }
      } else if (peer.ctrlDc && peer.ctrlDc.readyState === 'open' && peer.ctrlDc.bufferedAmount < 65536) {
        try {
          peer.ctrlDc.send(raw);
        } catch {}
      }
    }
  }

  private allRemoteGuestsOnP2P(): boolean {
    let remoteCount = 0;
    for (const mid of this.members.keys()) {
      if (mid === this.memberId) continue;
      remoteCount += 1;
      const peer = this.hostPeers.get(mid);
      if (!peer || !peer.open) return false;
    }
    return remoteCount > 0;
  }

  private dispatchHostMessageToGuest(msg: ServerToClientMessage): void {
    switch (msg.type) {
      case 'room:tick':
        this.callbacks.onRoomTick?.(msg);
        break;
      case 'room:zone_changed':
        this.callbacks.onZoneChanged?.(msg.snapshot);
        break;
      case 'player:cast':
        this.callbacks.onRemoteCast?.(msg.cast);
        break;
      case 'combat:damage':
        this.callbacks.onCombatDamage?.(msg.hit);
        break;
      case 'monster:killed':
        this.callbacks.onMonsterKilled?.(msg.kill);
        break;
      case 'zone:cleared':
        this.callbacks.onZoneCleared?.(msg.run);
        break;
      case 'map:portals_exhausted':
        this.callbacks.onPortalsExhausted?.(msg.run);
        break;
    }
  }

  // ==================== PUBLIC CO-OP ACTIONS ====================

  public changeZone(run: ActiveRunTarget): void {
    if (!this.isConnected() || !this.isHost || !this.roomCode) return;
    const cleanRun = sanitizeRun(run);
    this.zoneRevision += 1;
    this.resetHostZoneState(cleanRun);
    this.roomDirtyImmediate = true;

    const u = auth.currentUser;
    if (u && u.emailVerified) {
      void this.postMessageInternal(
        u.uid,
        this.roomCode,
        'system',
        'Reliquary',
        `Party Leader opened ${cleanRun.name} (Area Lv ${cleanRun.areaLevel}).`,
        true
      );
    }

    const snap = this.buildHostSnapshot();
    this.callbacks.onZoneChanged?.(snap);
    this.broadcastP2PReliable({ type: 'room:zone_changed', snapshot: snap });
    void this.flushHostRoomToFirestore(true);
  }

  public sendPlayerState(state: {
    x: number;
    y: number;
    facing: number;
    hp: number;
    maxHp: number;
    ward: number;
    maxWard: number;
    level: number;
    alive: boolean;
    primarySkillId: SkillId;
  }): void {
    if (!this.isConnected() || !this.localMember) return;
    const m = this.localMember;
    m.x = clamp(Math.round(state.x), MARGIN, WORLD_W - MARGIN);
    m.y = clamp(Math.round(state.y), MARGIN, WORLD_H - MARGIN);
    m.facing = Number(clamp(state.facing, -Math.PI * 2, Math.PI * 2).toFixed(3));
    m.hp = clamp(Math.round(state.hp), 0, 10000000);
    m.maxHp = clamp(Math.round(state.maxHp), 1, 10000000);
    m.ward = clamp(Math.round(state.ward), 0, 10000000);
    m.maxWard = clamp(Math.round(state.maxWard), 0, 10000000);
    m.level = Math.max(1, Math.round(state.level || 1));
    m.alive = Boolean(state.alive);
    m.primarySkillId = state.primarySkillId;

    if (this.memberId) {
      this.members.set(this.memberId, { ...m });
    }

    // Fast path: direct WebRTC P2P unordered state channel at ~20Hz (zero Firestore writes!)
    if (!this.isHost && this.guestP2PActive && this.guestStateDc && this.guestStateDc.readyState === 'open') {
      const now = performance.now();
      if (now - this.lastGuestP2PStateSentAt >= 50 && this.guestStateDc.bufferedAmount < 16384) {
        this.lastGuestP2PStateSentAt = now;
        const pkt: P2PToHostPacket = {
          t: 'state',
          x: m.x,
          y: m.y,
          facing: m.facing,
          hp: m.hp,
          maxHp: m.maxHp,
          ward: m.ward,
          maxWard: m.maxWard,
          level: m.level,
          alive: m.alive,
          primarySkillId: m.primarySkillId,
        };
        try {
          this.guestStateDc.send(JSON.stringify(pkt));
        } catch {}
      }
      return;
    }

    const moved =
      Math.hypot(m.x - this.lastWrittenPos.x, m.y - this.lastWrittenPos.y) >= 10 ||
      Math.abs(m.hp - this.lastWrittenPos.hp) >= 3 ||
      Math.abs(m.ward - this.lastWrittenPos.ward) >= 3 ||
      m.alive !== this.lastWrittenPos.alive ||
      m.level !== this.lastWrittenPos.level ||
      m.primarySkillId !== this.lastWrittenPos.skill;

    if (moved) {
      this.memberDirty = true;
    }
  }

  public sendCast(cast: {
    skillId: SkillId;
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    element: DamageType;
    aoeMult: number;
    projCount: number;
    chains: number;
    pierce: number;
  }): void {
    if (!this.isConnected() || !this.memberId) return;
    const compactCast = {
      skillId: cast.skillId,
      x: Math.round(cast.x),
      y: Math.round(cast.y),
      targetX: Math.round(cast.targetX),
      targetY: Math.round(cast.targetY),
      element: cast.element,
      aoeMult: Number(clamp(cast.aoeMult, 0.4, 4).toFixed(2)),
      projCount: Math.max(1, Math.round(cast.projCount)),
      chains: clamp(Math.round(cast.chains), 0, 8),
      pierce: clamp(Math.round(cast.pierce), 0, 8),
    };

    if (this.isHost) {
      this.broadcastP2PReliable({
        type: 'player:cast',
        cast: { clientId: this.memberId, ...compactCast },
      });
      if (this.allRemoteGuestsOnP2P()) return;
    } else if (this.guestP2PActive && this.guestCtrlDc && this.guestCtrlDc.readyState === 'open') {
      const pkt: P2PToHostPacket = { t: 'cast', cast: compactCast };
      try {
        this.guestCtrlDc.send(JSON.stringify(pkt));
        return;
      } catch {}
    }

    this.localCastSeq += 1;
    this.localLastCast = compactCast;
    this.memberDirty = true;
    this.memberUrgent = true;
  }

  public sendCombatHit(hit: {
    monsterId: string;
    damage: number;
    isCrit: boolean;
    element: DamageType;
  }): void {
    if (!this.isConnected() || !this.memberId) return;
    const dmg = clamp(Math.round(hit.damage), 1, 500000);
    if (this.isHost) {
      this.applyDamageOnHost(this.memberId, hit.monsterId, dmg, Boolean(hit.isCrit), hit.element);
      return;
    }
    if (this.guestP2PActive && this.guestCtrlDc && this.guestCtrlDc.readyState === 'open') {
      const pkt: P2PToHostPacket = {
        t: 'hit',
        monsterId: hit.monsterId.slice(0, 64),
        damage: dmg,
        isCrit: Boolean(hit.isCrit),
        element: hit.element,
      };
      try {
        this.guestCtrlDc.send(JSON.stringify(pkt));
        return;
      } catch {}
    }
    this.localHitSeq += 1;
    this.localPendingHits.push({
      seq: this.localHitSeq,
      monsterId: hit.monsterId.slice(0, 64),
      damage: dmg,
      isCrit: Boolean(hit.isCrit),
      element: hit.element,
    });
    if (this.localPendingHits.length > 16) {
      this.localPendingHits = this.localPendingHits.slice(-16);
    }
    this.memberDirty = true;
    this.memberUrgent = true;
  }

  public sendPlayerDied(): void {
    if (!this.isConnected()) return;
    if (this.isHost) {
      this.consumePortalOnHost(this.localMember?.name || 'Exile');
      return;
    }
    if (this.guestP2PActive && this.guestCtrlDc && this.guestCtrlDc.readyState === 'open') {
      try {
        this.guestCtrlDc.send(JSON.stringify({ t: 'died' } satisfies P2PToHostPacket));
        return;
      } catch {}
    }
    this.localDeathSeq += 1;
    this.memberDirty = true;
    this.memberUrgent = true;
  }

  public sendChat(text: string): void {
    if (!this.isConnected() || !this.roomCode || !this.memberId || !this.localMember) return;
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return;
    const trimmed = sanitizeText(text, 200, '');
    if (!trimmed) return;
    void this.postMessageInternal(
      u.uid,
      this.roomCode,
      this.memberId,
      this.localMember.name,
      trimmed,
      false
    );
  }

  private buildMemberCreateDoc(uid: string, code: string, m: CoopMemberState) {
    return {
      memberId: m.clientId,
      roomCode: code,
      uid,
      name: m.name,
      origin: m.origin,
      level: m.level,
      x: m.x,
      y: m.y,
      facing: m.facing,
      hp: m.hp,
      maxHp: m.maxHp,
      ward: m.ward,
      maxWard: m.maxWard,
      alive: m.alive,
      primarySkillId: m.primarySkillId,
      color: m.color,
      castSeq: this.localCastSeq,
      lastCast: this.localLastCast,
      hitSeq: this.localHitSeq,
      pendingHits: this.localPendingHits,
      deathSeq: this.localDeathSeq,
      rtcOffer: this.localRtcOffer,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  }

  private startMemberFlushLoop(): void {
    if (this.memberFlushTimer !== null) window.clearInterval(this.memberFlushTimer);
    this.memberFlushTimer = window.setInterval(() => {
      if (!this.isConnected() || !this.roomCode || !this.memberId || !this.localMember) return;
      if (this.memberWriteInFlight) return;
      const now = Date.now();
      const elapsed = now - this.lastMemberWriteAt;
      // When P2P is active, only send a 15-second presence keepalive to Firestore (zero gameplay quota!)
      const isP2POnly = (!this.isHost && this.guestP2PActive) || (this.isHost && this.allRemoteGuestsOnP2P());
      if (isP2POnly) {
        if (elapsed >= 15000) {
          void this.flushLocalMemberToFirestore();
        }
        return;
      }
      const heartbeatDue = elapsed >= 12000;
      const urgentDue = this.memberUrgent && elapsed >= 220;
      const normalDue = this.memberDirty && elapsed >= 450;
      if (!heartbeatDue && !urgentDue && !normalDue) return;
      void this.flushLocalMemberToFirestore();
    }, 120);
  }

  private async flushLocalMemberToFirestore(): Promise<void> {
    if (!this.roomCode || !this.memberId || !this.localMember || this.memberWriteInFlight) return;
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return;

    const m = this.localMember;
    const path = `coopRooms/${this.roomCode}/members/${this.memberId}`;
    this.memberWriteInFlight = true;
    this.memberDirty = false;
    this.memberUrgent = false;
    this.lastMemberWriteAt = Date.now();
    this.lastWrittenPos = {
      x: m.x,
      y: m.y,
      hp: m.hp,
      ward: m.ward,
      alive: m.alive,
      level: m.level,
      skill: m.primarySkillId,
    };

    try {
      await updateDoc(doc(db, 'coopRooms', this.roomCode, 'members', this.memberId), {
        name: m.name,
        origin: m.origin,
        level: m.level,
        x: m.x,
        y: m.y,
        facing: m.facing,
        hp: m.hp,
        maxHp: m.maxHp,
        ward: m.ward,
        maxWard: m.maxWard,
        alive: m.alive,
        primarySkillId: m.primarySkillId,
        color: m.color,
        castSeq: this.localCastSeq,
        lastCast: this.localLastCast,
        hitSeq: this.localHitSeq,
        pendingHits: this.localPendingHits.slice(-16),
        deathSeq: this.localDeathSeq,
        rtcOffer: this.localRtcOffer,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (!this.closed) {
        reportFirestoreError(err, OperationType.UPDATE, path);
      }
    } finally {
      this.memberWriteInFlight = false;
    }
  }

  private startListeners(code: string): void {
    const roomPath = `coopRooms/${code}`;
    const membersPath = `coopRooms/${code}/members`;
    const messagesPath = `coopRooms/${code}/messages`;

    // 1. Subscribe to members subcollection (bounded to 4, single where -> zero composite index!)
    const membersQuery = query(
      collection(db, 'coopRooms', code, 'members'),
      where('roomCode', '==', code),
      limit(MAX_PARTY_SIZE)
    );

    this.unsubMembers = onSnapshot(
      membersQuery,
      (snap) => {
        if (this.closed) return;
        const now = Date.now();
        const nextMembers = new Map<string, CoopMemberState>();

        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          const mid = String(d.memberId || docSnap.id);
          const updatedMs = toTimestampMs(d.updatedAt);
          if (mid !== this.memberId && now - updatedMs > 40000) continue;

          // If this remote member is streaming live over P2P, keep their fresher P2P coordinates
          const existingPeer = this.isHost ? this.hostPeers.get(mid) : undefined;
          const prevMem = this.members.get(mid);
          const useFreshP2P = Boolean(existingPeer?.open && prevMem);

          const mem: CoopMemberState = useFreshP2P && prevMem
            ? { ...prevMem, isHost: mid === this.hostClientId }
            : {
                clientId: mid,
                uid: String(d.uid || ''),
                name: String(d.name || 'Exile'),
                origin: (d.origin === 'shadow' || d.origin === 'occultist' ? d.origin : 'vanguard') as OriginId,
                level: Number(d.level || 1),
                x: Number(d.x ?? WORLD_W * 0.5),
                y: Number(d.y ?? WORLD_H - 210),
                facing: Number(d.facing ?? -Math.PI / 2),
                hp: Number(d.hp ?? 100),
                maxHp: Math.max(1, Number(d.maxHp ?? 100)),
                ward: Number(d.ward ?? 0),
                maxWard: Number(d.maxWard ?? 0),
                alive: d.alive !== false,
                isHost: mid === this.hostClientId,
                primarySkillId: String(d.primarySkillId || 'cinder_cleave') as SkillId,
                color: String(d.color || ALLY_COLORS[0]),
              };
          nextMembers.set(mid, mem);

          if (mid !== this.memberId) {
            // Host accepts incoming guest WebRTC P2P offer
            if (this.isHost && d.rtcOffer && typeof d.rtcOffer === 'object') {
              const off = d.rtcOffer as Record<string, unknown>;
              if (typeof off.id === 'string' && typeof off.type === 'string' && typeof off.sdp === 'string') {
                void this.hostAcceptGuestOffer(mid, { id: off.id, type: off.type, sdp: off.sdp });
              }
            }

            // Firestore Relay fallback cast handling (when P2P isn't active for this member)
            if (!useFreshP2P) {
              const castSeq = Number(d.castSeq || 0);
              const prevCastSeq = this.seenCastSeqByMember.get(mid);
              if (prevCastSeq === undefined) {
                this.seenCastSeqByMember.set(mid, castSeq);
              } else if (castSeq > prevCastSeq && d.lastCast && typeof d.lastCast === 'object') {
                this.seenCastSeqByMember.set(mid, castSeq);
                const lc = d.lastCast as Record<string, unknown>;
                if (lc.skillId) {
                  const payload: CoopCastPayload = {
                    clientId: mid,
                    skillId: String(lc.skillId) as SkillId,
                    x: Number(lc.x || mem.x),
                    y: Number(lc.y || mem.y),
                    targetX: Number(lc.targetX || mem.x),
                    targetY: Number(lc.targetY || mem.y),
                    element: String(lc.element || 'physical') as DamageType,
                    aoeMult: Number(lc.aoeMult || 1),
                    projCount: Number(lc.projCount || 1),
                    chains: Number(lc.chains || 0),
                    pierce: Number(lc.pierce || 0),
                  };
                  this.callbacks.onRemoteCast?.(payload);
                  if (this.isHost) {
                    this.broadcastP2PReliable({ type: 'player:cast', cast: payload }, mid);
                  }
                }
              }

              if (this.isHost) {
                const hits = Array.isArray(d.pendingHits) ? (d.pendingHits as PendingHitEntry[]) : [];
                const prevHitSeq = this.seenHitSeqByMember.get(mid) ?? 0;
                let maxSeq = prevHitSeq;
                for (const h of hits) {
                  const seq = Number(h.seq || 0);
                  if (seq > prevHitSeq && h.monsterId) {
                    this.applyDamageOnHost(
                      mid,
                      String(h.monsterId),
                      clamp(Number(h.damage || 1), 1, 500000),
                      Boolean(h.isCrit),
                      String(h.element || 'physical') as DamageType
                    );
                    if (seq > maxSeq) maxSeq = seq;
                  }
                }
                if (maxSeq > prevHitSeq) {
                  this.seenHitSeqByMember.set(mid, maxSeq);
                }

                const deathSeq = Number(d.deathSeq || 0);
                const prevDeathSeq = this.seenDeathSeqByMember.get(mid);
                if (prevDeathSeq === undefined) {
                  this.seenDeathSeqByMember.set(mid, deathSeq);
                } else if (deathSeq > prevDeathSeq) {
                  this.seenDeathSeqByMember.set(mid, deathSeq);
                  this.consumePortalOnHost(mem.name);
                }
              }
            }
          }
        }

        if (this.memberId && this.localMember) {
          nextMembers.set(this.memberId, { ...this.localMember, isHost: this.memberId === this.hostClientId });
        }
        this.members = nextMembers;

        // Clean up peers for departed guests
        if (this.isHost) {
          for (const [mid, peer] of this.hostPeers.entries()) {
            if (!nextMembers.has(mid)) {
              try {
                peer.stateDc?.close();
                peer.ctrlDc?.close();
                peer.pc.close();
              } catch {}
              this.hostPeers.delete(mid);
              delete this.hostRtcAnswers[mid];
            }
          }
          this.roomDirtyImmediate = true;
        }
      },
      (err) => {
        if (!this.closed) {
          reportFirestoreError(err, OperationType.LIST, membersPath);
        }
      }
    );

    // 2. Subscribe to room doc (signaling answers + Firestore Relay fallback ticks)
    this.unsubRoom = onSnapshot(
      doc(db, 'coopRooms', code),
      (snap) => {
        if (this.closed) return;
        if (!snap.exists()) {
          this.callbacks.onRoomError?.('The co-op party was closed by the leader.');
          this.disconnect();
          return;
        }
        const d = snap.data();
        if (d.status === 'closed') {
          if (!this.isHost) {
            this.callbacks.onRoomError?.('The party leader closed the co-op session.');
            this.disconnect();
          }
          return;
        }

        if (this.isHost) return;

        // Apply WebRTC SDP answer from Host if available
        if (
          this.memberId &&
          this.guestPc &&
          this.guestPc.signalingState === 'have-local-offer' &&
          d.rtcAnswers &&
          typeof d.rtcAnswers === 'object'
        ) {
          const answers = d.rtcAnswers as Record<string, { id?: string; type?: string; sdp?: string }>;
          const ans = answers[this.memberId];
          if (
            ans &&
            ans.id === this.guestOfferId &&
            ans.id !== this.guestAppliedAnswerId &&
            ans.type &&
            ans.sdp
          ) {
            this.guestAppliedAnswerId = ans.id;
            void this.guestPc
              .setRemoteDescription({ type: ans.type as RTCSdpType, sdp: ans.sdp })
              .catch(() => {});
          }
        }

        const run = sanitizeRun(d.run as ActiveRunTarget);
        const rev = Number(d.zoneRevision || 1);
        const monsters = Array.isArray(d.monsters) ? (d.monsters as CoopMonsterSnapshot[]) : [];
        const portalsVal = Number(d.portalsRemaining ?? -1);
        const portalsRemaining = portalsVal < 0 ? null : portalsVal;
        const membersList = Array.from(this.members.values());
        const scaling = getPartyScaling(Math.max(1, membersList.length));

        const snapshot: CoopRoomSnapshot = {
          roomCode: code,
          partyName: String(d.partyName || this.partyName),
          visibility: d.visibility === 'private' ? 'private' : 'public',
          hostClientId: String(d.hostClientId || this.hostClientId),
          run,
          members: membersList,
          monsters,
          killsInZone: Number(d.killsInZone || 0),
          killsToBoss: Number(d.killsToBoss || run.killsToBoss),
          bossActive: Boolean(d.bossActive),
          bossHp: Number(d.bossHp || 0),
          bossMaxHp: Math.max(1, Number(d.bossMaxHp || 1)),
          bossPhase: Number(d.bossPhase || 1),
          exitPortalOpen: Boolean(d.exitPortalOpen),
          portalsRemaining,
          partyLifeMult: scaling.partyLifeMult,
          partyLootBonusPct: scaling.partyLootBonusPct,
        };

        this.hostClientId = snapshot.hostClientId;
        this.currentRun = run;

        if (!this.joinedEmitted) {
          this.joinedEmitted = true;
          this.zoneRevision = rev;
          this.callbacks.onRoomJoined?.(snapshot, []);
        } else if (rev > this.zoneRevision) {
          this.zoneRevision = rev;
          if (!this.guestP2PActive) {
            this.callbacks.onZoneChanged?.(snapshot);
          }
        } else if (!this.guestP2PActive) {
          // Only apply Firestore relay ticks when P2P DataChannel isn't streaming at 15Hz
          this.callbacks.onRoomTick?.({
            type: 'room:tick',
            members: snapshot.members,
            monsters: snapshot.monsters,
            killsInZone: snapshot.killsInZone,
            killsToBoss: snapshot.killsToBoss,
            bossActive: snapshot.bossActive,
            bossHp: snapshot.bossHp,
            bossMaxHp: snapshot.bossMaxHp,
            bossPhase: snapshot.bossPhase,
            exitPortalOpen: snapshot.exitPortalOpen,
            portalsRemaining: snapshot.portalsRemaining,
            partyLifeMult: snapshot.partyLifeMult,
            partyLootBonusPct: snapshot.partyLootBonusPct,
            hostClientId: snapshot.hostClientId,
          });
        }

        // Process relay events only if P2P isn't handling them directly
        const events = Array.isArray(d.recentEvents) ? (d.recentEvents as RoomEventEntry[]) : [];
        for (const ev of events) {
          const seq = Number(ev.seq || 0);
          if (seq <= this.lastProcessedEventSeq) continue;
          this.lastProcessedEventSeq = seq;
          if (this.guestP2PActive) continue;
          if (ev.kind === 'damage' && ev.damage) {
            this.callbacks.onCombatDamage?.(ev.damage);
          } else if (ev.kind === 'kill' && ev.kill) {
            this.callbacks.onMonsterKilled?.(ev.kill);
          } else if (ev.kind === 'cleared') {
            this.callbacks.onZoneCleared?.(run);
          } else if (ev.kind === 'portals_exhausted') {
            this.callbacks.onPortalsExhausted?.(run);
          }
        }
      },
      (err) => {
        if (!this.closed) {
          reportFirestoreError(err, OperationType.GET, roomPath);
        }
      }
    );

    // 3. Subscribe to chat messages (single where clause -> zero composite index!)
    const messagesQuery = query(
      collection(db, 'coopRooms', code, 'messages'),
      where('roomCode', '==', code),
      limit(40)
    );

    this.unsubMessages = onSnapshot(
      messagesQuery,
      (snap) => {
        if (this.closed) return;
        const parsed: CoopChatMessage[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              senderId: String(d.senderId || 'system'),
              senderName: String(d.senderName || 'Exile'),
              text: String(d.text || ''),
              timestamp: toTimestampMs(d.createdAt),
              system: Boolean(d.system),
            };
          })
          .sort((a, b) => a.timestamp - b.timestamp);

        for (const msg of parsed) {
          if (this.seenMessageIds.has(msg.id)) continue;
          this.seenMessageIds.add(msg.id);
          this.callbacks.onChatMessage?.(msg);
        }
      },
      (err) => {
        if (!this.closed) {
          reportFirestoreError(err, OperationType.LIST, messagesPath);
        }
      }
    );
  }

  private async postMessageInternal(
    uid: string,
    code: string,
    senderId: string,
    senderName: string,
    text: string,
    system: boolean
  ): Promise<void> {
    const cleanText = sanitizeText(text, 200, '');
    if (!cleanText) return;
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6)}`;
    const path = `coopRooms/${code}/messages/${msgId}`;
    try {
      await setDoc(doc(db, 'coopRooms', code, 'messages', msgId), {
        roomCode: code,
        senderUid: uid,
        senderId: senderId.slice(0, 64),
        senderName: sanitizeText(senderName, 40, 'Exile'),
        text: cleanText,
        system,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      if (!this.closed) {
        reportFirestoreError(err, OperationType.CREATE, path);
      }
    }
  }

  // ==================== HOST-AUTHORITATIVE SIMULATION ====================

  private resetHostZoneState(run: ActiveRunTarget): void {
    this.currentRun = run;
    this.hostMonsters.clear();
    this.hostKillsInZone = 0;
    this.hostBossActive = false;
    this.hostBossSpawnedThisRun = false;
    this.hostExitPortalOpen = false;
    this.hostPortalsRemaining = run.mode === 'campaign' ? null : (run.portalsRemaining ?? 6);
    this.hostSpawnTimer = 0.5;
    this.hostRecentEvents = [];

    if (run.isTown) return;

    const initialCount = 6 + Math.min(4, this.members.size * 2);
    for (let i = 0; i < initialCount; i++) {
      this.spawnMonsterOnHost(false);
    }
  }

  private spawnMonsterOnHost(forceBoss: boolean): void {
    if (!this.currentRun || !this.roomCode) return;
    const run = this.currentRun;
    const { partyLifeMult } = getPartyScaling(Math.max(1, this.members.size));
    const lv = run.areaLevel;
    const baseLife = (65 + lv * 22 + Math.pow(lv, 1.55) * 4.5) * run.monsterLifeMult * partyLifeMult;
    const palette = BIOME_PALETTES[run.biome] || BIOME_PALETTES.cathedral;
    const membersArr = Array.from(this.members.values());

    let sx = WORLD_W * 0.5;
    let sy = WORLD_H * 0.5;
    if (forceBoss) {
      sx = WORLD_W * 0.5 + (Math.random() - 0.5) * 160;
      sy = 340 + (Math.random() - 0.5) * 90;
    } else {
      for (let tries = 0; tries < 6; tries++) {
        sx = MARGIN + 90 + Math.random() * (WORLD_W - (MARGIN + 90) * 2);
        sy = MARGIN + 90 + Math.random() * (WORLD_H - (MARGIN + 90) * 2 - 220);
        const minDist = membersArr.reduce((acc, mem) => Math.min(acc, Math.hypot(mem.x - sx, mem.y - sy)), 9999);
        if (minDist > 300) break;
      }
    }

    const id = `fm_${this.roomCode}_${++this.hostNextMonsterSeq}`;

    if (forceBoss) {
      const variant = run.bossVariant;
      const isActBoss =
        variant === 'act1_prelate' ||
        variant === 'act2_archlich' ||
        variant === 'act3_forgetitan' ||
        variant === 'act4_herald';
      const bossMaxHp = Math.round(baseLife * (run.mode === 'pinnacle' ? 18 : isActBoss ? 15.5 : 11.5));
      const bossColor =
        variant === 'act2_archlich'
          ? '#38BDF8'
          : variant === 'act3_forgetitan'
          ? '#F97316'
          : variant === 'act4_herald'
          ? '#C084FC'
          : variant === 'pinnacle_sovereign'
          ? '#D4A853'
          : '#DC2626';

      const boss: SimMonster = {
        id,
        x: sx,
        y: sy,
        hp: bossMaxHp,
        maxHp: bossMaxHp,
        radius: isActBoss || run.mode === 'pinnacle' ? 34 : 30,
        isRare: false,
        isMagic: false,
        isBoss: true,
        archetype: 'boss',
        color: bossColor,
        name: run.bossName,
        bossPhase: 1,
        bossVariant: variant,
        attackTelegraph: 0,
        speed: (variant === 'act3_forgetitan' ? 66 : variant === 'act4_herald' ? 84 : 74) * run.monsterSpeedMult,
        xpValue: Math.round((130 + lv * 34) * (isActBoss ? 1.85 : 1.4)),
        hitCooldown: 0,
      };
      this.hostMonsters.set(id, boss);
      return;
    }

    if (this.hostMonsters.size >= 22) return;

    const roll = Math.random();
    const isRare = roll < 0.14;
    const isMagic = !isRare && roll < 0.42;
    const archetypes: SimMonster['archetype'][] = ['cultist', 'skeleton', 'brute', 'wraith'];
    const archetype = archetypes[Math.floor(Math.random() * archetypes.length)];
    const mult = isRare ? 3.2 : isMagic ? 1.65 : 1.0;
    const maxHp = Math.round(baseLife * mult);
    const affixes = isRare
      ? [RARE_AFFIXES[Math.floor(Math.random() * RARE_AFFIXES.length)]]
      : undefined;

    const mob: SimMonster = {
      id,
      x: sx,
      y: sy,
      hp: maxHp,
      maxHp,
      radius: isRare ? 22 : archetype === 'brute' ? 20 : 15,
      isRare,
      isMagic,
      isBoss: false,
      archetype,
      color: isRare ? '#F59E0B' : isMagic ? '#60A5FA' : palette[Math.floor(Math.random() * palette.length)],
      affixes,
      speed: (archetype === 'wraith' ? 105 : archetype === 'brute' ? 66 : 84) * run.monsterSpeedMult,
      xpValue: Math.round((18 + lv * 6) * (isRare ? 3.6 : isMagic ? 1.8 : 1)),
      hitCooldown: 0,
    };
    this.hostMonsters.set(id, mob);
  }

  private pushHostEvent(ev: Omit<RoomEventEntry, 'seq'>): void {
    const entry: RoomEventEntry = {
      seq: ++this.hostNextEventSeq,
      ...ev,
    };
    this.hostRecentEvents.push(entry);
    if (this.hostRecentEvents.length > 14) {
      this.hostRecentEvents = this.hostRecentEvents.slice(-14);
    }
    if (!this.allRemoteGuestsOnP2P()) {
      this.roomDirtyImmediate = true;
    }
  }

  private applyDamageOnHost(
    attackerId: string,
    monsterId: string,
    damage: number,
    isCrit: boolean,
    element: DamageType
  ): void {
    const mob = this.hostMonsters.get(monsterId);
    if (!mob || mob.hp <= 0 || !this.currentRun) return;

    mob.hp -= damage;

    if (mob.isBoss && mob.hp > 0) {
      const hpRatio = mob.hp / Math.max(1, mob.maxHp);
      const isThreePhase =
        mob.bossVariant === 'act4_herald' || mob.bossVariant === 'pinnacle_sovereign';
      if (isThreePhase) {
        if (hpRatio < 0.34 && (mob.bossPhase || 1) < 3) {
          mob.bossPhase = 3;
        } else if (hpRatio < 0.67 && (mob.bossPhase || 1) < 2) {
          mob.bossPhase = 2;
        }
      } else if (hpRatio < 0.5 && (mob.bossPhase || 1) < 2) {
        mob.bossPhase = 2;
      }
    }

    const hitPayload: CoopDamageBroadcast = {
      monsterId: mob.id,
      attackerId,
      damage,
      isCrit,
      element,
      remainingHp: Math.max(0, Math.round(mob.hp)),
      x: Math.round(mob.x),
      y: Math.round(mob.y),
    };
    this.callbacks.onCombatDamage?.(hitPayload);
    this.broadcastP2PReliable({ type: 'combat:damage', hit: hitPayload });
    this.pushHostEvent({ kind: 'damage', damage: hitPayload });

    if (mob.hp <= 0) {
      this.hostMonsters.delete(mob.id);
      this.hostKillsInZone += 1;

      const anyBossLeft = Array.from(this.hostMonsters.values()).some((m) => m.isBoss);
      let zoneJustCleared = false;
      if (mob.isBoss && !anyBossLeft) {
        this.hostBossActive = false;
        this.hostExitPortalOpen = true;
        zoneJustCleared = true;
      }

      const killPayload: CoopMonsterKilledBroadcast = {
        monsterId: mob.id,
        killerId: attackerId,
        isRare: mob.isRare,
        isMagic: mob.isMagic,
        isBoss: mob.isBoss,
        xp: mob.xpValue,
        x: Math.round(mob.x),
        y: Math.round(mob.y),
        killsInZone: this.hostKillsInZone,
        killsToBoss: this.currentRun.killsToBoss,
        exitPortalOpen: this.hostExitPortalOpen,
      };
      this.callbacks.onMonsterKilled?.(killPayload);
      this.broadcastP2PReliable({ type: 'monster:killed', kill: killPayload });
      this.pushHostEvent({ kind: 'kill', kill: killPayload });

      if (zoneJustCleared) {
        this.callbacks.onZoneCleared?.(this.currentRun);
        this.broadcastP2PReliable({ type: 'zone:cleared', run: this.currentRun });
        this.pushHostEvent({ kind: 'cleared' });
        const u = auth.currentUser;
        if (u && u.emailVerified && this.roomCode) {
          void this.postMessageInternal(
            u.uid,
            this.roomCode,
            'system',
            'Reliquary',
            `Boss defeated! Exit Portal opened in ${this.currentRun.name}.`,
            true
          );
        }
      }
    }
  }

  private consumePortalOnHost(playerName: string): void {
    if (!this.currentRun || this.hostPortalsRemaining === null) return;
    this.hostPortalsRemaining = Math.max(0, this.hostPortalsRemaining - 1);
    const u = auth.currentUser;
    if (u && u.emailVerified && this.roomCode) {
      void this.postMessageInternal(
        u.uid,
        this.roomCode,
        'system',
        'Reliquary',
        `${playerName} fell! Shared Atlas Portals remaining: ${this.hostPortalsRemaining}/6.`,
        true
      );
    }
    if (this.hostPortalsRemaining <= 0) {
      this.callbacks.onPortalsExhausted?.(this.currentRun);
      this.broadcastP2PReliable({ type: 'map:portals_exhausted', run: this.currentRun });
      this.pushHostEvent({ kind: 'portals_exhausted' });
    }
    this.roomDirtyImmediate = true;
  }

  private buildHostBossStats() {
    let bossHp = 0;
    let bossMaxHp = 1;
    let bossPhase = 1;
    let bossActive = false;
    for (const m of this.hostMonsters.values()) {
      if (m.isBoss) {
        bossActive = true;
        bossHp += Math.max(0, m.hp);
        bossMaxHp += m.maxHp;
        bossPhase = Math.max(bossPhase, m.bossPhase || 1);
      }
    }
    return {
      bossActive,
      bossHp: Math.round(bossHp),
      bossMaxHp: Math.max(1, Math.round(bossMaxHp - (bossActive ? 1 : 0))),
      bossPhase,
    };
  }

  private buildHostSnapshot(): CoopRoomSnapshot {
    const membersArr = Array.from(this.members.values());
    const scaling = getPartyScaling(Math.max(1, membersArr.length));
    const boss = this.buildHostBossStats();
    return {
      roomCode: this.roomCode || '',
      partyName: this.partyName,
      visibility: this.visibility,
      hostClientId: this.hostClientId,
      run: this.currentRun!,
      members: membersArr,
      monsters: Array.from(this.hostMonsters.values()).slice(0, 24).map(toCompactMonster),
      killsInZone: this.hostKillsInZone,
      killsToBoss: this.currentRun!.killsToBoss,
      bossActive: boss.bossActive,
      bossHp: boss.bossHp,
      bossMaxHp: boss.bossMaxHp,
      bossPhase: boss.bossPhase,
      exitPortalOpen: this.hostExitPortalOpen,
      portalsRemaining: this.hostPortalsRemaining,
      partyLifeMult: scaling.partyLifeMult,
      partyLootBonusPct: scaling.partyLootBonusPct,
    };
  }

  private startHostLoop(): void {
    if (this.hostSimTimer !== null) window.clearInterval(this.hostSimTimer);
    // 15Hz authoritative simulation (0ms host latency, 15Hz P2P WebRTC state stream!)
    this.hostSimTimer = window.setInterval(() => {
      if (!this.isConnected() || !this.isHost || !this.currentRun) return;
      const dt = 1 / 15;
      const livingMembers = Array.from(this.members.values()).filter((m) => m.alive);
      const maxMobs = Math.min(
        20,
        10 + Math.min(6, this.members.size * 2) + Math.floor(this.currentRun.packSize / 30)
      );

      if (!this.currentRun.isTown && !this.hostBossSpawnedThisRun && !this.hostExitPortalOpen) {
        this.hostSpawnTimer -= dt;
        if (this.hostSpawnTimer <= 0 && this.hostMonsters.size < maxMobs) {
          this.spawnMonsterOnHost(false);
          this.hostSpawnTimer = Math.max(0.7, 1.8 - this.members.size * 0.2);
        }

        if (this.hostKillsInZone >= this.currentRun.killsToBoss) {
          this.hostBossSpawnedThisRun = true;
          this.hostBossActive = true;
          this.spawnMonsterOnHost(true);
          if (this.currentRun.twinBoss) {
            this.spawnMonsterOnHost(true);
          }
          this.roomDirtyImmediate = true;
          const u = auth.currentUser;
          if (u && u.emailVerified && this.roomCode) {
            void this.postMessageInternal(
              u.uid,
              this.roomCode,
              'system',
              'Reliquary',
              `${this.currentRun.bossName} has awakened!`,
              true
            );
          }
        }
      }

      if (livingMembers.length > 0) {
        for (const m of this.hostMonsters.values()) {
          let target = livingMembers[0];
          let bestDist = Math.hypot(target.x - m.x, target.y - m.y);
          for (let i = 1; i < livingMembers.length; i++) {
            const d = Math.hypot(livingMembers[i].x - m.x, livingMembers[i].y - m.y);
            if (d < bestDist) {
              bestDist = d;
              target = livingMembers[i];
            }
          }
          if (bestDist > m.radius + 26) {
            const dx = (target.x - m.x) / bestDist;
            const dy = (target.y - m.y) / bestDist;
            m.x = clamp(m.x + dx * m.speed * dt, MARGIN, WORLD_W - MARGIN);
            m.y = clamp(m.y + dy * m.speed * dt, MARGIN, WORLD_H - MARGIN);
          }
          if (m.isBoss) {
            m.attackTelegraph = ((m.attackTelegraph || 0) + dt * 0.45) % 1;
          }
        }
      }

      const snap = this.buildHostSnapshot();
      const tickMsg: Extract<ServerToClientMessage, { type: 'room:tick' }> = {
        type: 'room:tick',
        members: snap.members,
        monsters: snap.monsters,
        killsInZone: snap.killsInZone,
        killsToBoss: snap.killsToBoss,
        bossActive: snap.bossActive,
        bossHp: snap.bossHp,
        bossMaxHp: snap.bossMaxHp,
        bossPhase: snap.bossPhase,
        exitPortalOpen: snap.exitPortalOpen,
        portalsRemaining: snap.portalsRemaining,
        partyLifeMult: snap.partyLifeMult,
        partyLootBonusPct: snap.partyLootBonusPct,
        hostClientId: snap.hostClientId,
      };

      // 1. 0ms local host tick
      this.callbacks.onRoomTick?.(tickMsg);

      // 2. 15Hz direct WebRTC P2P broadcast to connected guests (zero Firestore writes!)
      this.broadcastP2PState(tickMsg);

      // 3. Throttled Firestore Relay sync ONLY if a guest needs relay (or periodic 12s keepalive)
      const now = Date.now();
      const elapsed = now - this.lastRoomWriteAt;
      const hasRelayGuests = this.members.size > 1 && !this.allRemoteGuestsOnP2P();
      const regularInterval = hasRelayGuests ? 460 : 12000;
      const immediateDue = this.roomDirtyImmediate && elapsed >= 220;
      const regularDue = elapsed >= regularInterval;
      if ((immediateDue || regularDue) && !this.roomWriteInFlight) {
        void this.flushHostRoomToFirestore(false);
      }
    }, 66);
  }

  private async flushHostRoomToFirestore(force: boolean): Promise<void> {
    if (!this.isConnected() || !this.isHost || !this.roomCode || !this.currentRun) return;
    if (this.roomWriteInFlight && !force) return;
    const u = auth.currentUser;
    if (!u || !u.emailVerified) return;

    const boss = this.buildHostBossStats();
    const compactMonsters = Array.from(this.hostMonsters.values()).slice(0, 24).map(toCompactMonster);
    const summaryKey = `${this.zoneRevision}|${this.hostKillsInZone}|${boss.bossHp}|${this.members.size}|${Object.keys(
      this.hostRtcAnswers
    ).join(',')}|${compactMonsters
      .map((m) => `${m.id}:${Math.round(m.x / 12)},${Math.round(m.y / 12)},${m.hp}`)
      .join(';')}|${this.hostNextEventSeq}`;

    const now = Date.now();
    if (!force && !this.roomDirtyImmediate && summaryKey === this.lastPublishedSummary && now - this.lastRoomWriteAt < 12000) {
      return;
    }

    this.roomWriteInFlight = true;
    this.roomDirtyImmediate = false;
    this.lastRoomWriteAt = now;
    this.lastPublishedSummary = summaryKey;

    const path = `coopRooms/${this.roomCode}`;
    try {
      await updateDoc(doc(db, 'coopRooms', this.roomCode), {
        zoneRevision: this.zoneRevision,
        run: this.currentRun,
        monsters: compactMonsters,
        recentEvents: this.hostRecentEvents.slice(-16),
        killsInZone: this.hostKillsInZone,
        killsToBoss: this.currentRun.killsToBoss,
        bossActive: boss.bossActive,
        bossHp: boss.bossHp,
        bossMaxHp: boss.bossMaxHp,
        bossPhase: boss.bossPhase,
        exitPortalOpen: this.hostExitPortalOpen,
        portalsRemaining: this.hostPortalsRemaining === null ? -1 : this.hostPortalsRemaining,
        memberCount: clamp(this.members.size, 1, 4),
        rtcAnswers: this.hostRtcAnswers,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (!this.closed) {
        reportFirestoreError(err, OperationType.UPDATE, path);
      }
    } finally {
      this.roomWriteInFlight = false;
    }
  }
}
