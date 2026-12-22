import { ActiveRunTarget, BossVariantId, DamageType, OriginId, SkillId } from './types';

export interface CoopMemberState {
  clientId: string;
  uid?: string | null;
  name: string;
  origin: OriginId;
  level: number;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  ward: number;
  maxWard: number;
  alive: boolean;
  isHost: boolean;
  primarySkillId: SkillId;
  color: string;
}

export interface CoopMonsterSnapshot {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  isRare: boolean;
  isMagic: boolean;
  isBoss: boolean;
  archetype: 'cultist' | 'skeleton' | 'brute' | 'wraith' | 'boss';
  color: string;
  name?: string;
  affixes?: string[];
  bossPhase?: number;
  bossVariant?: BossVariantId;
  attackTelegraph?: number;
}

export interface CoopChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderOrigin?: OriginId;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface CoopRoomSnapshot {
  roomCode: string;
  partyName: string;
  visibility: 'public' | 'private';
  hostClientId: string;
  run: ActiveRunTarget;
  members: CoopMemberState[];
  monsters: CoopMonsterSnapshot[];
  killsInZone: number;
  killsToBoss: number;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  exitPortalOpen: boolean;
  portalsRemaining: number | null;
  partyLifeMult: number;
  partyLootBonusPct: number;
}

export interface CoopCastPayload {
  clientId: string;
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
}

export interface CoopDamageBroadcast {
  monsterId: string;
  attackerId: string;
  damage: number;
  isCrit: boolean;
  element: DamageType;
  remainingHp: number;
  x: number;
  y: number;
}

export interface CoopMonsterKilledBroadcast {
  monsterId: string;
  killerId: string;
  isRare: boolean;
  isMagic: boolean;
  isBoss: boolean;
  xp: number;
  x: number;
  y: number;
  killsInZone: number;
  killsToBoss: number;
  exitPortalOpen: boolean;
}

export interface CoopPartyListing {
  id: string;
  roomCode: string;
  name: string;
  hostUid: string;
  hostName: string;
  hostOrigin: OriginId;
  hostLevel: number;
  zoneName: string;
  areaLevel: number;
  mode: 'campaign' | 'atlas' | 'pinnacle';
  visibility: 'public' | 'private';
  status: 'open' | 'full' | 'closed';
  memberCount: number;
  maxMembers: number;
}

// Client -> Server WebSocket Messages
export type ClientToServerMessage =
  | {
      type: 'room:create';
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
    }
  | {
      type: 'room:join';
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
    }
  | {
      type: 'room:leave';
    }
  | {
      type: 'room:change_zone';
      run: ActiveRunTarget;
    }
  | {
      type: 'player:state';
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
      type: 'player:cast';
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
    }
  | {
      type: 'combat:hit';
      monsterId: string;
      damage: number;
      isCrit: boolean;
      element: DamageType;
    }
  | {
      type: 'player:died';
    }
  | {
      type: 'portal:enter';
    }
  | {
      type: 'chat:send';
      text: string;
    };

// Server -> Client WebSocket Messages
export type ServerToClientMessage =
  | {
      type: 'welcome';
      clientId: string;
    }
  | {
      type: 'room:joined';
      snapshot: CoopRoomSnapshot;
      chatHistory: CoopChatMessage[];
    }
  | {
      type: 'room:error';
      message: string;
    }
  | {
      type: 'room:tick';
      members: CoopMemberState[];
      monsters: CoopMonsterSnapshot[];
      killsInZone: number;
      killsToBoss: number;
      bossActive: boolean;
      bossHp: number;
      bossMaxHp: number;
      bossPhase: number;
      exitPortalOpen: boolean;
      portalsRemaining: number | null;
      partyLifeMult: number;
      partyLootBonusPct: number;
      hostClientId: string;
    }
  | {
      type: 'room:zone_changed';
      snapshot: CoopRoomSnapshot;
    }
  | {
      type: 'player:cast';
      cast: CoopCastPayload;
    }
  | {
      type: 'combat:damage';
      hit: CoopDamageBroadcast;
    }
  | {
      type: 'monster:killed';
      kill: CoopMonsterKilledBroadcast;
    }
  | {
      type: 'zone:cleared';
      run: ActiveRunTarget;
    }
  | {
      type: 'map:portals_exhausted';
      run: ActiveRunTarget;
    }
  | {
      type: 'chat:message';
      message: CoopChatMessage;
    };
