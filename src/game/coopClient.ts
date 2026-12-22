import {
  ClientToServerMessage,
  CoopCastPayload,
  CoopChatMessage,
  CoopDamageBroadcast,
  CoopMonsterKilledBroadcast,
  CoopPartyListing,
  CoopRoomSnapshot,
  ServerToClientMessage,
} from './coopTypes';
import { FirestoreCoopSession } from './firestoreCoop';
import { ActiveRunTarget, DamageType, OriginId, SkillId } from './types';

export type CoopTransportMode = 'websocket' | 'firestore';

export interface CoopClientCallbacks {
  onConnectionChange?: (status: 'disconnected' | 'connecting' | 'connected') => void;
  onTransportChange?: (mode: CoopTransportMode) => void;
  onWelcome?: (clientId: string) => void;
  onRoomJoined?: (snapshot: CoopRoomSnapshot, chatHistory: CoopChatMessage[]) => void;
  onRoomError?: (message: string) => void;
  onRoomTick?: (tick: Extract<ServerToClientMessage, { type: 'room:tick' }>) => void;
  onZoneChanged?: (snapshot: CoopRoomSnapshot) => void;
  onRemoteCast?: (cast: CoopCastPayload) => void;
  onCombatDamage?: (hit: CoopDamageBroadcast) => void;
  onMonsterKilled?: (kill: CoopMonsterKilledBroadcast) => void;
  onZoneCleared?: (run: ActiveRunTarget) => void;
  onPortalsExhausted?: (run: ActiveRunTarget) => void;
  onChatMessage?: (msg: CoopChatMessage) => void;
}

let cachedTransportMode: CoopTransportMode | null = null;
let transportProbePromise: Promise<CoopTransportMode> | null = null;

export function isStaticHostingDomain(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith('.github.io') || window.location.protocol === 'file:';
}

export async function detectCoopTransport(): Promise<CoopTransportMode> {
  if (cachedTransportMode) return cachedTransportMode;
  if (isStaticHostingDomain()) {
    cachedTransportMode = 'firestore';
    return 'firestore';
  }
  if (!transportProbePromise) {
    transportProbePromise = (async () => {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 1400);
      try {
        const res = await fetch('/api/coop/rooms', { signal: controller.signal });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          cachedTransportMode = 'websocket';
          return 'websocket';
        }
      } catch {
        // Backend server not present (e.g., static deploy or custom GitHub Pages domain)
      } finally {
        window.clearTimeout(timeoutId);
      }
      cachedTransportMode = 'firestore';
      return 'firestore';
    })();
  }
  return transportProbePromise;
}

export class CoopSocketClient {
  private ws: WebSocket | null = null;
  private firestoreSession: FirestoreCoopSession | null = null;
  private activeTransport: CoopTransportMode = isStaticHostingDomain() ? 'firestore' : 'websocket';
  private callbacks: CoopClientCallbacks;
  private clientId: string | null = null;
  private reconnectTimer: number | null = null;
  private shouldReconnect = false;
  private lastJoinPayload: ClientToServerMessage | null = null;
  private pendingQueue: ClientToServerMessage[] = [];

  constructor(callbacks: CoopClientCallbacks) {
    this.callbacks = callbacks;
  }

  public getTransportMode(): CoopTransportMode {
    return this.activeTransport;
  }

  public getClientId(): string | null {
    if (this.activeTransport === 'firestore' && this.firestoreSession) {
      return this.firestoreSession.getClientId();
    }
    return this.clientId;
  }

  public isConnected(): boolean {
    if (this.activeTransport === 'firestore') {
      return Boolean(this.firestoreSession?.isConnected());
    }
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  private getWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws/coop`;
  }

  private ensureFirestoreSession(): FirestoreCoopSession {
    if (!this.firestoreSession) {
      this.firestoreSession = new FirestoreCoopSession({
        ...this.callbacks,
        onWelcome: (cid) => {
          this.clientId = cid;
          this.callbacks.onWelcome?.(cid);
        },
      });
    }
    return this.firestoreSession;
  }

  public connect(): void {
    if (this.activeTransport === 'firestore') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.shouldReconnect = true;
    this.callbacks.onConnectionChange?.('connecting');

    try {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        this.callbacks.onConnectionChange?.('connected');
        while (this.pendingQueue.length > 0) {
          const msg = this.pendingQueue.shift();
          if (msg) this.sendRaw(msg);
        }
      };

      ws.onmessage = (ev) => {
        let msg: ServerToClientMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
        } catch {
          return;
        }
        switch (msg.type) {
          case 'welcome':
            this.clientId = msg.clientId;
            this.callbacks.onWelcome?.(msg.clientId);
            if (this.lastJoinPayload && this.pendingQueue.length === 0) {
              if (this.lastJoinPayload.type === 'room:join') {
                this.sendRaw(this.lastJoinPayload);
              }
            }
            break;
          case 'room:joined':
            this.callbacks.onRoomJoined?.(msg.snapshot, msg.chatHistory);
            break;
          case 'room:error':
            this.callbacks.onRoomError?.(msg.message);
            break;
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
          case 'chat:message':
            this.callbacks.onChatMessage?.(msg.message);
            break;
        }
      };

      ws.onclose = () => {
        this.ws = null;
        this.callbacks.onConnectionChange?.('disconnected');
        if (this.shouldReconnect && this.lastJoinPayload) {
          if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = window.setTimeout(() => {
            this.connect();
          }, 2200);
        }
      };

      ws.onerror = () => {
        // Handled cleanly by onclose
      };
    } catch {
      this.callbacks.onConnectionChange?.('disconnected');
    }
  }

  public disconnect(): void {
    this.shouldReconnect = false;
    this.lastJoinPayload = null;
    this.pendingQueue = [];
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.firestoreSession) {
      this.firestoreSession.disconnect();
    }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'room:leave' }));
        }
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.callbacks.onConnectionChange?.('disconnected');
  }

  private sendRaw(msg: ClientToServerMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else {
      if (this.pendingQueue.length < 16) {
        this.pendingQueue.push(msg);
      }
      this.connect();
    }
  }

  public createRoom(params: {
    partyName: string;
    visibility: 'public' | 'private';
    roomCode?: string;
    player: {
      uid?: string | null;
      name: string;
      origin: OriginId;
      level: number;
      maxHp: number;
      maxWard: number;
      primarySkillId: SkillId;
    };
    run: ActiveRunTarget;
  }) {
    void detectCoopTransport().then((mode) => {
      this.activeTransport = mode;
      this.callbacks.onTransportChange?.(mode);
      if (mode === 'firestore') {
        void this.ensureFirestoreSession().createRoom(params);
        return;
      }
      const msg: ClientToServerMessage = { type: 'room:create', ...params };
      this.lastJoinPayload = msg;
      this.connect();
      this.sendRaw(msg);
    });
  }

  public joinRoom(params: {
    roomCode: string;
    player: {
      uid?: string | null;
      name: string;
      origin: OriginId;
      level: number;
      maxHp: number;
      maxWard: number;
      primarySkillId: SkillId;
    };
  }) {
    void detectCoopTransport().then((mode) => {
      this.activeTransport = mode;
      this.callbacks.onTransportChange?.(mode);
      if (mode === 'firestore') {
        void this.ensureFirestoreSession().joinRoom(params);
        return;
      }
      const msg: ClientToServerMessage = {
        type: 'room:join',
        roomCode: params.roomCode.toUpperCase().trim(),
        player: params.player,
      };
      this.lastJoinPayload = msg;
      this.connect();
      this.sendRaw(msg);
    });
  }

  public leaveRoom() {
    this.lastJoinPayload = null;
    if (this.activeTransport === 'firestore') {
      this.firestoreSession?.leaveRoom();
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
    this.disconnect();
  }

  public changeZone(run: ActiveRunTarget) {
    if (!this.isConnected()) return;
    if (this.activeTransport === 'firestore') {
      this.firestoreSession?.changeZone(run);
      return;
    }
    this.sendRaw({ type: 'room:change_zone', run });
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
  }) {
    if (!this.isConnected()) return;
    if (this.activeTransport === 'firestore') {
      this.firestoreSession?.sendPlayerState(state);
      return;
    }
    this.ws!.send(JSON.stringify({ type: 'player:state', ...state }));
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
  }) {
    if (!this.isConnected()) return;
    if (this.activeTransport === 'firestore') {
      this.firestoreSession?.sendCast(cast);
      return;
    }
    this.ws!.send(JSON.stringify({ type: 'player:cast', ...cast }));
  }

  public sendCombatHit(hit: {
    monsterId: string;
    damage: number;
    isCrit: boolean;
    element: DamageType;
  }) {
    if (!this.isConnected()) return;
    if (this.activeTransport === 'firestore') {
      this.firestoreSession?.sendCombatHit(hit);
      return;
    }
    this.ws!.send(JSON.stringify({ type: 'combat:hit', ...hit }));
  }

  public sendPlayerDied() {
    if (!this.isConnected()) return;
    if (this.activeTransport === 'firestore') {
      this.firestoreSession?.sendPlayerDied();
      return;
    }
    this.ws!.send(JSON.stringify({ type: 'player:died' }));
  }

  public sendChat(text: string) {
    if (!this.isConnected()) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    if (this.activeTransport === 'firestore') {
      this.firestoreSession?.sendChat(trimmed);
      return;
    }
    this.ws!.send(JSON.stringify({ type: 'chat:send', text: trimmed }));
  }
}

export async function fetchLiveServerRooms(): Promise<CoopPartyListing[]> {
  const mode = await detectCoopTransport();
  if (mode === 'firestore') return [];
  try {
    const res = await fetch('/api/coop/rooms');
    if (!res.ok) return [];
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return [];
    const data = (await res.json()) as { rooms?: CoopPartyListing[] };
    return Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}
