import express from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  ClientToServerMessage,
  CoopChatMessage,
  CoopMemberState,
  CoopMonsterSnapshot,
  CoopRoomSnapshot,
  ServerToClientMessage,
} from './src/game/coopTypes.ts';
import type { ActiveRunTarget, BossVariantId, DamageType, OriginId, SkillId } from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const WORLD_W = 2400;
const WORLD_H = 1800;
const MARGIN = 110;
const MAX_PARTY_SIZE = 4;

const ALLY_COLORS = ['#D4A853', '#38BDF8', '#34D399', '#C084FC'];
const VALID_ORIGINS: ReadonlySet<string> = new Set(['vanguard', 'shadow', 'occultist']);
const VALID_SKILLS: ReadonlySet<string> = new Set([
  'cinder_cleave',
  'tempest_lance',
  'rift_nova',
  'sanguine_blades',
  'solar_judgement',
  'gale_barrage',
]);
const VALID_ELEMENTS: ReadonlySet<string> = new Set(['physical', 'fire', 'cold', 'lightning', 'chaos']);
const VALID_BOSS_VARIANTS: ReadonlySet<string> = new Set([
  'act1_prelate',
  'act2_archlich',
  'act3_forgetitan',
  'act4_herald',
  'pinnacle_sovereign',
]);
const RARE_AFFIXES = ['Hasted', 'Flame-Touched', 'Frostbound', 'Storm-Herald', 'Juggernaut', 'Void-Touched'];
const BIOME_PALETTES: Record<string, string[]> = {
  cathedral: ['#B91C1C', '#9CA3AF', '#D97706', '#A855F7'],
  ossuary: ['#CBD5E1', '#64748B', '#22C55E', '#60A5FA'],
  foundry: ['#F97316', '#EF4444', '#EAB308', '#A16207'],
  sanctum: ['#F59E0B', '#38BDF8', '#FDE047', '#C084FC'],
  voidspire: ['#9333EA', '#E11D48', '#3B82F6', '#A855F7'],
};

interface ServerMonster extends CoopMonsterSnapshot {
  speed: number;
  xpValue: number;
  hitCooldown: number;
}

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  lastChatAt: number;
  lastHitAt: number;
}

interface CoopRoom {
  roomCode: string;
  partyName: string;
  visibility: 'public' | 'private';
  hostClientId: string;
  run: ActiveRunTarget;
  members: Map<string, CoopMemberState>;
  clients: Map<string, ConnectedClient>;
  monsters: Map<string, ServerMonster>;
  killsInZone: number;
  bossActive: boolean;
  bossSpawnedThisRun: boolean;
  exitPortalOpen: boolean;
  portalsRemaining: number | null;
  spawnTimer: number;
  chatHistory: CoopChatMessage[];
  nextMonsterSeq: number;
  createdAt: number;
}

const rooms = new Map<string, CoopRoom>();
const allClients = new Map<string, ConnectedClient>();

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeText(input: unknown, maxLen: number, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeRoomCode(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    if (!rooms.has(code)) return code;
  }
  return `AR${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

function sanitizeRun(raw: unknown): ActiveRunTarget {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<ActiveRunTarget>;
  const mode = r.mode === 'atlas' || r.mode === 'pinnacle' ? r.mode : 'campaign';
  const biome =
    r.biome === 'ossuary' || r.biome === 'foundry' || r.biome === 'sanctum' || r.biome === 'voidspire'
      ? r.biome
      : 'cathedral';
  return {
    mode,
    isTown: Boolean(r.isTown),
    isHideout: Boolean(r.isHideout),
    townAct:
      r.townAct === 1 || r.townAct === 2 || r.townAct === 3 || r.townAct === 4 ? r.townAct : undefined,
    zoneId: typeof r.zoneId === 'string' ? r.zoneId.slice(0, 64) : undefined,
    nextZoneId: typeof r.nextZoneId === 'string' ? r.nextZoneId.slice(0, 64) : undefined,
    nextZoneLabel: typeof r.nextZoneLabel === 'string' ? r.nextZoneLabel.slice(0, 80) : undefined,
    waystone: r.waystone,
    portalsRemaining: mode === 'campaign' ? undefined : clamp(Number(r.portalsRemaining ?? 6), 1, 6),
    areaLevel: clamp(Number(r.areaLevel ?? 1), 1, 100),
    name: sanitizeText(r.name, 80, 'Act 1-1: Ashen Shore'),
    biome,
    bossName: sanitizeText(r.bossName, 64, 'Warden of Ash'),
    bossTitle: typeof r.bossTitle === 'string' ? sanitizeText(r.bossTitle, 80, '') || undefined : undefined,
    bossVariant:
      typeof r.bossVariant === 'string' && VALID_BOSS_VARIANTS.has(r.bossVariant)
        ? (r.bossVariant as BossVariantId)
        : undefined,
    killsToBoss: clamp(Math.round(Number(r.killsToBoss ?? 20)), 8, 60),
    iiq: clamp(Number(r.iiq ?? 0), 0, 1000),
    iir: clamp(Number(r.iir ?? 0), 0, 1500),
    packSize: clamp(Number(r.packSize ?? 0), 0, 200),
    monsterLifeMult: clamp(Number(r.monsterLifeMult ?? 1), 0.5, 10),
    monsterDamageMult: clamp(Number(r.monsterDamageMult ?? 1), 0.5, 10),
    monsterSpeedMult: clamp(Number(r.monsterSpeedMult ?? 1), 0.5, 3),
    extraMonsterProj: clamp(Number(r.extraMonsterProj ?? 0), 0, 6),
    twinBoss: Boolean(r.twinBoss),
  };
}

function getPartyScaling(memberCount: number) {
  const extra = Math.max(0, memberCount - 1);
  return {
    partyLifeMult: Number((1 + extra * 0.5).toFixed(2)),
    partyLootBonusPct: extra * 35,
  };
}

function sendJson(ws: WebSocket, msg: ServerToClientMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: CoopRoom, msg: ServerToClientMessage, excludeClientId?: string) {
  const payload = JSON.stringify(msg);
  for (const [cid, client] of room.clients.entries()) {
    if (cid === excludeClientId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function pushSystemChat(room: CoopRoom, text: string) {
  const msg: CoopChatMessage = {
    id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderId: 'system',
    senderName: 'Reliquary',
    text,
    timestamp: Date.now(),
    system: true,
  };
  room.chatHistory.push(msg);
  if (room.chatHistory.length > 40) room.chatHistory.shift();
  broadcastRoom(room, { type: 'chat:message', message: msg });
}

function buildBossStats(room: CoopRoom) {
  let bossHp = 0;
  let bossMaxHp = 1;
  let bossPhase = 1;
  let bossActive = false;
  for (const m of room.monsters.values()) {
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

function toMonsterSnapshot(m: ServerMonster): CoopMonsterSnapshot {
  return {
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
    name: m.name,
    affixes: m.affixes,
    bossPhase: m.bossPhase,
    bossVariant: m.bossVariant,
    attackTelegraph: m.attackTelegraph,
  };
}

function buildRoomSnapshot(room: CoopRoom): CoopRoomSnapshot {
  const scaling = getPartyScaling(room.members.size);
  const boss = buildBossStats(room);
  return {
    roomCode: room.roomCode,
    partyName: room.partyName,
    visibility: room.visibility,
    hostClientId: room.hostClientId,
    run: room.run,
    members: Array.from(room.members.values()),
    monsters: Array.from(room.monsters.values()).map(toMonsterSnapshot),
    killsInZone: room.killsInZone,
    killsToBoss: room.run.killsToBoss,
    bossActive: boss.bossActive,
    bossHp: boss.bossHp,
    bossMaxHp: boss.bossMaxHp,
    bossPhase: boss.bossPhase,
    exitPortalOpen: room.exitPortalOpen,
    portalsRemaining: room.portalsRemaining,
    partyLifeMult: scaling.partyLifeMult,
    partyLootBonusPct: scaling.partyLootBonusPct,
  };
}

function spawnMonsterInRoom(room: CoopRoom, forceBoss = false) {
  const { partyLifeMult } = getPartyScaling(room.members.size);
  const lv = room.run.areaLevel;
  const baseLife = (65 + lv * 22 + Math.pow(lv, 1.55) * 4.5) * room.run.monsterLifeMult * partyLifeMult;
  const palette = BIOME_PALETTES[room.run.biome] || BIOME_PALETTES.cathedral;

  // Pick spawn position around perimeter away from players
  const membersArr = Array.from(room.members.values());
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

  const id = `cm_${room.roomCode}_${++room.nextMonsterSeq}`;

  if (forceBoss) {
    const variant = room.run.bossVariant;
    const isActBoss =
      variant === 'act1_prelate' ||
      variant === 'act2_archlich' ||
      variant === 'act3_forgetitan' ||
      variant === 'act4_herald';
    const bossMaxHp = Math.round(baseLife * (room.run.mode === 'pinnacle' ? 18 : isActBoss ? 15.5 : 11.5));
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
    const boss: ServerMonster = {
      id,
      x: sx,
      y: sy,
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      radius: isActBoss || room.run.mode === 'pinnacle' ? 34 : 30,
      isRare: false,
      isMagic: false,
      isBoss: true,
      archetype: 'boss',
      color: bossColor,
      name: room.run.bossName,
      bossPhase: 1,
      bossVariant: variant,
      attackTelegraph: 0,
      speed: (variant === 'act3_forgetitan' ? 66 : variant === 'act4_herald' ? 84 : 74) * room.run.monsterSpeedMult,
      xpValue: Math.round((130 + lv * 34) * (isActBoss ? 1.85 : 1.4)),
      hitCooldown: 0,
    };
    room.monsters.set(id, boss);
    return;
  }

  const roll = Math.random();
  const isRare = roll < 0.14;
  const isMagic = !isRare && roll < 0.42;
  const archetypes: ServerMonster['archetype'][] = ['cultist', 'skeleton', 'brute', 'wraith'];
  const archetype = archetypes[Math.floor(Math.random() * archetypes.length)];
  const mult = isRare ? 3.2 : isMagic ? 1.65 : 1.0;
  const maxHp = Math.round(baseLife * mult);
  const affixes = isRare
    ? [RARE_AFFIXES[Math.floor(Math.random() * RARE_AFFIXES.length)]]
    : undefined;

  const mob: ServerMonster = {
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
    speed: (archetype === 'wraith' ? 105 : archetype === 'brute' ? 66 : 84) * room.run.monsterSpeedMult,
    xpValue: Math.round((18 + lv * 6) * (isRare ? 3.6 : isMagic ? 1.8 : 1)),
    hitCooldown: 0,
  };
  room.monsters.set(id, mob);
}

function resetRoomZone(room: CoopRoom, nextRun: ActiveRunTarget) {
  room.run = sanitizeRun(nextRun);
  room.monsters.clear();
  room.killsInZone = 0;
  room.bossActive = false;
  room.bossSpawnedThisRun = false;
  room.exitPortalOpen = false;
  room.portalsRemaining = room.run.mode === 'campaign' ? null : (room.run.portalsRemaining ?? 6);
  room.spawnTimer = 0.5;

  // Position party members together (Town courtyard or southern dungeon entrance)
  let idx = 0;
  for (const m of room.members.values()) {
    m.x = WORLD_W * 0.5 + (idx - 1) * 58;
    m.y = room.run.isTown ? WORLD_H * 0.5 + 110 + (idx % 2) * 24 : WORLD_H - 210 + (idx % 2) * 32;
    m.alive = true;
    m.hp = m.maxHp;
    m.ward = m.maxWard;
    idx++;
  }

  // Zero monsters spawn in Towns or Hideouts
  if (room.run.isTown) return;

  // Pre-populate initial pack so the cathedral feels alive immediately
  const initialCount = 6 + Math.min(4, room.members.size * 2);
  for (let i = 0; i < initialCount; i++) {
    spawnMonsterInRoom(room, false);
  }
}

function leaveCurrentRoom(client: ConnectedClient) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  const departed = room.members.get(client.id);
  room.members.delete(client.id);
  room.clients.delete(client.id);

  if (room.members.size === 0) {
    rooms.delete(room.roomCode);
    return;
  }

  if (departed) {
    pushSystemChat(room, `${departed.name} left the party.`);
  }

  // Host migration if needed
  if (room.hostClientId === client.id) {
    const nextHost = Array.from(room.members.values())[0];
    if (nextHost) {
      room.hostClientId = nextHost.clientId;
      nextHost.isHost = true;
      pushSystemChat(room, `${nextHost.name} is now the Party Leader.`);
    }
  }
}

// 12Hz Authoritative Co-op Room Simulation Tick
setInterval(() => {
  const dt = 1 / 12;
  for (const room of rooms.values()) {
    if (room.members.size === 0) continue;

    const livingMembers = Array.from(room.members.values()).filter((m) => m.alive);
    const maxMobs = 10 + Math.min(8, room.members.size * 2) + Math.floor(room.run.packSize / 25);

    // Spawn packs until Boss is cleared (disabled in Towns & Hideout)
    if (!room.exitPortalOpen && !room.run.isTown) {
      room.spawnTimer -= dt;
      if (room.spawnTimer <= 0 && room.monsters.size < maxMobs) {
        const pack = room.bossActive ? 1 : 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < pack && room.monsters.size < maxMobs; i++) {
          spawnMonsterInRoom(room, false);
        }
        room.spawnTimer = room.bossActive ? 4.2 : 2.4;
      }

      // Trigger Boss encounter once kill target reached
      if (!room.bossSpawnedThisRun && room.killsInZone >= room.run.killsToBoss) {
        room.bossSpawnedThisRun = true;
        room.bossActive = true;
        spawnMonsterInRoom(room, true);
        if (room.run.twinBoss) {
          spawnMonsterInRoom(room, true);
        }
        pushSystemChat(room, `${room.run.bossName} has awakened!`);
      }
    }

    // Move monsters toward nearest living party member
    for (const mob of room.monsters.values()) {
      if (livingMembers.length === 0) continue;
      let target = livingMembers[0];
      let bestDist = Math.hypot(target.x - mob.x, target.y - mob.y);
      for (let i = 1; i < livingMembers.length; i++) {
        const d = Math.hypot(livingMembers[i].x - mob.x, livingMembers[i].y - mob.y);
        if (d < bestDist) {
          bestDist = d;
          target = livingMembers[i];
        }
      }

      const stopDist = mob.radius + 26;
      if (bestDist > stopDist && bestDist > 1) {
        const nx = (target.x - mob.x) / bestDist;
        const ny = (target.y - mob.y) / bestDist;
        mob.x = clamp(mob.x + nx * mob.speed * dt, MARGIN, WORLD_W - MARGIN);
        mob.y = clamp(mob.y + ny * mob.speed * dt, MARGIN, WORLD_H - MARGIN);
      }

      // Boss phase transitions
      if (mob.isBoss) {
        const ratio = mob.hp / Math.max(1, mob.maxHp);
        mob.bossPhase = ratio < 0.35 ? 3 : ratio < 0.7 ? 2 : 1;
      }
    }

    const scaling = getPartyScaling(room.members.size);
    const boss = buildBossStats(room);
    room.bossActive = boss.bossActive;

    broadcastRoom(room, {
      type: 'room:tick',
      members: Array.from(room.members.values()),
      monsters: Array.from(room.monsters.values()).map(toMonsterSnapshot),
      killsInZone: room.killsInZone,
      killsToBoss: room.run.killsToBoss,
      bossActive: boss.bossActive,
      bossHp: boss.bossHp,
      bossMaxHp: boss.bossMaxHp,
      bossPhase: boss.bossPhase,
      exitPortalOpen: room.exitPortalOpen,
      portalsRemaining: room.portalsRemaining,
      partyLifeMult: scaling.partyLifeMult,
      partyLootBonusPct: scaling.partyLootBonusPct,
      hostClientId: room.hostClientId,
    });
  }
}, 83);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size, connectedExiles: allClients.size });
  });

  // Live public WebSocket rooms directory (supplements Firestore persistent party browser)
  app.get('/api/coop/rooms', (_req, res) => {
    const publicRooms = [];
    for (const room of rooms.values()) {
      if (room.visibility !== 'public') continue;
      if (room.members.size >= MAX_PARTY_SIZE) continue;
      const host = room.members.get(room.hostClientId);
      if (!host) continue;
      publicRooms.push({
        id: room.roomCode,
        roomCode: room.roomCode,
        name: room.partyName,
        hostUid: host.uid || host.clientId,
        hostName: host.name,
        hostOrigin: host.origin,
        hostLevel: host.level,
        zoneName: room.run.name,
        areaLevel: room.run.areaLevel,
        mode: room.run.mode,
        visibility: room.visibility,
        status: room.members.size >= MAX_PARTY_SIZE ? 'full' : 'open',
        memberCount: room.members.size,
        maxMembers: MAX_PARTY_SIZE,
      });
    }
    res.json({ rooms: publicRooms });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/coop',
    maxPayload: 16 * 1024,
  });

  wss.on('connection', (ws) => {
    const clientId = `ex_${crypto.randomBytes(6).toString('hex')}`;
    const client: ConnectedClient = {
      id: clientId,
      ws,
      roomCode: null,
      lastChatAt: 0,
      lastHitAt: 0,
    };
    allClients.set(clientId, client);
    sendJson(ws, { type: 'welcome', clientId });

    ws.on('message', (rawBuf) => {
      let msg: ClientToServerMessage;
      try {
        msg = JSON.parse(rawBuf.toString('utf8')) as ClientToServerMessage;
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'room:create') {
        leaveCurrentRoom(client);
        const requested = sanitizeRoomCode(msg.roomCode);
        const roomCode = requested.length >= 4 && !rooms.has(requested) ? requested : generateRoomCode();
        const origin = VALID_ORIGINS.has(msg.player?.origin) ? (msg.player.origin as OriginId) : 'vanguard';
        const primarySkillId = VALID_SKILLS.has(msg.player?.primarySkillId)
          ? (msg.player.primarySkillId as SkillId)
          : 'cinder_cleave';
        const member: CoopMemberState = {
          clientId,
          uid: typeof msg.player?.uid === 'string' ? msg.player.uid.slice(0, 128) : null,
          name: sanitizeText(msg.player?.name, 24, 'Exile'),
          origin,
          level: Math.max(1, Math.round(Number(msg.player?.level ?? 1) || 1)),
          x: WORLD_W * 0.5,
          y: WORLD_H - 210,
          facing: -Math.PI * 0.5,
          hp: clamp(Number(msg.player?.maxHp ?? 260), 1, 999999),
          maxHp: clamp(Number(msg.player?.maxHp ?? 260), 1, 999999),
          ward: clamp(Number(msg.player?.maxWard ?? 40), 0, 999999),
          maxWard: clamp(Number(msg.player?.maxWard ?? 40), 0, 999999),
          alive: true,
          isHost: true,
          primarySkillId,
          color: ALLY_COLORS[0],
        };

        const run = sanitizeRun(msg.run);
        const room: CoopRoom = {
          roomCode,
          partyName: sanitizeText(msg.partyName, 48, `${member.name}'s Party`),
          visibility: msg.visibility === 'private' ? 'private' : 'public',
          hostClientId: clientId,
          run,
          members: new Map([[clientId, member]]),
          clients: new Map([[clientId, client]]),
          monsters: new Map(),
          killsInZone: 0,
          bossActive: false,
          bossSpawnedThisRun: false,
          exitPortalOpen: false,
          portalsRemaining: run.mode === 'campaign' ? null : (run.portalsRemaining ?? 6),
          spawnTimer: 0.6,
          chatHistory: [],
          nextMonsterSeq: 0,
          createdAt: Date.now(),
        };
        resetRoomZone(room, run);
        rooms.set(roomCode, room);
        client.roomCode = roomCode;

        pushSystemChat(room, `${member.name} opened party [${roomCode}] in ${room.run.name}.`);
        sendJson(ws, {
          type: 'room:joined',
          snapshot: buildRoomSnapshot(room),
          chatHistory: room.chatHistory,
        });
        return;
      }

      if (msg.type === 'room:join') {
        const code = sanitizeRoomCode(msg.roomCode);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `No active co-op party found for code "${code}".` });
          return;
        }
        if (room.members.size >= MAX_PARTY_SIZE && !room.members.has(clientId)) {
          sendJson(ws, { type: 'room:error', message: `Party [${code}] is already full (4/4 Exiles).` });
          return;
        }

        leaveCurrentRoom(client);
        const origin = VALID_ORIGINS.has(msg.player?.origin) ? (msg.player.origin as OriginId) : 'vanguard';
        const primarySkillId = VALID_SKILLS.has(msg.player?.primarySkillId)
          ? (msg.player.primarySkillId as SkillId)
          : 'cinder_cleave';
        const host = room.members.get(room.hostClientId);
        const color = ALLY_COLORS[room.members.size % ALLY_COLORS.length];

        const member: CoopMemberState = {
          clientId,
          uid: typeof msg.player?.uid === 'string' ? msg.player.uid.slice(0, 128) : null,
          name: sanitizeText(msg.player?.name, 24, 'Exile'),
          origin,
          level: Math.max(1, Math.round(Number(msg.player?.level ?? 1) || 1)),
          x: host ? clamp(host.x - 45, MARGIN, WORLD_W - MARGIN) : 260,
          y: host ? clamp(host.y + 35, MARGIN, WORLD_H - MARGIN) : WORLD_H * 0.5,
          facing: 0,
          hp: clamp(Number(msg.player?.maxHp ?? 260), 1, 999999),
          maxHp: clamp(Number(msg.player?.maxHp ?? 260), 1, 999999),
          ward: clamp(Number(msg.player?.maxWard ?? 40), 0, 999999),
          maxWard: clamp(Number(msg.player?.maxWard ?? 40), 0, 999999),
          alive: true,
          isHost: false,
          primarySkillId,
          color,
        };

        room.members.set(clientId, member);
        room.clients.set(clientId, client);
        client.roomCode = code;

        pushSystemChat(
          room,
          `${member.name} (Lv ${member.level}) joined! Monster Life +${(room.members.size - 1) * 50}%, Party Loot +${(room.members.size - 1) * 35}%.`
        );
        sendJson(ws, {
          type: 'room:joined',
          snapshot: buildRoomSnapshot(room),
          chatHistory: room.chatHistory,
        });
        return;
      }

      if (msg.type === 'room:leave') {
        leaveCurrentRoom(client);
        return;
      }

      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const member = room.members.get(clientId);
      if (!member) return;

      if (msg.type === 'room:change_zone') {
        if (room.hostClientId !== clientId) {
          sendJson(ws, { type: 'room:error', message: 'Only the Party Leader can change zones or open Maps.' });
          return;
        }
        resetRoomZone(room, msg.run);
        pushSystemChat(room, `Party entered ${room.run.name} (Area Lv ${room.run.areaLevel}).`);
        broadcastRoom(room, { type: 'room:zone_changed', snapshot: buildRoomSnapshot(room) });
        return;
      }

      if (msg.type === 'player:state') {
        member.x = clamp(Number(msg.x), MARGIN, WORLD_W - MARGIN);
        member.y = clamp(Number(msg.y), MARGIN, WORLD_H - MARGIN);
        member.facing = Number.isFinite(msg.facing) ? msg.facing : member.facing;
        member.maxHp = clamp(Number(msg.maxHp), 1, 999999);
        member.hp = clamp(Number(msg.hp), 0, member.maxHp);
        member.maxWard = clamp(Number(msg.maxWard), 0, 999999);
        member.ward = clamp(Number(msg.ward), 0, member.maxWard);
        member.level = Math.max(1, Math.round(Number(msg.level) || 1));
        member.alive = Boolean(msg.alive);
        if (VALID_SKILLS.has(msg.primarySkillId)) {
          member.primarySkillId = msg.primarySkillId;
        }
        return;
      }

      if (msg.type === 'player:cast') {
        const skillId = VALID_SKILLS.has(msg.skillId) ? msg.skillId : member.primarySkillId;
        const element = VALID_ELEMENTS.has(msg.element) ? (msg.element as DamageType) : 'physical';
        broadcastRoom(
          room,
          {
            type: 'player:cast',
            cast: {
              clientId,
              skillId,
              x: clamp(Number(msg.x), 0, WORLD_W),
              y: clamp(Number(msg.y), 0, WORLD_H),
              targetX: clamp(Number(msg.targetX), 0, WORLD_W),
              targetY: clamp(Number(msg.targetY), 0, WORLD_H),
              element,
              aoeMult: clamp(Number(msg.aoeMult ?? 1), 0.5, 4),
              projCount: Math.max(1, Math.round(Number(msg.projCount ?? 1))),
              chains: clamp(Math.round(Number(msg.chains ?? 0)), 0, 8),
              pierce: clamp(Math.round(Number(msg.pierce ?? 0)), 0, 8),
            },
          },
          clientId
        );
        return;
      }

      if (msg.type === 'combat:hit') {
        const mob = room.monsters.get(msg.monsterId);
        if (!mob || mob.hp <= 0) return;
        const dmg = clamp(Number(msg.damage), 1, Math.max(500000, mob.maxHp * 0.65));
        const element = VALID_ELEMENTS.has(msg.element) ? (msg.element as DamageType) : 'physical';

        mob.hp -= dmg;
        if (mob.isBoss && mob.hp > 0) {
          const ratio = mob.hp / Math.max(1, mob.maxHp);
          if (mob.bossVariant === 'act4_herald' || mob.bossVariant === 'pinnacle_sovereign') {
            if (ratio < 0.35 && (mob.bossPhase ?? 1) < 3) {
              mob.bossPhase = 3;
              pushSystemChat(room, `${mob.name} enters Phase 3!`);
            } else if (ratio < 0.65 && (mob.bossPhase ?? 1) < 2) {
              mob.bossPhase = 2;
              pushSystemChat(room, `${mob.name} enters Phase 2!`);
            }
          } else {
            const threshold = mob.bossVariant === 'act3_forgetitan' ? 0.5 : 0.55;
            if (ratio < threshold && (mob.bossPhase ?? 1) < 2) {
              mob.bossPhase = 2;
              pushSystemChat(room, `${mob.name} enters Phase 2!`);
            }
          }
        }
        broadcastRoom(room, {
          type: 'combat:damage',
          hit: {
            monsterId: mob.id,
            attackerId: clientId,
            damage: Math.round(dmg),
            isCrit: Boolean(msg.isCrit),
            element,
            remainingHp: Math.max(0, Math.round(mob.hp)),
            x: Math.round(mob.x),
            y: Math.round(mob.y),
          },
        });

        if (mob.hp <= 0) {
          room.monsters.delete(mob.id);
          if (!mob.isBoss) {
            room.killsInZone += 1;
          }

          let anyBossRemaining = false;
          for (const rem of room.monsters.values()) {
            if (rem.isBoss) {
              anyBossRemaining = true;
              break;
            }
          }

          const bossClearedNow = mob.isBoss && !anyBossRemaining && !room.exitPortalOpen;
          if (bossClearedNow) {
            room.exitPortalOpen = true;
            room.bossActive = false;
          }

          broadcastRoom(room, {
            type: 'monster:killed',
            kill: {
              monsterId: mob.id,
              killerId: clientId,
              isRare: mob.isRare,
              isMagic: mob.isMagic,
              isBoss: mob.isBoss,
              xp: mob.xpValue,
              x: Math.round(mob.x),
              y: Math.round(mob.y),
              killsInZone: room.killsInZone,
              killsToBoss: room.run.killsToBoss,
              exitPortalOpen: room.exitPortalOpen,
            },
          });

          if (bossClearedNow) {
            pushSystemChat(room, `${room.run.bossName} defeated! Shared Exit Portal opened.`);
            broadcastRoom(room, { type: 'zone:cleared', run: room.run });
          }
        }
        return;
      }

      if (msg.type === 'player:died') {
        member.alive = false;
        member.hp = 0;
        if (room.portalsRemaining !== null) {
          room.portalsRemaining = Math.max(0, room.portalsRemaining - 1);
          pushSystemChat(
            room,
            `${member.name} fell in battle! (${room.portalsRemaining}/6 Map Portals remaining)`
          );
          if (room.portalsRemaining <= 0) {
            pushSystemChat(room, `0/6 Map Portals remaining — ${room.run.name} failed!`);
            broadcastRoom(room, { type: 'map:portals_exhausted', run: room.run });
          }
        } else {
          pushSystemChat(room, `${member.name} fell in battle and respawned at checkpoint.`);
        }
        return;
      }

      if (msg.type === 'chat:send') {
        const now = Date.now();
        if (now - client.lastChatAt < 350) return;
        client.lastChatAt = now;
        const text = sanitizeText(msg.text, 200);
        if (!text) return;
        const chatMsg: CoopChatMessage = {
          id: `ch_${now}_${Math.random().toString(36).slice(2, 6)}`,
          senderId: clientId,
          senderName: member.name,
          senderOrigin: member.origin,
          text,
          timestamp: now,
        };
        room.chatHistory.push(chatMsg);
        if (room.chatHistory.length > 40) room.chatHistory.shift();
        broadcastRoom(room, { type: 'chat:message', message: chatMsg });
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
      allClients.delete(clientId);
    });

    ws.on('error', () => {
      leaveCurrentRoom(client);
      allClients.delete(clientId);
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Ashen Reliquary Co-op Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ashen Reliquary server:', err);
  process.exit(1);
});
