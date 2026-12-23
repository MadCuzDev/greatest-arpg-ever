import {
  ActiveRunTarget,
  BossVariantId,
  BuildSnapshot,
  CombatHudSnapshot,
  CompiledSkillStats,
  DamageType,
  FlaskHudState,
  MovementMode,
  OriginId,
  SkillId,
  TownStationKind,
} from '../types';
import { EXILE_HIDEOUT, getTownForAct } from '../data/atlas';
import {
  CoopCastPayload,
  CoopDamageBroadcast,
  CoopMemberState,
  CoopMonsterKilledBroadcast,
  CoopMonsterSnapshot,
} from '../coopTypes';
import { arpgAudio } from './audio';

export const WORLD_W = 2400;
export const WORLD_H = 1800;

export interface CombatEvents {
  onMonsterKilled: (info: { isRare: boolean; isMagic: boolean; isBoss: boolean; xp: number; x: number; y: number }) => void;
  onZoneCleared: (run: ActiveRunTarget) => void;
  onEnterPortal?: (run: ActiveRunTarget) => void;
  onMapPortalsExhausted?: (run: ActiveRunTarget) => void;
  onInteractableOpened?: (info: { kind: WorldInteractable['kind']; label: string; x: number; y: number }) => void;
  onHudUpdate: (hud: CombatHudSnapshot) => void;
}

export interface Pillar {
  x: number;
  y: number;
  r: number;
}

export interface Brazier {
  x: number;
  y: number;
}

export interface WorldInteractable {
  id: number;
  x: number;
  y: number;
  kind: 'chest' | 'shrine_frenzy' | 'shrine_greed' | 'shrine_restoration' | TownStationKind;
  label: string;
  used: boolean;
  reusable?: boolean;
}

export interface MonsterEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  rarity: 'normal' | 'magic' | 'rare' | 'boss';
  archetype: 'skeleton' | 'cultist' | 'knight' | 'golem' | 'boss';
  attackCd: number;
  hitFlash: number;
  igniteTimer: number;
  igniteDps: number;
  shockTimer: number;
  chillTimer: number;
  bleedTimer: number;
  bleedDps: number;
  bossSlamCd: number;
  bossBarrageCd: number;
  bossSpecialCd?: number;
  bossSpinAngle?: number;
  bossPhase: number;
  bossVariant?: BossVariantId;
  aggroed: boolean;
  walkPhase: number;
  label?: string;
  serverId?: string;
  serverTargetX?: number;
  serverTargetY?: number;
}

export interface RemoteAllyEntity {
  clientId: string;
  name: string;
  origin: OriginId;
  level: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: number;
  hp: number;
  maxHp: number;
  ward: number;
  maxWard: number;
  alive: boolean;
  isHost: boolean;
  color: string;
  walkCycle: number;
  swingAnim: number;
}

export interface CoopBridgeHooks {
  onLocalState: (state: {
    x: number;
    y: number;
    facing: number;
    hp: number;
    maxHp: number;
    ward: number;
    maxWard: number;
    alive: boolean;
    primarySkillId: SkillId;
  }) => void;
  onLocalCast: (cast: {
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
  }) => void;
  onLocalHit: (hit: {
    monsterId: string;
    damage: number;
    isCrit: boolean;
    element: DamageType;
  }) => void;
  onLocalDied: () => void;
}

export interface ProjectileEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  skill: CompiledSkillStats;
  fromPlayer: boolean;
  damage: number;
  isCrit: boolean;
  pierceLeft: number;
  chainLeft: number;
  forkLeft: number;
  returning: boolean;
  canReturn: boolean;
  hitIds: Set<number>;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor: string;
  spinAngle: number;
  shape: 'spear' | 'dagger' | 'arrow' | 'orb' | 'enemy_bolt';
  cosmeticOnly?: boolean;
}

export interface SlashArcEffect {
  x: number;
  y: number;
  angle: number;
  radius: number;
  fullRing: boolean;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
}

export interface ShockwaveEffect {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  pillar?: boolean;
}

export interface ChainArcEffect {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
}

export interface TelegraphEffect {
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
  damage: number;
  color: string;
  secondaryColor?: string;
  pillar?: boolean;
}

export interface DashGhost {
  x: number;
  y: number;
  facing: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ParticleEffect {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface DamageNumberEffect {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  isCrit: boolean;
  life: number;
  maxLife: number;
}

export interface LootBeamEntity {
  id: number;
  x: number;
  y: number;
  color: string;
  label: string;
  tier: 'currency' | 'rare' | 'exalted' | 'unique';
  life: number;
  maxLife: number;
}

interface PendingEcho {
  delay: number;
  skill: CompiledSkillStats;
  targetX: number;
  targetY: number;
  originX?: number;
  originY?: number;
}

interface PendingInteraction {
  kind: 'loot' | 'interactable' | 'portal';
  targetId: number;
  x: number;
  y: number;
}

export interface IsometricWorldSnapshot {
  time: number;
  biome: ActiveRunTarget['biome'];
  isTown: boolean;
  isHideout: boolean;
  layoutVersion: number;
  origin: OriginId;
  primarySkillColor: string;
  px: number;
  py: number;
  pFacing: number;
  walkCycle: number;
  swingAnim: number;
  hp: number;
  maxHp: number;
  ward: number;
  maxWard: number;
  dashInvuln: number;
  screenShake: number;
  mouseWorldX: number;
  mouseWorldY: number;
  moveClickRing: { x: number; y: number; life: number } | null;
  portalOpen: boolean;
  portalX: number;
  portalY: number;
  portalLabel: string;
  pillars: Pillar[];
  braziers: Brazier[];
  interactables: WorldInteractable[];
  monsters: MonsterEntity[];
  projectiles: ProjectileEntity[];
  slashArcs: SlashArcEffect[];
  shockwaves: ShockwaveEffect[];
  chainArcs: ChainArcEffect[];
  telegraphs: TelegraphEffect[];
  dashGhosts: DashGhost[];
  particles: ParticleEffect[];
  dmgNumbers: DamageNumberEffect[];
  lootBeams: LootBeamEntity[];
  remoteAllies: RemoteAllyEntity[];
  rfActive: boolean;
  rfRadius: number;
  rfColor: string;
  rfSecondaryColor: string;
}

export class ArpgCombatEngine {
  private build: BuildSnapshot;
  private run: ActiveRunTarget;
  private events: CombatEvents;

  // Player World State
  private px = WORLD_W * 0.5;
  private py = WORLD_H - 220;
  private pvx = 0;
  private pvy = 0;
  private pFacing = -Math.PI * 0.5;

  private hp = 150;
  private ward = 20; // Energy Shield (wire-compatible property name)
  private wardRegenDelay = 0;
  private mana = 80;
  private oomNoticeCd = 0;
  private weaponNoticeCd = 0;
  private primaryCd = 0;
  private primaryMaxCd = 0.5;
  private secondaryCd = 0;
  private secondaryMaxCd = 0.5;
  private cocInternalCd = 0;
  private swingAnim = 0;
  private walkCycle = 0;

  // Righteous Fire Toggle Aura State
  private rfActive = false;
  private rfToggleCd = 0;
  private rfTickTimer = 0;
  private rfTickCounter = 0;
  private rfPulseTimer = 0;

  // Co-op Multiplayer State
  private coopBridge: CoopBridgeHooks | null = null;
  private coopStateSendTimer = 0;
  private remoteAllies = new Map<string, RemoteAllyEntity>();
  private serverMonsterIdMap = new Map<string, number>();

  // Shrine buffs & Boss callout banner
  private frenzyShrineTimer = 0;
  private greedShrineTimer = 0;
  private bossAbilityBanner = '';
  private bossBannerTimer = 0;

  // Dash / Blink skill (Spacebar) — retains movement cooldown
  private dashCd = 0;
  private readonly dashMaxCd = 2.4;
  private dashInvuln = 0;

  // 5 PoE-Style Belt Flasks (Keys 1-5)
  private flasks: FlaskHudState[] = [
    { id: 'life', key: '1', name: 'Crimson Life Flask', charges: 60, maxCharges: 60, activeRemaining: 0, duration: 3.0, color: '#DC2626' },
    { id: 'mana', key: '2', name: 'Sapphire Mana Flask', charges: 60, maxCharges: 60, activeRemaining: 0, duration: 3.5, color: '#2563EB' },
    { id: 'quicksilver', key: '3', name: 'Quicksilver Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#34D399' },
    { id: 'diamond', key: '4', name: 'Diamond Sulphur Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#F59E0B' },
    { id: 'granite', key: '5', name: 'Granite Bastion Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 4.5, color: '#7DD3FC' },
  ];

  // Control State
  private autoPilot = false;
  private movementMode: MovementMode = 'wasd';
  private keysDown = new Set<string>();
  private mouseWorldX = WORLD_W * 0.5;
  private mouseWorldY = WORLD_H - 360;
  private leftMouseDown = false;
  private rightMouseDown = false;
  private moveTarget: { x: number; y: number } | null = null;
  private pendingInteraction: PendingInteraction | null = null;
  private moveClickRing: { x: number; y: number; life: number } | null = null;

  // Dungeon Geometry
  private layoutVersion = 1;
  private pillars: Pillar[] = [];
  private braziers: Brazier[] = [];
  private interactables: WorldInteractable[] = [];

  // Entities & Effects
  private monsters: MonsterEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private slashArcs: SlashArcEffect[] = [];
  private shockwaves: ShockwaveEffect[] = [];
  private chainArcs: ChainArcEffect[] = [];
  private telegraphs: TelegraphEffect[] = [];
  private dashGhosts: DashGhost[] = [];
  private particles: ParticleEffect[] = [];
  private dmgNumbers: DamageNumberEffect[] = [];
  private lootBeams: LootBeamEntity[] = [];
  private pendingEchoes: PendingEcho[] = [];

  private nextMonsterId = 1;
  private nextLootId = 1;
  private nextInteractableId = 1;
  private spawnTimer = 0.5;
  private killsInZone = 0;
  private bossSpawned = false;
  private portalOpen = false;
  private portalX = WORLD_W * 0.5;
  private portalY = 250;
  private portalTransitionTimer = 0;
  private portalTriggered = false;
  private portalsRemaining: number | null = null;

  private screenShake = 0;
  private damageHistory: { t: number; dmg: number }[] = [];
  private time = 0;
  private hudTimer = 0;
  private zoneClears = 0;
  private deaths = 0;
  private exileAction = 'WASD to Move · Left-Click to Attack or Loot';
  private paused = false;
  private speedMult: 1 | 2 = 1;

  constructor(build: BuildSnapshot, run: ActiveRunTarget, events: CombatEvents, movementMode: MovementMode = 'wasd') {
    this.build = build;
    this.run = run;
    this.events = events;
    this.movementMode = movementMode;
    this.hp = build.maxLife;
    this.ward = build.maxWard;
    this.mana = build.maxMana;
    this.portalsRemaining = run.mode === 'campaign' ? null : run.portalsRemaining ?? 6;
    this.buildDungeonLayout();
    this.spawnDungeonPacks();
  }

  // === INPUT & SETTINGS API ===
  setAutoPilot(enabled: boolean) {
    this.autoPilot = enabled;
    if (enabled) {
      this.moveTarget = null;
      this.pendingInteraction = null;
    }
  }

  isAutoPilot(): boolean {
    return this.autoPilot;
  }

  setMovementMode(mode: MovementMode) {
    this.movementMode = mode;
    this.moveTarget = null;
    this.pendingInteraction = null;
  }

  setKey(code: string, down: boolean) {
    if (down) {
      this.keysDown.add(code);
      if (!this.paused) {
        if (code === 'Space') this.triggerDash();
        if (code === 'Digit1') this.useFlask(0);
        if (code === 'Digit2') this.useFlask(1);
        if (code === 'Digit3') this.useFlask(2);
        if (code === 'Digit4') this.useFlask(3);
        if (code === 'Digit5') this.useFlask(4);
      }
    } else {
      this.keysDown.delete(code);
    }
  }

  clearInputs() {
    this.keysDown.clear();
    this.leftMouseDown = false;
    this.rightMouseDown = false;
  }

  setMouseWorld(wx: number, wy: number) {
    this.mouseWorldX = Math.max(40, Math.min(WORLD_W - 40, wx));
    this.mouseWorldY = Math.max(40, Math.min(WORLD_H - 40, wy));
  }

  /**
   * Handle mouse press using exact 3D-raycast world coordinates AND optional hit loot/interactable ID from projected screen labels!
   */
  handleWorldMouseDown(
    button: number,
    wx: number,
    wy: number,
    shiftKey: boolean,
    clickedLootId: number | null,
    clickedInteractableId: number | null,
    clickedPortal: boolean
  ) {
    if (this.paused) return;
    this.setMouseWorld(wx, wy);

    if (button === 0) {
      this.leftMouseDown = true;

      // 1. Clicking Loot -> Walk to loot & collect (works in BOTH WASD and Mouse mode!)
      if (clickedLootId !== null) {
        const lb = this.lootBeams.find((l) => l.id === clickedLootId);
        if (lb) {
          this.pendingInteraction = { kind: 'loot', targetId: lb.id, x: lb.x, y: lb.y };
          this.moveTarget = { x: lb.x, y: lb.y };
          this.moveClickRing = { x: lb.x, y: lb.y, life: 0.35 };
          return;
        }
      }

      // 2. Clicking Interactable (Chest / Shrine / Town Station) -> Walk to & activate (works in BOTH modes!)
      if (clickedInteractableId !== null) {
        const inter = this.interactables.find((it) => it.id === clickedInteractableId && !it.used);
        if (inter) {
          if (inter.reusable && Math.hypot(this.px - inter.x, this.py - inter.y) <= 78) {
            this.activateInteractable(inter);
            return;
          }
          this.pendingInteraction = { kind: 'interactable', targetId: inter.id, x: inter.x, y: inter.y };
          this.moveTarget = { x: inter.x, y: inter.y };
          this.moveClickRing = { x: inter.x, y: inter.y, life: 0.35 };
          return;
        }
      }

      // 3. Clicking Open Portal -> Walk into portal (works in BOTH modes!)
      if (this.portalOpen && (clickedPortal || Math.hypot(wx - this.portalX, wy - this.portalY) < 62)) {
        this.pendingInteraction = { kind: 'portal', targetId: 0, x: this.portalX, y: this.portalY };
        this.moveTarget = { x: this.portalX, y: this.portalY };
        this.moveClickRing = { x: this.portalX, y: this.portalY, life: 0.35 };
        return;
      }

      // Also check direct ground proximity to loot or unused interactable in 3D space
      for (const lb of this.lootBeams) {
        if (Math.hypot(wx - lb.x, wy - lb.y) < 36) {
          this.pendingInteraction = { kind: 'loot', targetId: lb.id, x: lb.x, y: lb.y };
          this.moveTarget = { x: lb.x, y: lb.y };
          this.moveClickRing = { x: lb.x, y: lb.y, life: 0.35 };
          return;
        }
      }
      for (const inter of this.interactables) {
        const hitR = inter.reusable ? 54 : 42;
        if (!inter.used && Math.hypot(wx - inter.x, wy - inter.y) < hitR) {
          if (inter.reusable && Math.hypot(this.px - inter.x, this.py - inter.y) <= 78) {
            this.activateInteractable(inter);
            return;
          }
          this.pendingInteraction = { kind: 'interactable', targetId: inter.id, x: inter.x, y: inter.y };
          this.moveTarget = { x: inter.x, y: inter.y };
          this.moveClickRing = { x: inter.x, y: inter.y, life: 0.35 };
          return;
        }
      }

      // 4. Movement Mode split:
      // - WASD Mode: Left-click NEVER moves you on empty ground — it casts Primary Skill toward cursor!
      // - Mouse Mode: Left-click moves to ground (unless Shift or directly clicking a monster).
      if (this.movementMode === 'wasd') {
        this.pendingInteraction = null;
        this.moveTarget = null;
        this.tryCastPrimary(this.mouseWorldX, this.mouseWorldY);
      } else {
        const clickedMonster = this.findMonsterNear(this.mouseWorldX, this.mouseWorldY, 38);
        if (shiftKey || clickedMonster) {
          this.pendingInteraction = null;
          this.moveTarget = null;
          this.tryCastPrimary(this.mouseWorldX, this.mouseWorldY);
        } else {
          this.pendingInteraction = null;
          this.moveTarget = {
            x: Math.max(70, Math.min(WORLD_W - 70, this.mouseWorldX)),
            y: Math.max(70, Math.min(WORLD_H - 70, this.mouseWorldY)),
          };
          this.moveClickRing = { x: this.moveTarget.x, y: this.moveTarget.y, life: 0.35 };
        }
      }
    } else if (button === 2) {
      this.rightMouseDown = true;
      this.tryCastSecondary(this.mouseWorldX, this.mouseWorldY);
    }
  }

  handleMouseUp(button: number) {
    if (button === 0) this.leftMouseDown = false;
    if (button === 2) this.rightMouseDown = false;
  }

  /**
   * Isometric screen-aligned WASD vector!
   * Because the 3D isometric camera sits at (+offset, +height, +offset) looking toward (-1, 0, -1):
   *  - Screen UP (W)    = (-0.707, -0.707) in (X, Y) world plane
   *  - Screen DOWN (S)  = (+0.707, +0.707)
   *  - Screen RIGHT (D) = (+0.707, -0.707)
   *  - Screen LEFT (A)  = (-0.707, +0.707)
   */
  private getIsometricWasdVector(): { x: number; y: number } {
    let sx = 0; // screen right
    let sy = 0; // screen down
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) sy -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) sy += 1;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) sx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) sx += 1;
    if (sx === 0 && sy === 0) return { x: 0, y: 0 };

    // Project screen (sx, sy) onto isometric world (wx, wy)
    let wx = sx + sy;
    let wy = sy - sx;
    const len = Math.hypot(wx, wy) || 1;
    wx /= len;
    wy /= len;
    return { x: wx, y: wy };
  }

  triggerDash() {
    if (this.dashCd > 0 || this.paused) return;
    this.dashCd = this.dashMaxCd;
    this.dashInvuln = 0.34;
    this.moveTarget = null;
    this.pendingInteraction = null;

    let dx = this.mouseWorldX - this.px;
    let dy = this.mouseWorldY - this.py;
    if (this.movementMode === 'wasd') {
      const wasd = this.getIsometricWasdVector();
      if (wasd.x !== 0 || wasd.y !== 0) {
        dx = wasd.x;
        dy = wasd.y;
      }
    }
    const ang = Math.atan2(dy, dx);
    this.pFacing = ang;

    const dashDist = 175;
    const steps = 6;
    const startX = this.px;
    const startY = this.py;

    for (let s = 1; s <= steps; s++) {
      const nx = startX + Math.cos(ang) * ((dashDist * s) / steps);
      const ny = startY + Math.sin(ang) * ((dashDist * s) / steps);
      if (this.collidesPillar(nx, ny, 14)) break;
      this.dashGhosts.push({
        x: this.px,
        y: this.py,
        facing: ang,
        life: 0,
        maxLife: 0.28 + s * 0.03,
        color: this.build.primarySkill.color,
      });
      this.px = Math.max(60, Math.min(WORLD_W - 60, nx));
      this.py = Math.max(60, Math.min(WORLD_H - 60, ny));
    }

    this.shockwaves.push({
      x: this.px,
      y: this.py,
      maxRadius: 68,
      color: this.build.primarySkill.color,
      secondaryColor: '#FDE68A',
      life: 0,
      maxLife: 0.25,
    });
    arpgAudio.playChain();
  }

  useFlask(index: number) {
    if (this.paused) return;
    const fl = this.flasks[index];
    if (!fl || fl.charges < 20) return;
    fl.charges = Math.max(0, fl.charges - 20);
    fl.activeRemaining = fl.duration;

    if (fl.id === 'life') {
      const instantHeal = Math.round(this.build.maxLife * 0.42);
      this.hp = Math.min(this.build.maxLife, this.hp + instantHeal);
      this.dmgNumbers.push({ x: this.px, y: this.py, vy: -36, text: `+${instantHeal} Life`, color: '#4ADE80', isCrit: false, life: 0, maxLife: 0.75 });
    } else if (fl.id === 'mana') {
      const instantMana = Math.round(this.build.maxMana * 0.45);
      this.mana = Math.min(this.build.maxMana, this.mana + instantMana);
      this.dmgNumbers.push({ x: this.px, y: this.py, vy: -36, text: `+${instantMana} Mana`, color: '#60A5FA', isCrit: false, life: 0, maxLife: 0.75 });
    } else if (fl.id === 'granite') {
      this.ward = Math.max(this.ward, Math.round(this.build.maxWard + this.build.maxLife * 0.22));
      this.dmgNumbers.push({ x: this.px, y: this.py, vy: -36, text: 'Energy Shield Surge', color: '#7DD3FC', isCrit: false, life: 0, maxLife: 0.75 });
    } else if (fl.id === 'quicksilver') {
      this.dmgNumbers.push({ x: this.px, y: this.py, vy: -36, text: 'Quicksilver Haste', color: '#34D399', isCrit: false, life: 0, maxLife: 0.75 });
    } else if (fl.id === 'diamond') {
      this.dmgNumbers.push({ x: this.px, y: this.py, vy: -36, text: 'Diamond Fury', color: '#FBBF24', isCrit: false, life: 0, maxLife: 0.75 });
    }

    this.shockwaves.push({
      x: this.px,
      y: this.py,
      maxRadius: 56,
      color: fl.color,
      secondaryColor: '#FFFFFF',
      life: 0,
      maxLife: 0.28,
    });
    arpgAudio.playForge(false);
  }

  private findMonsterNear(wx: number, wy: number, pad: number): MonsterEntity | null {
    for (const m of this.monsters) {
      if (Math.hypot(m.x - wx, m.y - wy) <= m.radius + pad) return m;
    }
    return null;
  }

  private buildDungeonLayout() {
    this.layoutVersion += 1;
    this.pillars = [];
    this.braziers = [];
    this.interactables = [];

    if (this.run.isTown) {
      const cx = WORLD_W * 0.5;
      const cy = WORLD_H * 0.5;

      // Circular Sanctuary Courtyard colonnade & warm braziers
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + Math.PI / 8;
        this.pillars.push({
          x: cx + Math.cos(ang) * 340,
          y: cy + Math.sin(ang) * 285,
          r: 26,
        });
        this.braziers.push({
          x: cx + Math.cos(ang) * 268,
          y: cy + Math.sin(ang) * 224,
        });
      }

      if (this.run.isHideout) {
        const h = EXILE_HIDEOUT;
        this.interactables = [
          {
            id: this.nextInteractableId++,
            x: cx,
            y: cy - 28,
            kind: 'town_map_device',
            label: 'Atlas Map Device',
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx - 165,
            y: cy - 75,
            kind: 'town_stash',
            label: 'Stash',
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx - 178,
            y: cy + 68,
            kind: 'town_waypoint',
            label: 'Waypoint',
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx + 165,
            y: cy - 75,
            kind: 'town_vendor_gear',
            label: `${h.gearVendorName} (Armorer)`,
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx + 178,
            y: cy + 68,
            kind: 'town_vendor_gems',
            label: `${h.gemVendorName} (Maps & Orbs)`,
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx - 98,
            y: cy + 150,
            kind: 'town_forge',
            label: 'Forge',
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx + 98,
            y: cy + 150,
            kind: 'town_noticeboard',
            label: 'Party Noticeboard',
            used: false,
            reusable: true,
          },
        ];
      } else {
        const town = getTownForAct(this.run.townAct || 1);
        this.interactables = [
          {
            id: this.nextInteractableId++,
            x: cx,
            y: cy,
            kind: 'town_waypoint',
            label: `${town.name} Waypoint`,
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx - 170,
            y: cy - 35,
            kind: 'town_stash',
            label: 'Stash',
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx + 170,
            y: cy - 35,
            kind: 'town_vendor_gear',
            label: `${town.gearVendorName} (Buy/Sell)`,
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx + 158,
            y: cy + 110,
            kind: 'town_vendor_gems',
            label: `${town.gemVendorName} (Orbs)`,
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx - 158,
            y: cy + 110,
            kind: 'town_forge',
            label: 'Forge',
            used: false,
            reusable: true,
          },
          {
            id: this.nextInteractableId++,
            x: cx - 135,
            y: cy - 148,
            kind: 'town_noticeboard',
            label: 'Party Noticeboard',
            used: false,
            reusable: true,
          },
        ];
        if (town.act === 4) {
          this.interactables.push({
            id: this.nextInteractableId++,
            x: cx + 135,
            y: cy - 148,
            kind: 'town_map_device',
            label: 'Atlas Map Device',
            used: false,
            reusable: true,
          });
        }
      }
      return;
    }

    // Grand gothic cathedral nave columns flanking the crimson carpet
    const colXs = [WORLD_W * 0.5 - 240, WORLD_W * 0.5 + 240];
    for (let y = 340; y <= WORLD_H - 300; y += 260) {
      for (const x of colXs) {
        this.pillars.push({ x, y, r: 28 });
        this.braziers.push({ x: x + (x < WORLD_W * 0.5 ? 46 : -46), y });
      }
    }

    // Side wing gothic crypt columns
    const wingXs = [360, 680, WORLD_W - 680, WORLD_W - 360];
    for (let y = 420; y <= WORLD_H - 360; y += 340) {
      for (const x of wingXs) {
        this.pillars.push({ x, y, r: 24 });
      }
    }

    // Boss Sanctum perimeter braziers (North chamber)
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6;
      this.braziers.push({
        x: WORLD_W * 0.5 + Math.cos(ang) * 230,
        y: 250 + Math.sin(ang) * 145,
      });
    }

    // Clickable Interactable Reliquary Chests & Shrines across the cathedral!
    this.interactables = [
      {
        id: this.nextInteractableId++,
        x: WORLD_W * 0.5 - 125,
        y: WORLD_H - 420,
        kind: 'chest',
        label: 'Gilded Reliquary Chest',
        used: false,
      },
      {
        id: this.nextInteractableId++,
        x: WORLD_W * 0.5 + 370,
        y: WORLD_H - 680,
        kind: 'shrine_frenzy',
        label: 'Shrine of Frenzy',
        used: false,
      },
      {
        id: this.nextInteractableId++,
        x: WORLD_W * 0.5 - 380,
        y: WORLD_H * 0.5,
        kind: 'shrine_greed',
        label: 'Shrine of Reliquary Greed',
        used: false,
      },
      {
        id: this.nextInteractableId++,
        x: WORLD_W * 0.5 + 360,
        y: 620,
        kind: 'shrine_restoration',
        label: 'Shrine of Restoration',
        used: false,
      },
      {
        id: this.nextInteractableId++,
        x: WORLD_W * 0.5 - 150,
        y: 520,
        kind: 'chest',
        label: 'Ornate Vault Strongbox',
        used: false,
      },
    ];
  }

  private activateInteractable(inter: WorldInteractable) {
    if (inter.used) return;
    if (inter.reusable) {
      arpgAudio.playForge(false);
      this.shockwaves.push({
        x: inter.x,
        y: inter.y,
        maxRadius: 58,
        color: '#D4A853',
        secondaryColor: '#38BDF8',
        life: 0,
        maxLife: 0.3,
      });
      this.events.onInteractableOpened?.({ kind: inter.kind, label: inter.label, x: inter.x, y: inter.y });
      return;
    }

    inter.used = true;
    arpgAudio.playLootBeam(inter.kind === 'chest' ? 'exalted' : 'unique');

    this.shockwaves.push({
      x: inter.x,
      y: inter.y,
      maxRadius: 95,
      color: inter.kind === 'shrine_restoration' ? '#34D399' : '#D4A853',
      secondaryColor: '#FFFFFF',
      life: 0,
      maxLife: 0.42,
    });

    if (inter.kind === 'shrine_frenzy') {
      this.frenzyShrineTimer = 14;
      this.dmgNumbers.push({ x: inter.x, y: inter.y, vy: -38, text: 'Frenzy Shrine (+40% Speed & Dmg)', color: '#F97316', isCrit: true, life: 0, maxLife: 1.2 });
    } else if (inter.kind === 'shrine_greed') {
      this.greedShrineTimer = 18;
      this.dmgNumbers.push({ x: inter.x, y: inter.y, vy: -38, text: 'Greed Shrine (Bonus Drops!)', color: '#FBBF24', isCrit: true, life: 0, maxLife: 1.2 });
    } else if (inter.kind === 'shrine_restoration') {
      this.hp = this.build.maxLife;
      this.ward = this.build.maxWard;
      this.mana = this.build.maxMana;
      for (const fl of this.flasks) fl.charges = fl.maxCharges;
      this.dmgNumbers.push({ x: inter.x, y: inter.y, vy: -38, text: 'Full Life, ES, Mana & Flasks!', color: '#34D399', isCrit: true, life: 0, maxLife: 1.2 });
    } else {
      this.dmgNumbers.push({ x: inter.x, y: inter.y, vy: -38, text: 'Opened Reliquary Chest!', color: '#D4A853', isCrit: true, life: 0, maxLife: 1.1 });
    }

    this.events.onInteractableOpened?.({ kind: inter.kind, label: inter.label, x: inter.x, y: inter.y });
  }

  private collectLootById(id: number) {
    const idx = this.lootBeams.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const lb = this.lootBeams[idx];
    this.lootBeams.splice(idx, 1);
    arpgAudio.playLootBeam('currency');
    this.dmgNumbers.push({
      x: lb.x,
      y: lb.y,
      vy: -34,
      text: `Looted ${lb.label}`,
      color: lb.color,
      isCrit: false,
      life: 0,
      maxLife: 0.85,
    });
  }

  private collidesPillar(x: number, y: number, radius: number): boolean {
    for (const p of this.pillars) {
      if (Math.hypot(x - p.x, y - p.y) < p.r + radius) return true;
    }
    return false;
  }

  private resolvePillarPush(x: number, y: number, radius: number): { x: number; y: number } {
    let rx = x;
    let ry = y;
    for (const p of this.pillars) {
      const dx = rx - p.x;
      const dy = ry - p.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const minD = p.r + radius;
      if (d < minD) {
        rx = p.x + (dx / d) * minD;
        ry = p.y + (dy / d) * minD;
      }
    }
    return {
      x: Math.max(58, Math.min(WORLD_W - 58, rx)),
      y: Math.max(58, Math.min(WORLD_H - 58, ry)),
    };
  }

  updateBuild(build: BuildSnapshot) {
    const hpRatio = this.build.maxLife > 0 ? this.hp / this.build.maxLife : 1;
    const manaRatio = this.build.maxMana > 0 ? this.mana / this.build.maxMana : 1;
    this.build = build;
    this.hp = Math.min(build.maxLife, Math.max(1, Math.round(hpRatio * build.maxLife)));
    this.ward = Math.min(build.maxWard, this.ward);
    this.mana = Math.min(build.maxMana, Math.max(0, Math.round(manaRatio * build.maxMana)));
  }

  setRun(run: ActiveRunTarget) {
    this.run = run;
    this.portalsRemaining = run.mode === 'campaign' ? null : run.portalsRemaining ?? 6;
    this.resetChamber(true);
  }

  setControls(paused: boolean, speedMult: 1 | 2) {
    this.paused = paused;
    this.speedMult = speedMult;
    if (paused) this.clearInputs();
  }

  spawnLootVisual(x: number, y: number, label: string, tier: 'currency' | 'rare' | 'exalted' | 'unique') {
    const color =
      tier === 'unique'
        ? '#F59E0B'
        : tier === 'exalted'
        ? '#C084FC'
        : tier === 'rare'
        ? '#EAB308'
        : '#60A5FA';
    this.lootBeams.push({
      id: this.nextLootId++,
      x: Math.max(80, Math.min(WORLD_W - 80, x + (Math.random() - 0.5) * 44)),
      y: Math.max(80, Math.min(WORLD_H - 80, y + (Math.random() - 0.5) * 34)),
      color,
      label,
      tier,
      life: 0,
      maxLife: tier === 'unique' || tier === 'exalted' ? 24 : 14,
    });
    arpgAudio.playLootBeam(tier);
  }

  private resetChamber(fullHeal: boolean) {
    this.monsters = [];
    this.projectiles = [];
    this.telegraphs = [];
    this.pendingEchoes = [];
    this.killsInZone = 0;
    this.bossSpawned = false;
    this.bossAbilityBanner = '';
    this.bossBannerTimer = 0;
    this.portalOpen = false;
    this.portalTransitionTimer = 0;
    this.portalTriggered = false;
    this.moveTarget = null;
    this.pendingInteraction = null;

    if (this.run.isTown) {
      this.px = WORLD_W * 0.5;
      this.py = WORLD_H * 0.5 + 110;
      this.pFacing = -Math.PI / 2;
      // Entering any Town or Hideout always refills Life, Energy Shield, Mana & Flasks like Path of Exile!
      this.hp = this.build.maxLife;
      this.ward = this.build.maxWard;
      this.mana = this.build.maxMana;
      for (const f of this.flasks) f.charges = f.maxCharges;
      if (this.run.nextZoneLabel) {
        this.portalOpen = true;
        this.portalX = WORLD_W * 0.5;
        this.portalY = WORLD_H * 0.5 - 165;
      }
      this.buildDungeonLayout();
      this.shockwaves.push({
        x: this.px,
        y: this.py,
        maxRadius: 95,
        color: '#38BDF8',
        secondaryColor: '#D4A853',
        life: 0,
        maxLife: 0.45,
      });
      this.dmgNumbers.push({
        x: this.px,
        y: this.py - 18,
        vy: -28,
        text: this.run.isHideout ? 'Hideout Sanctuary — Flasks & Vitals Refilled' : 'Town Sanctuary — Life, ES, Mana & Flasks Refilled',
        color: '#34D399',
        isCrit: false,
        life: 0,
        maxLife: 1.4,
      });
      this.serverMonsterIdMap.clear();
      return;
    }

    this.px = WORLD_W * 0.5;
    this.py = WORLD_H - 210;
    if (fullHeal) {
      this.hp = this.build.maxLife;
      this.ward = this.build.maxWard;
      this.mana = this.build.maxMana;
      for (const f of this.flasks) f.charges = f.maxCharges;
    }
    this.buildDungeonLayout();
    this.shockwaves.push({
      x: this.px,
      y: this.py,
      maxRadius: 115,
      color: '#D4A853',
      secondaryColor: '#C82828',
      life: 0,
      maxLife: 0.5,
    });
    this.serverMonsterIdMap.clear();
    if (!this.coopBridge) {
      this.spawnDungeonPacks();
    }
  }

  public setCoopBridge(bridge: CoopBridgeHooks | null) {
    const wasCoop = Boolean(this.coopBridge);
    this.coopBridge = bridge;
    if (!bridge) {
      this.remoteAllies.clear();
      this.serverMonsterIdMap.clear();
      if (wasCoop) {
        this.resetChamber(false);
      }
    } else {
      // Clear local solo monsters so authoritative server monsters take over seamlessly
      this.monsters = [];
      this.serverMonsterIdMap.clear();
      this.bossSpawned = false;
      this.portalOpen = false;
      this.portalTriggered = false;
    }
  }

  public applyCoopRoomTick(
    tick: {
      members: CoopMemberState[];
      monsters: CoopMonsterSnapshot[];
      killsInZone: number;
      killsToBoss: number;
      bossActive: boolean;
      exitPortalOpen: boolean;
      portalsRemaining: number | null;
    },
    localClientId: string | null
  ) {
    this.killsInZone = tick.killsInZone;
    this.bossSpawned = tick.bossActive || tick.exitPortalOpen;
    this.portalsRemaining = tick.portalsRemaining;

    if (tick.exitPortalOpen && !this.portalOpen) {
      this.portalOpen = true;
      this.portalX = WORLD_W * 0.5;
      this.portalY = 340;
      this.portalTransitionTimer = 0;
      this.portalTriggered = false;
      this.shockwaves.push({
        x: this.portalX,
        y: this.portalY,
        maxRadius: 160,
        color: '#38BDF8',
        secondaryColor: '#D4A853',
        life: 0,
        maxLife: 0.65,
      });
    } else if (!tick.exitPortalOpen) {
      this.portalOpen = false;
      this.portalTriggered = false;
    }

    // Reconcile remote teammates
    const activeAllyIds = new Set<string>();
    for (const mem of tick.members) {
      if (mem.clientId === localClientId) continue;
      activeAllyIds.add(mem.clientId);
      const existing = this.remoteAllies.get(mem.clientId);
      if (!existing) {
        this.remoteAllies.set(mem.clientId, {
          clientId: mem.clientId,
          name: mem.name,
          origin: mem.origin,
          level: mem.level,
          x: mem.x,
          y: mem.y,
          targetX: mem.x,
          targetY: mem.y,
          facing: mem.facing,
          hp: mem.hp,
          maxHp: mem.maxHp,
          ward: mem.ward,
          maxWard: mem.maxWard,
          alive: mem.alive,
          isHost: mem.isHost,
          color: mem.color,
          walkCycle: 0,
          swingAnim: 0,
        });
      } else {
        existing.name = mem.name;
        existing.origin = mem.origin;
        existing.level = mem.level;
        existing.targetX = mem.x;
        existing.targetY = mem.y;
        existing.facing = mem.facing;
        existing.hp = mem.hp;
        existing.maxHp = mem.maxHp;
        existing.ward = mem.ward;
        existing.maxWard = mem.maxWard;
        existing.alive = mem.alive;
        existing.isHost = mem.isHost;
        existing.color = mem.color;
      }
    }
    for (const id of this.remoteAllies.keys()) {
      if (!activeAllyIds.has(id)) this.remoteAllies.delete(id);
    }

    // Reconcile server-authoritative monsters & bosses
    const seenServerIds = new Set<string>();
    const lvl = this.run.areaLevel;
    const baseDmg = Math.round(7.5 * Math.pow(1.115, lvl - 1) * this.run.monsterDamageMult);

    for (const sm of tick.monsters) {
      seenServerIds.add(sm.id);
      let numId = this.serverMonsterIdMap.get(sm.id);
      if (numId === undefined) {
        numId = this.nextMonsterId++;
        this.serverMonsterIdMap.set(sm.id, numId);
      }
      const existing = this.monsters.find((m) => m.serverId === sm.id);
      const mappedArch: MonsterEntity['archetype'] =
        sm.isBoss
          ? 'boss'
          : sm.archetype === 'brute'
            ? 'golem'
            : sm.archetype === 'wraith'
              ? 'knight'
              : sm.archetype === 'cultist'
                ? 'cultist'
                : 'skeleton';
      const rarity: MonsterEntity['rarity'] = sm.isBoss
        ? 'boss'
        : sm.isRare
          ? 'rare'
          : sm.isMagic
            ? 'magic'
            : 'normal';

      if (!existing) {
        this.monsters.push({
          id: numId,
          serverId: sm.id,
          x: sm.x,
          y: sm.y,
          serverTargetX: sm.x,
          serverTargetY: sm.y,
          vx: 0,
          vy: 0,
          facing: Math.PI * 0.5,
          radius: sm.radius,
          hp: sm.hp,
          maxHp: sm.maxHp,
          damage: Math.round(baseDmg * (sm.isBoss ? 2.1 : sm.isRare ? 1.5 : sm.isMagic ? 1.2 : 1)),
          speed: 82,
          rarity,
          archetype: mappedArch,
          attackCd: 0.9 + Math.random() * 0.6,
          hitFlash: 0,
          igniteTimer: 0,
          igniteDps: 0,
          shockTimer: 0,
          chillTimer: 0,
          bleedTimer: 0,
          bleedDps: 0,
          bossSlamCd: 2.8,
          bossBarrageCd: 3.6,
          bossSpecialCd: 7.5,
          bossSpinAngle: 0,
          bossPhase: sm.bossPhase || 1,
          bossVariant: sm.bossVariant || (sm.isBoss ? this.run.bossVariant : undefined),
          aggroed: true,
          walkPhase: Math.random() * Math.PI * 2,
          label: sm.name,
        });
      } else {
        existing.serverTargetX = sm.x;
        existing.serverTargetY = sm.y;
        existing.hp = sm.hp;
        existing.maxHp = sm.maxHp;
        existing.bossPhase = sm.bossPhase || 1;
        if (sm.bossVariant) existing.bossVariant = sm.bossVariant;
      }
    }

    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (m.serverId && !seenServerIds.has(m.serverId)) {
        this.serverMonsterIdMap.delete(m.serverId);
        this.monsters.splice(i, 1);
      }
    }
  }

  public applyRemoteCast(cast: CoopCastPayload) {
    const ally = this.remoteAllies.get(cast.clientId);
    if (ally) {
      ally.swingAnim = 1;
      ally.facing = Math.atan2(cast.targetY - cast.y, cast.targetX - cast.x);
    }
    const baseAngle = Math.atan2(cast.targetY - cast.y, cast.targetX - cast.x);
    const col =
      cast.element === 'fire'
        ? '#F97316'
        : cast.element === 'cold'
          ? '#38BDF8'
          : cast.element === 'lightning'
            ? '#60A5FA'
            : cast.element === 'chaos'
              ? '#C084FC'
              : '#FDE047';

    if (cast.skillId === 'cinder_cleave' || cast.skillId === 'cyclone_whirl' || cast.skillId === 'venom_lash') {
      this.slashArcs.push({
        x: cast.x,
        y: cast.y,
        angle: baseAngle,
        radius: (cast.skillId === 'venom_lash' ? 88 : 105) * cast.aoeMult,
        fullRing: cast.skillId === 'cyclone_whirl',
        color: col,
        secondaryColor: '#FDE68A',
        life: 0,
        maxLife: 0.24,
      });
      return;
    }

    if (cast.skillId === 'rift_nova' || cast.skillId === 'righteous_fire') {
      this.shockwaves.push({
        x: cast.x,
        y: cast.y,
        maxRadius: 135 * cast.aoeMult,
        color: col,
        secondaryColor: cast.skillId === 'righteous_fire' ? '#FDE047' : '#E879F9',
        life: 0,
        maxLife: 0.36,
      });
      return;
    }

    if (cast.skillId === 'solar_judgement' || cast.skillId === 'toxic_rain') {
      this.shockwaves.push({
        x: cast.targetX,
        y: cast.targetY,
        maxRadius: 115 * cast.aoeMult,
        color: cast.skillId === 'toxic_rain' ? '#A855F7' : '#FDE047',
        secondaryColor: cast.skillId === 'toxic_rain' ? '#34D399' : '#F59E0B',
        life: 0,
        maxLife: 0.45,
        pillar: cast.skillId === 'solar_judgement',
      });
      return;
    }

    // Cosmetic ally projectiles (Tempest Lance, Sanguine Blades, Gale Barrage, Kinetic Blast, Shield Throw)
    const count = Math.max(1, Math.round(cast.projCount));
    const shape: ProjectileEntity['shape'] =
      cast.skillId === 'tempest_lance'
        ? 'spear'
        : cast.skillId === 'sanguine_blades'
          ? 'dagger'
          : cast.skillId === 'kinetic_blast' || cast.skillId === 'shield_throw'
            ? 'orb'
            : 'arrow';
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? -0.35 + (0.7 * i) / (count - 1) : 0;
      const ang = baseAngle + spread;
      this.projectiles.push({
        x: cast.x + Math.cos(ang) * 16,
        y: cast.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * 600,
        vy: Math.sin(ang) * 600,
        radius: 6,
        skill: this.build.primarySkill,
        fromPlayer: true,
        cosmeticOnly: true,
        damage: 0,
        isCrit: false,
        pierceLeft: 0,
        chainLeft: 0,
        forkLeft: 0,
        returning: false,
        canReturn: false,
        hitIds: new Set<number>(),
        life: 0,
        maxLife: 0.65,
        color: col,
        secondaryColor: '#FFFFFF',
        spinAngle: ang,
        shape,
      });
    }
  }

  public applyCoopDamage(hit: CoopDamageBroadcast, localClientId: string | null) {
    const mob = this.monsters.find((m) => m.serverId === hit.monsterId);
    if (mob) {
      mob.hp = hit.remainingHp;
      mob.hitFlash = 0.12;
    }
    if (hit.attackerId !== localClientId && this.dmgNumbers.length < 48) {
      this.dmgNumbers.push({
        x: hit.x + (Math.random() - 0.5) * 18,
        y: hit.y,
        vy: hit.isCrit ? -54 : -34,
        text: hit.isCrit ? `${this.formatNum(hit.damage)}!` : this.formatNum(hit.damage),
        color: hit.isCrit ? '#38BDF8' : '#A5F3FC',
        isCrit: hit.isCrit,
        life: 0,
        maxLife: 0.52,
      });
    }
  }

  public applyCoopMonsterKilled(kill: CoopMonsterKilledBroadcast) {
    const idx = this.monsters.findIndex((m) => m.serverId === kill.monsterId);
    if (idx !== -1) {
      this.monsters.splice(idx, 1);
    }
    this.serverMonsterIdMap.delete(kill.monsterId);
    this.killsInZone = kill.killsInZone;

    const chargeGain = kill.isBoss ? 35 : kill.isRare ? 12 : kill.isMagic ? 6 : 3;
    for (const fl of this.flasks) {
      fl.charges = Math.min(fl.maxCharges, fl.charges + chargeGain);
    }

    for (let i = 0; i < (kill.isBoss ? 26 : 10); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 175;
      this.particles.push({
        x: kill.x,
        y: kill.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: kill.isBoss ? 4.8 : 2.8,
        color: kill.isBoss ? '#F59E0B' : '#F97316',
        life: 0,
        maxLife: 0.4 + Math.random() * 0.22,
      });
    }
    if (kill.isBoss) {
      this.screenShake = Math.max(this.screenShake, 8);
      arpgAudio.playExplode();
    }
  }

  private spawnDungeonPacks() {
    const packSpots: [number, number][] = [
      [WORLD_W * 0.5, WORLD_H - 540],
      [WORLD_W * 0.5 - 390, WORLD_H - 520],
      [WORLD_W * 0.5 + 390, WORLD_H - 520],
      [WORLD_W * 0.5, WORLD_H * 0.52],
      [WORLD_W * 0.5 - 480, WORLD_H * 0.5],
      [WORLD_W * 0.5 + 480, WORLD_H * 0.5],
      [WORLD_W * 0.5 - 340, 560],
      [WORLD_W * 0.5 + 340, 560],
    ];
    const packBaseSize = 5 + Math.floor(this.run.packSize / 30);
    for (const [cx, cy] of packSpots) {
      this.spawnPackAt(cx, cy, packBaseSize);
    }
  }

  private spawnPackAt(cx: number, cy: number, count: number) {
    const lvl = this.run.areaLevel;
    const baseHp = Math.round(44 * Math.pow(1.175, lvl - 1) * this.run.monsterLifeMult);
    const baseDmg = Math.round(7.5 * Math.pow(1.115, lvl - 1) * this.run.monsterDamageMult);
    const baseSpd = (78 + Math.min(44, lvl * 1.2)) * this.run.monsterSpeedMult;

    const packRoll = Math.random();
    const hasRare = packRoll < 0.34;
    const isMagicPack = !hasRare && packRoll < 0.68;

    for (let i = 0; i < count; i++) {
      const isRare = hasRare && i === 0;
      const isMagic = isMagicPack && i < 3;
      const rarity: MonsterEntity['rarity'] = isRare ? 'rare' : isMagic ? 'magic' : 'normal';
      const archetypes: MonsterEntity['archetype'][] = ['skeleton', 'cultist', 'knight', 'golem'];
      const archetype = isRare ? (Math.random() < 0.5 ? 'knight' : 'golem') : archetypes[Math.floor(Math.random() * archetypes.length)];
      const hpMult = isRare ? 3.5 : isMagic ? 1.8 : 1;
      const dmgMult = isRare ? 1.5 : isMagic ? 1.2 : 1;

      const angle = (Math.PI * 2 * i) / Math.max(1, count) + Math.random() * 0.5;
      const dist = 22 + Math.random() * 68;
      const pos = this.resolvePillarPush(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 18);

      this.monsters.push({
        id: this.nextMonsterId++,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        facing: Math.PI * 0.5,
        radius: isRare ? 20 : archetype === 'golem' ? 17 : 14,
        hp: Math.round(baseHp * hpMult),
        maxHp: Math.round(baseHp * hpMult),
        damage: Math.round(baseDmg * dmgMult),
        speed: archetype === 'cultist' ? baseSpd * 0.85 : archetype === 'golem' ? baseSpd * 0.78 : baseSpd,
        rarity,
        archetype,
        attackCd: 0.6 + Math.random() * 0.8,
        hitFlash: 0,
        igniteTimer: 0,
        igniteDps: 0,
        shockTimer: 0,
        chillTimer: 0,
        bleedTimer: 0,
        bleedDps: 0,
        bossSlamCd: 3,
        bossBarrageCd: 4,
        bossPhase: 1,
        aggroed: false,
        walkPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnBoss() {
    this.bossSpawned = true;
    const count = this.run.twinBoss ? 2 : 1;
    const lvl = this.run.areaLevel;
    const variant = this.run.bossVariant;
    const isActBoss =
      variant === 'act1_prelate' ||
      variant === 'act2_archlich' ||
      variant === 'act3_forgetitan' ||
      variant === 'act4_herald';
    const hpScale = this.run.mode === 'pinnacle' ? 24 : isActBoss ? 15.5 : 11.5;
    const bossHp = Math.round(44 * Math.pow(1.175, lvl - 1) * hpScale * this.run.monsterLifeMult);
    const bossDmg = Math.round(7.5 * Math.pow(1.115, lvl - 1) * (isActBoss ? 2.25 : 2.1) * this.run.monsterDamageMult);
    const bossSpeed =
      (variant === 'act3_forgetitan' ? 66 : variant === 'act4_herald' ? 84 : 74) * this.run.monsterSpeedMult;

    const sanctumX = WORLD_W * 0.5;
    const sanctumY = Math.min(340, Math.max(210, this.py - 260));
    const waveColor =
      variant === 'act2_archlich'
        ? '#38BDF8'
        : variant === 'act3_forgetitan'
        ? '#F97316'
        : variant === 'act4_herald'
        ? '#C084FC'
        : '#C82828';

    for (let i = 0; i < count; i++) {
      const bx = sanctumX + (count === 2 ? (i === 0 ? -95 : 95) : 0);
      const by = sanctumY;
      this.monsters.push({
        id: this.nextMonsterId++,
        x: bx,
        y: by,
        vx: 0,
        vy: 0,
        facing: Math.PI * 0.5,
        radius: this.run.mode === 'pinnacle' ? 34 : isActBoss ? 31 : 27,
        hp: bossHp,
        maxHp: bossHp,
        damage: bossDmg,
        speed: bossSpeed,
        rarity: 'boss',
        archetype: 'boss',
        attackCd: 1.1,
        hitFlash: 0,
        igniteTimer: 0,
        igniteDps: 0,
        shockTimer: 0,
        chillTimer: 0,
        bleedTimer: 0,
        bleedDps: 0,
        bossSlamCd: 2.0 + i * 0.8,
        bossBarrageCd: 3.1 + i * 0.6,
        bossSpecialCd: 6.5,
        bossSpinAngle: 0,
        bossPhase: 1,
        bossVariant: variant,
        aggroed: true,
        walkPhase: 0,
        label: this.run.bossName,
      });
      this.shockwaves.push({
        x: bx,
        y: by,
        maxRadius: isActBoss ? 210 : 175,
        color: waveColor,
        secondaryColor: '#D4A853',
        life: 0,
        maxLife: 0.75,
        pillar: isActBoss || this.run.mode === 'pinnacle',
      });
    }
    if (isActBoss) {
      this.announceBossAbility(`${this.run.bossName} Awakens!`);
    }
    this.screenShake = Math.max(this.screenShake, 10);
    arpgAudio.playExplode();
  }

  private announceBossAbility(text: string) {
    this.bossAbilityBanner = text;
    this.bossBannerTimer = 2.8;
  }

  private getEffectiveBuffs() {
    const quick = (this.flasks.find((f) => f.id === 'quicksilver')?.activeRemaining ?? 0) > 0;
    const diamond = (this.flasks.find((f) => f.id === 'diamond')?.activeRemaining ?? 0) > 0;
    const granite = (this.flasks.find((f) => f.id === 'granite')?.activeRemaining ?? 0) > 0;
    const frenzy = this.frenzyShrineTimer > 0;
    return {
      moveSpeedMult: (quick ? 1.45 : 1) * (frenzy ? 1.25 : 1),
      speedMult: (quick ? 1.25 : 1) * (frenzy ? 1.35 : 1),
      critBonus: diamond ? 38 : 0,
      dmgMult: (diamond ? 1.35 : 1) * (frenzy ? 1.4 : 1),
      dmgTakenMult: granite ? 0.65 : 1,
    };
  }

  private trySpendMana(cost: number): boolean {
    if (cost <= 0) return true;
    if (this.mana < cost) {
      if (this.oomNoticeCd <= 0) {
        this.oomNoticeCd = 0.9;
        this.dmgNumbers.push({
          x: this.px,
          y: this.py - 16,
          vy: -32,
          text: 'Not enough Mana',
          color: '#60A5FA',
          isCrit: false,
          life: 0,
          maxLife: 0.75,
        });
      }
      return false;
    }
    this.mana = Math.max(0, this.mana - cost);
    return true;
  }

  private getEquippedRfSkill(): CompiledSkillStats | null {
    if (this.build.primarySkill.skillId === 'righteous_fire') return this.build.primarySkill;
    if (this.build.secondarySkill.skillId === 'righteous_fire') return this.build.secondarySkill;
    return null;
  }

  public toggleRighteousFire() {
    const rfSkill = this.getEquippedRfSkill();
    if (!rfSkill) return;
    if (!rfSkill.usable) {
      this.notifyWeaponMismatch(rfSkill);
      return;
    }
    this.rfActive = !this.rfActive;
    this.rfToggleCd = 0.4;
    if (this.rfActive) {
      this.shockwaves.push({
        x: this.px,
        y: this.py,
        maxRadius: rfSkill.aoeRadius,
        color: rfSkill.color,
        secondaryColor: rfSkill.secondaryColor,
        life: 0,
        maxLife: 0.42,
      });
      arpgAudio.playExplode();
      this.dmgNumbers.push({
        x: this.px,
        y: this.py - 20,
        vy: -32,
        text: 'Righteous Fire ON',
        color: rfSkill.secondaryColor,
        isCrit: true,
        life: 0,
        maxLife: 0.9,
      });
    } else {
      this.dmgNumbers.push({
        x: this.px,
        y: this.py - 20,
        vy: -28,
        text: 'Righteous Fire OFF',
        color: '#9E9589',
        isCrit: false,
        life: 0,
        maxLife: 0.75,
      });
    }
  }

  private notifyWeaponMismatch(skill: CompiledSkillStats) {
    if (this.weaponNoticeCd > 0) return;
    this.weaponNoticeCd = 1.1;
    this.exileAction = skill.unusableReason || `Requires ${skill.requirementLabel}`;
    this.dmgNumbers.push({
      x: this.px,
      y: this.py - 20,
      vy: -30,
      text: skill.unusableReason || `Requires ${skill.requirementLabel}`,
      color: '#F87171',
      isCrit: false,
      life: 0,
      maxLife: 1.0,
    });
  }

  private tryCastPrimary(targetX: number, targetY: number) {
    if (this.run.isTown) return;
    const pSkill = this.build.primarySkill;
    if (!pSkill.usable) {
      this.notifyWeaponMismatch(pSkill);
      return;
    }
    if (pSkill.isToggleAura) {
      if (this.rfToggleCd <= 0) this.toggleRighteousFire();
      return;
    }
    if (this.primaryCd > 0) return;
    if (!this.trySpendMana(pSkill.manaCost)) return;
    const buffs = this.getEffectiveBuffs();
    // PoE-style Attack/Cast Time pacing (no ability cooldown)
    this.primaryMaxCd = 1 / Math.max(0.3, pSkill.castsPerSec * buffs.speedMult);
    this.primaryCd = this.primaryMaxCd;
    this.swingAnim = 1;
    if (pSkill.skillId !== 'cyclone_whirl') {
      this.pFacing = Math.atan2(targetY - this.py, targetX - this.px);
    }
    this.executeSkill(pSkill, targetX, targetY, false);
    this.coopBridge?.onLocalCast({
      skillId: pSkill.skillId,
      x: this.px,
      y: this.py,
      targetX,
      targetY,
      element: pSkill.damageType,
      aoeMult: pSkill.aoeRadius / 100,
      projCount: pSkill.projectiles,
      chains: pSkill.chain,
      pierce: pSkill.pierce,
    });

    if (pSkill.doubleCastChance > 0 && Math.random() * 100 < pSkill.doubleCastChance) {
      this.pendingEchoes.push({
        delay: 0.1,
        skill: pSkill,
        targetX,
        targetY,
      });
    }
  }

  private tryCastSecondary(targetX: number, targetY: number) {
    if (this.run.isTown) return;
    const sSkill = this.build.secondarySkill;
    if (!sSkill.usable) {
      this.notifyWeaponMismatch(sSkill);
      return;
    }
    if (sSkill.isToggleAura) {
      if (this.rfToggleCd <= 0) this.toggleRighteousFire();
      return;
    }
    if (this.secondaryCd > 0) return;
    if (!this.trySpendMana(sSkill.manaCost)) return;
    const buffs = this.getEffectiveBuffs();
    // PoE-style Attack/Cast Time pacing (no cooldown on standard attacks/spells)
    this.secondaryMaxCd = 1 / Math.max(0.3, sSkill.castsPerSec * buffs.speedMult);
    this.secondaryCd = this.secondaryMaxCd;
    this.swingAnim = 0.85;
    if (sSkill.skillId !== 'cyclone_whirl') {
      this.pFacing = Math.atan2(targetY - this.py, targetX - this.px);
    }
    this.executeSkill(sSkill, targetX, targetY, false);
    this.coopBridge?.onLocalCast({
      skillId: sSkill.skillId,
      x: this.px,
      y: this.py,
      targetX,
      targetY,
      element: sSkill.damageType,
      aoeMult: sSkill.aoeRadius / 100,
      projCount: sSkill.projectiles,
      chains: sSkill.chain,
      pierce: sSkill.pierce,
    });

    if (sSkill.doubleCastChance > 0 && Math.random() * 100 < sSkill.doubleCastChance) {
      this.pendingEchoes.push({
        delay: 0.1,
        skill: sSkill,
        targetX,
        targetY,
      });
    }
  }

  private updateRighteousFire(dt: number) {
    const rfSkill = this.getEquippedRfSkill();
    if (!rfSkill || !rfSkill.usable) {
      this.rfActive = false;
      return;
    }
    if (!this.rfActive || this.run.isTown) return;

    // Authentic PoE Self-Burn (mitigated by Fire Resistance; automatically turns off at 1 HP so it never suicides)
    const selfBurn = (rfSkill.rfSelfBurnPerSec || 0) * dt;
    if (selfBurn > 0) {
      let rem = selfBurn;
      if (this.ward > 0) {
        const absorb = Math.min(this.ward, rem);
        this.ward -= absorb;
        rem -= absorb;
      }
      if (rem > 0) {
        this.hp = Math.max(1, this.hp - rem);
      }
      if (this.hp <= 1.01) {
        this.hp = 1;
        this.rfActive = false;
        this.dmgNumbers.push({
          x: this.px,
          y: this.py - 22,
          vy: -28,
          text: 'Righteous Fire faded (1 HP)',
          color: '#FCA5A5',
          isCrit: false,
          life: 0,
          maxLife: 1.0,
        });
        return;
      }
    }

    // Rising consecrated flame embers inside the RF circle
    if (Math.random() < dt * 18 && this.particles.length < 160) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * rfSkill.aoeRadius * 0.92;
      this.particles.push({
        x: this.px + Math.cos(ang) * dist,
        y: this.py + Math.sin(ang) * dist,
        vx: (Math.random() - 0.5) * 18,
        vy: -32 - Math.random() * 36,
        size: 2.2 + Math.random() * 1.8,
        color: Math.random() < 0.35 ? rfSkill.secondaryColor : rfSkill.color,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.22,
      });
    }

    // Periodic burning aura tick (5 ticks/sec)
    this.rfTickTimer += dt;
    if (this.rfTickTimer >= 0.2) {
      this.rfTickTimer -= 0.2;
      this.rfTickCounter += 1;
      const buffs = this.getEffectiveBuffs();
      const tickDmg = Math.max(1, Math.round((rfSkill.rfBurnDps || rfSkill.dps) * 0.2 * buffs.dmgMult));
      const showNumber = this.rfTickCounter % 2 === 0;

      for (const m of [...this.monsters]) {
        if (Math.hypot(m.x - this.px, m.y - this.py) <= rfSkill.aoeRadius + m.radius) {
          m.hp -= tickDmg;
          m.aggroed = true;
          m.igniteTimer = Math.max(m.igniteTimer, 0.45);
          this.damageHistory.push({ t: this.time, dmg: tickDmg });
          if (rfSkill.lifeLeechPct > 0) {
            const heal = Math.min(this.build.maxLife * 0.04, tickDmg * (rfSkill.lifeLeechPct / 100));
            this.hp = Math.min(this.build.maxLife, this.hp + heal);
          }
          if (showNumber && this.dmgNumbers.length < 44) {
            this.dmgNumbers.push({
              x: m.x + (Math.random() - 0.5) * 14,
              y: m.y,
              vy: -34,
              text: this.formatNum(tickDmg),
              color: rfSkill.color,
              isCrit: false,
              life: 0,
              maxLife: 0.42,
            });
          }
          if (this.coopBridge && m.serverId) {
            this.coopBridge.onLocalHit({
              monsterId: m.serverId,
              damage: tickDmg,
              isCrit: false,
              element: rfSkill.damageType,
            });
          } else if (m.hp <= 0) {
            this.handleMonsterDeath(m, rfSkill);
          }
        }
      }
    }

    // Vaal Righteous Fire shockwave pulse / Cinder Pulse embers when allocated on RF tree
    if (rfSkill.novaRingCast || rfSkill.projectiles > 0) {
      this.rfPulseTimer += dt;
      if (this.rfPulseTimer >= 1.4) {
        this.rfPulseTimer = 0;
        if (rfSkill.novaRingCast) {
          this.shockwaves.push({
            x: this.px,
            y: this.py,
            maxRadius: rfSkill.aoeRadius * 1.15,
            color: rfSkill.color,
            secondaryColor: rfSkill.secondaryColor,
            life: 0,
            maxLife: 0.36,
          });
        }
        if (rfSkill.projectiles > 0 && this.monsters.length > 0) {
          this.fireProjectiles(rfSkill, this.px, this.py, this.pFacing, 'orb', true);
        }
      }
    }
  }

  step(rawDt: number) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt) * (this.autoPilot ? this.speedMult : 1);
    this.time += dt;
    this.hudTimer += dt;
    this.primaryCd = Math.max(0, this.primaryCd - dt);
    this.secondaryCd = Math.max(0, this.secondaryCd - dt);
    this.oomNoticeCd = Math.max(0, this.oomNoticeCd - dt);
    this.weaponNoticeCd = Math.max(0, this.weaponNoticeCd - dt);
    this.rfToggleCd = Math.max(0, this.rfToggleCd - dt);
    this.cocInternalCd = Math.max(0, this.cocInternalCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.dashInvuln = Math.max(0, this.dashInvuln - dt);
    this.frenzyShrineTimer = Math.max(0, this.frenzyShrineTimer - dt);
    this.greedShrineTimer = Math.max(0, this.greedShrineTimer - dt);
    this.swingAnim = Math.max(0, this.swingAnim - dt * 5);
    this.screenShake = Math.max(0, this.screenShake - dt * 24);
    this.wardRegenDelay = Math.max(0, this.wardRegenDelay - dt);

    for (const fl of this.flasks) {
      if (fl.activeRemaining > 0) {
        fl.activeRemaining = Math.max(0, fl.activeRemaining - dt);
        if (fl.id === 'life') {
          this.hp = Math.min(this.build.maxLife, this.hp + this.build.maxLife * 0.18 * dt);
        } else if (fl.id === 'mana') {
          this.mana = Math.min(this.build.maxMana, this.mana + this.build.maxMana * 0.22 * dt);
        }
      }
    }

    if (this.hp < this.build.maxLife) {
      this.hp = Math.min(this.build.maxLife, this.hp + this.build.lifeRegen * dt);
    }
    if (this.mana < this.build.maxMana) {
      this.mana = Math.min(this.build.maxMana, this.mana + this.build.manaRegen * dt);
    }
    if (this.wardRegenDelay <= 0 && this.ward < this.build.maxWard) {
      this.ward = Math.min(this.build.maxWard, this.ward + (this.build.maxWard * 0.35 + 14) * dt);
    }

    this.updateRighteousFire(dt);

    // Reinforce packs or spawn Boss (Solo combat zones only; Towns/Hideout are safe sanctuaries!)
    if (!this.coopBridge && !this.run.isTown) {
      if (!this.bossSpawned) {
        if (this.killsInZone >= this.run.killsToBoss) {
          this.spawnBoss();
        } else if (this.monsters.length < 14) {
          this.spawnTimer -= dt;
          if (this.spawnTimer <= 0) {
            this.spawnTimer = 1.6;
            const ang = Math.random() * Math.PI * 2;
            const sx = Math.max(180, Math.min(WORLD_W - 180, this.px + Math.cos(ang) * 420));
            const sy = Math.max(220, Math.min(WORLD_H - 180, this.py + Math.sin(ang) * 340));
            this.spawnPackAt(sx, sy, 5 + Math.floor(this.run.packSize / 35));
          }
        }
      } else if (!this.portalOpen) {
        const aliveBoss = this.monsters.some((m) => m.rarity === 'boss');
        if (!aliveBoss) {
          this.portalOpen = true;
          this.portalX = this.px;
          this.portalY = Math.max(150, this.py - 115);
          this.portalTransitionTimer = 0;
          this.zoneClears += 1;
          this.events.onZoneCleared(this.run);
        }
      }
    }

    // Smoothly interpolate remote co-op allies & broadcast local state at 15Hz
    if (this.coopBridge) {
      for (const ally of this.remoteAllies.values()) {
        const dx = ally.targetX - ally.x;
        const dy = ally.targetY - ally.y;
        const dist = Math.hypot(dx, dy);
        const lerp = Math.min(1, dt * 12);
        ally.x += dx * lerp;
        ally.y += dy * lerp;
        if (dist > 3) {
          ally.walkCycle += dt * 11;
        }
        ally.swingAnim = Math.max(0, ally.swingAnim - dt * 4.5);
      }

      this.coopStateSendTimer += dt;
      if (this.coopStateSendTimer >= 0.066) {
        this.coopStateSendTimer = 0;
        this.coopBridge.onLocalState({
          x: this.px,
          y: this.py,
          facing: this.pFacing,
          hp: Math.round(this.hp),
          maxHp: this.build.maxLife,
          ward: Math.round(this.ward),
          maxWard: this.build.maxWard,
          alive: this.hp > 0,
          primarySkillId: this.build.primarySkill.skillId,
        });
      }
    }

    if (this.autoPilot) {
      this.updateAutoPilotAI(dt);
    } else {
      this.updateManualPlayer(dt);
    }

    // Auto-enter open portal when player walks right into it
    if (this.portalOpen && !this.portalTriggered && Math.hypot(this.px - this.portalX, this.py - this.portalY) < 42) {
      this.portalTransitionTimer += dt;
      if (this.portalTransitionTimer >= 0.4) {
        this.portalTriggered = true;
        if (this.events.onEnterPortal) {
          this.events.onEnterPortal(this.run);
        } else {
          this.resetChamber(false);
        }
      }
    } else if (!this.portalTriggered) {
      this.portalTransitionTimer = 0;
    }

    for (let i = this.pendingEchoes.length - 1; i >= 0; i--) {
      const e = this.pendingEchoes[i];
      e.delay -= dt;
      if (e.delay <= 0) {
        this.pendingEchoes.splice(i, 1);
        this.executeSkill(e.skill, e.targetX, e.targetY, true, e.originX, e.originY);
      }
    }

    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      if (tg.elapsed >= tg.duration) {
        this.telegraphs.splice(i, 1);
        this.shockwaves.push({
          x: tg.x,
          y: tg.y,
          maxRadius: tg.radius,
          color: tg.color || '#EF4444',
          secondaryColor: tg.secondaryColor || '#F59E0B',
          life: 0,
          maxLife: tg.pillar ? 0.5 : 0.4,
          pillar: tg.pillar,
        });
        this.screenShake = Math.max(this.screenShake, tg.radius >= 90 ? 10 : 8);
        arpgAudio.playExplode();
        if (Math.hypot(this.px - tg.x, this.py - tg.y) <= tg.radius + 10) {
          this.damageExile(tg.damage);
        }
      }
    }

    if (this.bossBannerTimer > 0) {
      this.bossBannerTimer = Math.max(0, this.bossBannerTimer - dt);
      if (this.bossBannerTimer <= 0) this.bossAbilityBanner = '';
    }

    this.updateMonsters(dt);
    this.updateProjectiles(dt);
    this.updateEffects(dt);

    const cutoff = this.time - 3.0;
    while (this.damageHistory.length > 0 && this.damageHistory[0].t < cutoff) {
      this.damageHistory.shift();
    }

    if (this.hudTimer >= 0.085) {
      this.hudTimer = 0;
      const liveBoss = this.monsters.find((m) => m.rarity === 'boss');
      const totalDmg3s = this.damageHistory.reduce((s, d) => s + d.dmg, 0);
      this.events.onHudUpdate({
        hp: Math.round(this.hp),
        maxHp: this.build.maxLife,
        ward: Math.round(this.ward),
        maxWard: this.build.maxWard,
        mana: Math.round(this.mana),
        maxMana: this.build.maxMana,
        killsInZone: Math.min(this.killsInZone, this.run.killsToBoss),
        killsToBoss: this.run.killsToBoss,
        bossActive: Boolean(liveBoss),
        bossName: liveBoss?.label || this.run.bossName,
        bossTitle: this.run.bossTitle,
        bossVariant: liveBoss?.bossVariant || this.run.bossVariant,
        bossAbilityBanner: liveBoss && this.bossBannerTimer > 0 ? this.bossAbilityBanner : undefined,
        bossHp: liveBoss ? Math.max(0, Math.round(liveBoss.hp)) : 0,
        bossMaxHp: liveBoss ? liveBoss.maxHp : 1,
        bossPhase: liveBoss ? liveBoss.bossPhase : 1,
        activeMonsters: this.monsters.length,
        liveDps: Math.round(totalDmg3s / 3),
        zoneClears: this.zoneClears,
        deaths: this.deaths,
        portalsRemaining: this.portalsRemaining,
        exileAction: this.exileAction,
        dashCdRemaining: Number(this.dashCd.toFixed(1)),
        dashMaxCd: this.dashMaxCd,
        primaryCdRatio: 0,
        secondaryCdRatio: 0,
        flasks: this.flasks.map((f) => ({ ...f })),
        groundLootCount: this.lootBeams.length,
        autoPilot: this.autoPilot,
        movementMode: this.movementMode,
        isTown: Boolean(this.run.isTown),
        isHideout: Boolean(this.run.isHideout),
        righteousFireActive: this.rfActive,
      });
    }
  }

  private updateManualPlayer(dt: number) {
    const buffs = this.getEffectiveBuffs();
    const moveSpd = 220 * (this.build.moveSpeed / 100) * buffs.moveSpeedMult;

    let mx = 0;
    let my = 0;

    if (this.movementMode === 'wasd') {
      const wasd = this.getIsometricWasdVector();
      if (wasd.x !== 0 || wasd.y !== 0) {
        // Direct isometric WASD overrides any walk-to-loot path
        mx = wasd.x;
        my = wasd.y;
        this.moveTarget = null;
        this.pendingInteraction = null;
        this.exileAction = 'Moving (WASD)';
      } else if (this.pendingInteraction && this.moveTarget) {
        // Walking specifically to a clicked Loot item, Chest, Shrine, or Portal!
        const dx = this.moveTarget.x - this.px;
        const dy = this.moveTarget.y - this.py;
        const d = Math.hypot(dx, dy);
        const reachDist = this.pendingInteraction.kind === 'interactable' && this.run.isTown ? 50 : 28;
        if (d > reachDist) {
          mx = dx / d;
          my = dy / d;
          this.exileAction =
            this.pendingInteraction.kind === 'loot'
              ? 'Walking to Loot'
              : this.pendingInteraction.kind === 'portal'
              ? 'Entering Portal'
              : 'Approaching Interactable';
        } else {
          if (this.pendingInteraction.kind === 'loot') {
            this.collectLootById(this.pendingInteraction.targetId);
          } else if (this.pendingInteraction.kind === 'interactable') {
            const inter = this.interactables.find((it) => it.id === this.pendingInteraction!.targetId);
            if (inter) this.activateInteractable(inter);
          }
          this.pendingInteraction = null;
          this.moveTarget = null;
        }
      }

      // In WASD mode: Left Click NEVER moves on empty ground — holding LMB or Q attacks toward cursor!
      if (!this.run.isTown && ((this.leftMouseDown && !this.pendingInteraction) || this.keysDown.has('KeyQ'))) {
        this.tryCastPrimary(this.mouseWorldX, this.mouseWorldY);
        this.exileAction = `Casting ${this.build.primarySkill.name}`;
      }
    } else {
      // Classic PoE Mouse-Movement Mode (switchable in Settings)
      if (this.pendingInteraction && this.moveTarget) {
        const dx = this.moveTarget.x - this.px;
        const dy = this.moveTarget.y - this.py;
        const d = Math.hypot(dx, dy);
        const reachDist = this.pendingInteraction.kind === 'interactable' && this.run.isTown ? 50 : 28;
        if (d > reachDist) {
          mx = dx / d;
          my = dy / d;
        } else {
          if (this.pendingInteraction.kind === 'loot') {
            this.collectLootById(this.pendingInteraction.targetId);
          } else if (this.pendingInteraction.kind === 'interactable') {
            const inter = this.interactables.find((it) => it.id === this.pendingInteraction!.targetId);
            if (inter) this.activateInteractable(inter);
          }
          this.pendingInteraction = null;
          this.moveTarget = null;
        }
      } else if (this.leftMouseDown && !this.keysDown.has('ShiftLeft') && !this.keysDown.has('ShiftRight')) {
        const hoveredMonster = this.findMonsterNear(this.mouseWorldX, this.mouseWorldY, 34);
        if (hoveredMonster) {
          this.moveTarget = null;
          this.tryCastPrimary(hoveredMonster.x, hoveredMonster.y);
          this.exileAction = `Attacking with ${this.build.primarySkill.name}`;
        } else {
          const dx = this.mouseWorldX - this.px;
          const dy = this.mouseWorldY - this.py;
          const d = Math.hypot(dx, dy);
          if (d > 14) {
            mx = dx / d;
            my = dy / d;
            this.moveTarget = { x: this.mouseWorldX, y: this.mouseWorldY };
            this.exileAction = 'Moving to cursor';
          }
        }
      } else if (this.moveTarget) {
        const dx = this.moveTarget.x - this.px;
        const dy = this.moveTarget.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d > 12) {
          mx = dx / d;
          my = dy / d;
        } else {
          this.moveTarget = null;
        }
      }

      if (this.keysDown.has('KeyQ') || (this.leftMouseDown && (this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight')))) {
        this.tryCastPrimary(this.mouseWorldX, this.mouseWorldY);
        this.exileAction = `Casting ${this.build.primarySkill.name}`;
      }
    }

    // Secondary skill (RMB or E) in BOTH modes
    if (this.rightMouseDown || this.keysDown.has('KeyE')) {
      this.tryCastSecondary(this.mouseWorldX, this.mouseWorldY);
      this.exileAction = `Casting ${this.build.secondarySkill.name}`;
    }

    // Apply movement & pillar collision
    this.pvx = mx * moveSpd;
    this.pvy = my * moveSpd;
    if (mx !== 0 || my !== 0) {
      const nextPos = this.resolvePillarPush(this.px + this.pvx * dt, this.py + this.pvy * dt, 15);
      this.px = nextPos.x;
      this.py = nextPos.y;
      this.walkCycle += dt * 11.5;
      if (this.swingAnim <= 0) {
        this.pFacing = Math.atan2(my, mx);
      }
    } else {
      this.pFacing = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);
    }

    // Walking directly over loot also picks it up cleanly
    for (let i = this.lootBeams.length - 1; i >= 0; i--) {
      const lb = this.lootBeams[i];
      if (Math.hypot(this.px - lb.x, this.py - lb.y) < 30) {
        this.collectLootById(lb.id);
      }
    }
  }

  private updateAutoPilotAI(dt: number) {
    if (this.run.isTown) {
      this.exileAction = this.run.isHideout ? 'Resting in Hideout' : 'Resting in Town';
      return;
    }
    const buffs = this.getEffectiveBuffs();
    const moveSpd = 195 * (this.build.moveSpeed / 100) * buffs.moveSpeedMult;

    const lifeIdx = this.flasks.findIndex((f) => f.id === 'life');
    if (lifeIdx >= 0 && this.hp < this.build.maxLife * 0.55 && this.flasks[lifeIdx].charges >= 20 && this.flasks[lifeIdx].activeRemaining <= 0) {
      this.useFlask(lifeIdx);
    }
    const manaIdx = this.flasks.findIndex((f) => f.id === 'mana');
    const manaFloor = Math.max(this.build.primarySkill.manaCost * 2, this.build.maxMana * 0.35);
    if (manaIdx >= 0 && this.mana < manaFloor && this.flasks[manaIdx].charges >= 20 && this.flasks[manaIdx].activeRemaining <= 0) {
      this.useFlask(manaIdx);
    }
    const diamondIdx = this.flasks.findIndex((f) => f.id === 'diamond');
    if (this.bossSpawned && diamondIdx >= 0 && this.flasks[diamondIdx].charges >= 20 && this.flasks[diamondIdx].activeRemaining <= 0) {
      this.useFlask(diamondIdx);
    }

    for (const tg of this.telegraphs) {
      const dist = Math.hypot(this.px - tg.x, this.py - tg.y);
      if (dist < tg.radius + 26) {
        const ang = Math.atan2(this.py - tg.y, this.px - tg.x);
        const pos = this.resolvePillarPush(this.px + Math.cos(ang) * moveSpd * 1.3 * dt, this.py + Math.sin(ang) * moveSpd * 1.3 * dt, 15);
        this.px = pos.x;
        this.py = pos.y;
        this.walkCycle += dt * 12;
        this.exileAction = 'Auto: Evading boss slam';
        return;
      }
    }

    if (this.portalOpen && this.monsters.length === 0) {
      const ang = Math.atan2(this.portalY - this.py, this.portalX - this.px);
      const pos = this.resolvePillarPush(this.px + Math.cos(ang) * moveSpd * dt, this.py + Math.sin(ang) * moveSpd * dt, 15);
      this.px = pos.x;
      this.py = pos.y;
      this.pFacing = ang;
      this.walkCycle += dt * 10;
      this.exileAction = 'Auto: Entering portal';
      return;
    }

    let nearest: MonsterEntity | null = null;
    let bestDist = Infinity;
    for (const m of this.monsters) {
      const d = Math.hypot(m.x - this.px, m.y - this.py);
      if (d < bestDist) {
        bestDist = d;
        nearest = m;
      }
    }
    if (!nearest) return;

    const pSkill = this.build.primarySkill;
    const sSkill = this.build.secondarySkill;

    // Auto-toggle Righteous Fire when monsters are active and HP is healthy
    const rfSkill = this.getEquippedRfSkill();
    if (rfSkill && rfSkill.usable && !this.rfActive && this.hp > this.build.maxLife * 0.42 && this.rfToggleCd <= 0) {
      this.toggleRighteousFire();
    }

    const activeLeadSkill = pSkill.usable ? pSkill : sSkill.usable ? sSkill : pSkill;
    const isCloseRange =
      activeLeadSkill.tags.includes('melee') ||
      activeLeadSkill.skillId === 'rift_nova' ||
      activeLeadSkill.skillId === 'righteous_fire';
    const idealDist = isCloseRange
      ? Math.max(54, activeLeadSkill.aoeRadius * 0.6)
      : Math.min(250, activeLeadSkill.range * 0.72);
    const ang = Math.atan2(nearest.y - this.py, nearest.x - this.px);
    this.pFacing = ang;

    if (bestDist > idealDist + 20) {
      const pos = this.resolvePillarPush(this.px + Math.cos(ang) * moveSpd * dt, this.py + Math.sin(ang) * moveSpd * dt, 15);
      this.px = pos.x;
      this.py = pos.y;
      this.walkCycle += dt * 10;
      this.exileAction = 'Auto: Hunting pack';
    } else if (!pSkill.usable && !sSkill.usable) {
      this.exileAction = pSkill.unusableReason || 'Weapon incompatible';
    } else {
      this.exileAction = `Auto: Casting ${activeLeadSkill.name}`;
    }

    if (bestDist <= Math.max(activeLeadSkill.range, activeLeadSkill.aoeRadius + 40)) {
      if (pSkill.usable && !pSkill.isToggleAura) this.tryCastPrimary(nearest.x, nearest.y);
      if (sSkill.usable && !sSkill.isToggleAura) this.tryCastSecondary(nearest.x, nearest.y);
    }
  }

  private rollHitDamage(skill: CompiledSkillStats): { damage: number; isCrit: boolean } {
    const buffs = this.getEffectiveBuffs();
    // Authentic PoE Righteous Fire Spell Damage Buff while RF is active!
    const rfSkill = this.rfActive ? this.getEquippedRfSkill() : null;
    const rfSpellMult =
      rfSkill && skill.isSpell && !skill.isToggleAura
        ? 1 + (rfSkill.rfSpellDamageBonusPct || 25) / 100
        : 1;
    const raw =
      (skill.minHit + Math.random() * Math.max(1, skill.maxHit - skill.minHit)) *
      buffs.dmgMult *
      rfSpellMult;
    const isCrit = skill.critChance > 0 && Math.random() * 100 < Math.min(98, skill.critChance + buffs.critBonus);
    const damage = Math.round(isCrit ? raw * (skill.critMulti / 100) : raw);
    return { damage, isCrit };
  }

  private executeSkill(
    skill: CompiledSkillStats,
    targetX: number,
    targetY: number,
    isEcho: boolean,
    customOriginX?: number,
    customOriginY?: number
  ) {
    if (skill.isToggleAura) return;
    const ox = customOriginX ?? this.px;
    const oy = customOriginY ?? this.py;
    const baseAngle = Math.atan2(targetY - oy, targetX - ox);

    if (skill.skillId === 'cinder_cleave' || skill.skillId === 'venom_lash' || skill.skillId === 'cyclone_whirl') {
      const radius = skill.aoeRadius;
      const fullRing = skill.skillId === 'cyclone_whirl' || skill.novaRingCast;
      if (skill.skillId === 'cyclone_whirl') {
        this.pFacing += 1.45;
      }
      this.slashArcs.push({
        x: ox,
        y: oy,
        angle: skill.skillId === 'cyclone_whirl' ? this.pFacing : baseAngle,
        radius,
        fullRing,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        life: 0,
        maxLife: skill.skillId === 'cyclone_whirl' ? 0.2 : 0.28,
      });

      let hitAny = false;
      for (const m of [...this.monsters]) {
        const dx = m.x - ox;
        const dy = m.y - oy;
        const dist = Math.hypot(dx, dy);
        if (dist <= radius + m.radius) {
          if (!fullRing) {
            let diff = Math.atan2(dy, dx) - baseAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) > (skill.skillId === 'venom_lash' ? 1.15 : 1.32)) continue;
          }
          const { damage, isCrit } = this.rollHitDamage(skill);
          this.applyHitToMonster(m, damage, isCrit, skill, isEcho);
          hitAny = true;
        }
      }
      if (hitAny && skill.chain > 0) {
        const first = this.monsters.find((m) => Math.hypot(m.x - ox, m.y - oy) <= radius + 50);
        if (first) this.triggerChainLightning(first, skill, skill.chain, new Set([first.id]));
      }
      if (skill.projectiles > 0) {
        const subShape: ProjectileEntity['shape'] =
          skill.skillId === 'venom_lash' ? 'dagger' : skill.skillId === 'cyclone_whirl' ? 'spear' : 'orb';
        this.fireProjectiles(skill, ox, oy, baseAngle, subShape, skill.skillId === 'cyclone_whirl');
      }
      return;
    }

    if (skill.skillId === 'rift_nova') {
      const radius = skill.aoeRadius;
      this.shockwaves.push({
        x: ox,
        y: oy,
        maxRadius: radius,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        life: 0,
        maxLife: 0.36,
      });
      for (const m of [...this.monsters]) {
        if (Math.hypot(m.x - ox, m.y - oy) <= radius + m.radius) {
          const { damage, isCrit } = this.rollHitDamage(skill);
          this.applyHitToMonster(m, damage, isCrit, skill, isEcho);
        }
      }
      if (skill.projectiles > 0) {
        this.fireProjectiles(skill, ox, oy, baseAngle, 'spear', true);
      }
      return;
    }

    if (skill.skillId === 'solar_judgement') {
      const radius = skill.aoeRadius;
      const dist = Math.hypot(targetX - ox, targetY - oy);
      const tx = dist > skill.range ? ox + Math.cos(baseAngle) * skill.range : targetX;
      const ty = dist > skill.range ? oy + Math.sin(baseAngle) * skill.range : targetY;

      this.shockwaves.push({
        x: tx,
        y: ty,
        maxRadius: radius,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        life: 0,
        maxLife: 0.45,
        pillar: true,
      });
      this.screenShake = Math.max(this.screenShake, 3.6);
      for (const m of [...this.monsters]) {
        if (Math.hypot(m.x - tx, m.y - ty) <= radius + m.radius) {
          const { damage, isCrit } = this.rollHitDamage(skill);
          this.applyHitToMonster(m, damage, isCrit, skill, isEcho);
        }
      }
      if (skill.projectiles > 0) {
        this.fireProjectiles(skill, tx, ty, baseAngle, 'orb', true);
      }
      return;
    }

    // Toxic Rain: Overlapping Chaos Spore Pods raining down around cursor!
    if (skill.skillId === 'toxic_rain') {
      const dist = Math.hypot(targetX - ox, targetY - oy);
      const cx = dist > skill.range ? ox + Math.cos(baseAngle) * skill.range : targetX;
      const cy = dist > skill.range ? oy + Math.sin(baseAngle) * skill.range : targetY;
      const podCount = Math.min(8, Math.max(3, Math.round(skill.projectiles || 3)));
      const podRadius = Math.round(skill.aoeRadius * 0.68);
      const spreadR = Math.round(skill.aoeRadius * 0.58);

      for (let i = 0; i < podCount; i++) {
        const ang = (Math.PI * 2 * i) / podCount + Math.random() * 0.45;
        const r = i === 0 ? 0 : spreadR * (0.45 + Math.random() * 0.55);
        const px = Math.max(60, Math.min(WORLD_W - 60, cx + Math.cos(ang) * r));
        const py = Math.max(60, Math.min(WORLD_H - 60, cy + Math.sin(ang) * r));

        this.shockwaves.push({
          x: px,
          y: py,
          maxRadius: podRadius,
          color: skill.color,
          secondaryColor: skill.secondaryColor,
          life: 0,
          maxLife: 0.42,
        });

        for (const m of [...this.monsters]) {
          if (Math.hypot(m.x - px, m.y - py) <= podRadius + m.radius) {
            const { damage, isCrit } = this.rollHitDamage(skill);
            // Overlapping pods deal balanced per-pod damage so multi-pod feels awesome
            const podDmg = Math.max(1, Math.round(damage * 0.58));
            m.chillTimer = Math.max(m.chillTimer, 2.2);
            this.applyHitToMonster(m, podDmg, isCrit, skill, isEcho || i > 0);
          }
        }
      }
      arpgAudio.playExplode();
      return;
    }

    const shape: ProjectileEntity['shape'] =
      skill.skillId === 'tempest_lance'
        ? 'spear'
        : skill.skillId === 'sanguine_blades'
        ? 'dagger'
        : skill.skillId === 'kinetic_blast' || skill.skillId === 'shield_throw'
        ? 'orb'
        : 'arrow';
    this.fireProjectiles(skill, ox, oy, baseAngle, shape, skill.novaRingCast);
  }

  private fireProjectiles(
    skill: CompiledSkillStats,
    ox: number,
    oy: number,
    baseAngle: number,
    shape: ProjectileEntity['shape'],
    forceRing = false
  ) {
    const count = Math.max(1, Math.round(skill.projectiles));
    const speed = shape === 'spear' ? 620 : shape === 'arrow' ? 650 : shape === 'dagger' ? 540 : 460;
    const isRing = forceRing || skill.novaRingCast;

    for (let i = 0; i < count; i++) {
      let ang = baseAngle;
      if (skill.randomProjectileDirections) {
        ang = Math.random() * Math.PI * 2;
      } else if (isRing) {
        ang = baseAngle + (Math.PI * 2 * i) / count;
      } else if (count > 1) {
        const totalSpread = Math.min(1.5, 0.18 * (count - 1));
        ang = baseAngle - totalSpread / 2 + (totalSpread * i) / (count - 1);
      }

      const { damage, isCrit } = this.rollHitDamage(skill);
      this.projectiles.push({
        x: ox + Math.cos(ang) * 16,
        y: oy + Math.sin(ang) * 16,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: shape === 'orb' ? 8 : 6,
        skill,
        fromPlayer: true,
        damage,
        isCrit,
        pierceLeft: skill.pierce,
        chainLeft: skill.chain,
        forkLeft: skill.fork,
        returning: false,
        canReturn: skill.projectileReturn,
        hitIds: new Set<number>(),
        life: 0,
        maxLife: skill.projectileReturn ? 1.5 : 0.95,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        spinAngle: ang,
        shape,
      });
    }
  }

  private applyHitToMonster(
    m: MonsterEntity,
    rawDamage: number,
    isCrit: boolean,
    skill: CompiledSkillStats,
    isTriggeredOrEcho: boolean
  ) {
    const shockMult = m.shockTimer > 0 ? 1 + 0.25 * (skill.ailmentEffect / 100) : 1;
    const finalDmg = Math.max(1, Math.round(rawDamage * shockMult));
    m.hp -= finalDmg;
    m.hitFlash = 0.14;
    m.aggroed = true;
    this.damageHistory.push({ t: this.time, dmg: finalDmg });

    if (m.rarity !== 'boss') {
      const ka = Math.atan2(m.y - this.py, m.x - this.px);
      m.x += Math.cos(ka) * (isCrit ? 8 : 4);
      m.y += Math.sin(ka) * (isCrit ? 8 : 4);
    }

    if (skill.lifeLeechPct > 0) {
      const heal = Math.min(this.build.maxLife * 0.08, finalDmg * (skill.lifeLeechPct / 100));
      this.hp = Math.min(this.build.maxLife, this.hp + heal);
    }
    if (this.build.manaLeechPct > 0) {
      const manaGain = Math.min(this.build.maxMana * 0.08, finalDmg * (this.build.manaLeechPct / 100));
      this.mana = Math.min(this.build.maxMana, this.mana + manaGain);
    }

    const ailScale = skill.ailmentEffect / 100;
    if (skill.igniteChance > 0 && Math.random() * 100 < skill.igniteChance) {
      m.igniteTimer = 3.2;
      m.igniteDps = Math.max(m.igniteDps, finalDmg * 0.35 * ailScale);
    }
    if (skill.shockChance > 0 && Math.random() * 100 < skill.shockChance) m.shockTimer = 3.5;
    if (skill.chillChance > 0 && Math.random() * 100 < skill.chillChance) m.chillTimer = 2.8;
    if (skill.bleedChance > 0 && Math.random() * 100 < skill.bleedChance) {
      m.bleedTimer = 3.2;
      m.bleedDps = Math.max(m.bleedDps, finalDmg * 0.38 * ailScale);
    }

    if (this.dmgNumbers.length < 48 || isCrit) {
      this.dmgNumbers.push({
        x: m.x + (Math.random() - 0.5) * 18,
        y: m.y,
        vy: isCrit ? -62 : -40,
        text: isCrit ? `${this.formatNum(finalDmg)}!` : this.formatNum(finalDmg),
        color: isCrit ? '#FBBF24' : skill.color,
        isCrit,
        life: 0,
        maxLife: isCrit ? 0.72 : 0.52,
      });
    }

    const pCount = isCrit ? 7 : 4;
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * (isCrit ? 165 : 95);
      this.particles.push({
        x: m.x,
        y: m.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: isCrit ? 3.4 : 2.3,
        color: isCrit ? '#FDE68A' : skill.color,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.16,
      });
    }

    if (isCrit) {
      this.screenShake = Math.max(this.screenShake, 2.5);
      if (
        skill.castOnCritEnabled &&
        !isTriggeredOrEcho &&
        this.cocInternalCd <= 0 &&
        this.build.secondarySkill.usable &&
        !this.build.secondarySkill.isToggleAura
      ) {
        this.cocInternalCd = 0.24;
        this.executeSkill(this.build.secondarySkill, m.x, m.y, true, m.x, m.y);
      }
    }
    arpgAudio.playHit(isCrit);

    if (this.coopBridge && m.serverId) {
      // Server owns authoritative monster HP & deaths in Co-op
      this.coopBridge.onLocalHit({
        monsterId: m.serverId,
        damage: finalDmg,
        isCrit,
        element: skill.damageType,
      });
      return;
    }

    if (m.hp <= 0) {
      this.handleMonsterDeath(m, skill);
    }
  }

  private handleMonsterDeath(victim: MonsterEntity, killingSkill: CompiledSkillStats) {
    const idx = this.monsters.indexOf(victim);
    if (idx === -1) return;
    this.monsters.splice(idx, 1);

    const chargeGain = victim.rarity === 'boss' ? 35 : victim.rarity === 'rare' ? 12 : victim.rarity === 'magic' ? 6 : 3;
    for (const fl of this.flasks) {
      fl.charges = Math.min(fl.maxCharges, fl.charges + chargeGain);
    }

    for (let i = 0; i < (victim.rarity === 'boss' ? 28 : 10); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 185;
      this.particles.push({
        x: victim.x,
        y: victim.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: victim.rarity === 'boss' ? 4.8 : 3,
        color: victim.rarity === 'boss' ? '#F59E0B' : killingSkill.explodeColor,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
      });
    }

    if (victim.rarity !== 'boss') {
      this.killsInZone += 1;
    }

    const baseXp = Math.round(14 * Math.pow(1.13, this.run.areaLevel - 1));
    const xpMult = victim.rarity === 'boss' ? 12 : victim.rarity === 'rare' ? 3.5 : victim.rarity === 'magic' ? 1.8 : 1;

    this.events.onMonsterKilled({
      isRare: victim.rarity === 'rare' || this.greedShrineTimer > 0,
      isMagic: victim.rarity === 'magic',
      isBoss: victim.rarity === 'boss',
      xp: Math.round(baseXp * xpMult),
      x: victim.x,
      y: victim.y,
    });

    if (killingSkill.explodeOnDeathPct > 0) {
      const expRadius = Math.round(Math.min(195, 82 * (killingSkill.aoeRadius / 90)));
      const expDamage = Math.max(
        Math.round(killingSkill.avgHit * 0.65),
        Math.round(victim.maxHp * (killingSkill.explodeOnDeathPct / 100) * 1.45)
      );
      this.shockwaves.push({
        x: victim.x,
        y: victim.y,
        maxRadius: expRadius,
        color: killingSkill.explodeColor,
        secondaryColor: '#FDE68A',
        life: 0,
        maxLife: 0.34,
      });
      this.screenShake = Math.max(this.screenShake, 4);
      arpgAudio.playExplode();

      for (const other of [...this.monsters]) {
        if (Math.hypot(other.x - victim.x, other.y - victim.y) <= expRadius + other.radius) {
          this.applyHitToMonster(other, expDamage, false, killingSkill, true);
        }
      }
    }
  }

  private triggerChainLightning(
    fromMonster: MonsterEntity,
    skill: CompiledSkillStats,
    chainsLeft: number,
    visited: Set<number>
  ) {
    if (chainsLeft <= 0) return;
    let next: MonsterEntity | null = null;
    let bestD = 240;
    for (const m of this.monsters) {
      if (visited.has(m.id)) continue;
      const d = Math.hypot(m.x - fromMonster.x, m.y - fromMonster.y);
      if (d < bestD) {
        bestD = d;
        next = m;
      }
    }
    if (!next) return;
    visited.add(next.id);

    const pts: { x: number; y: number }[] = [{ x: fromMonster.x, y: fromMonster.y }];
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      pts.push({
        x: fromMonster.x + (next.x - fromMonster.x) * t + (Math.random() - 0.5) * 24,
        y: fromMonster.y + (next.y - fromMonster.y) * t + (Math.random() - 0.5) * 24,
      });
    }
    pts.push({ x: next.x, y: next.y });
    this.chainArcs.push({ points: pts, color: skill.color, life: 0, maxLife: 0.22 });
    arpgAudio.playChain();

    const { damage, isCrit } = this.rollHitDamage(skill);
    const targetRef = next;
    this.applyHitToMonster(targetRef, damage, isCrit, skill, true);
    this.triggerChainLightning(targetRef, skill, chainsLeft - 1, visited);
  }

  private updateMonsters(dt: number) {
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      m.hitFlash = Math.max(0, m.hitFlash - dt);
      m.attackCd = Math.max(0, m.attackCd - dt);
      m.shockTimer = Math.max(0, m.shockTimer - dt);
      m.chillTimer = Math.max(0, m.chillTimer - dt);

      let dotDmg = 0;
      if (m.igniteTimer > 0) {
        m.igniteTimer -= dt;
        dotDmg += m.igniteDps * dt;
        if (Math.random() < 0.22) {
          this.particles.push({ x: m.x + (Math.random() - 0.5) * 14, y: m.y, vx: 0, vy: -34, size: 2.4, color: '#F97316', life: 0, maxLife: 0.35 });
        }
      }
      if (m.bleedTimer > 0) {
        m.bleedTimer -= dt;
        dotDmg += m.bleedDps * dt;
      }
      if (dotDmg > 0) {
        m.hp -= dotDmg;
        this.damageHistory.push({ t: this.time, dmg: dotDmg });
        if (m.hp <= 0) {
          this.handleMonsterDeath(m, this.build.primarySkill);
          continue;
        }
      }

      const dx = this.px - m.x;
      const dy = this.py - m.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ang = Math.atan2(dy, dx);

      if (!m.aggroed && dist < 440) {
        m.aggroed = true;
      }
      if (!m.aggroed) continue;

      m.facing = ang;
      const slowFactor = m.chillTimer > 0 ? 0.56 : 1;

      if (m.rarity === 'boss') {
        this.updateBossMechanics(m, dt, dist, ang, slowFactor);
      }

      const desiredRange = m.archetype === 'cultist' ? 210 : m.radius + 22;
      if (this.coopBridge && m.serverTargetX !== undefined && m.serverTargetY !== undefined) {
        const sdx = m.serverTargetX - m.x;
        const sdy = m.serverTargetY - m.y;
        const sdist = Math.hypot(sdx, sdy);
        const lerp = Math.min(1, dt * 10);
        m.x += sdx * lerp;
        m.y += sdy * lerp;
        if (sdist > 2) {
          m.facing = Math.atan2(sdy, sdx);
          m.walkPhase += dt * 9 * slowFactor;
        }
        if (dist <= desiredRange + 16 && m.attackCd <= 0) {
          m.attackCd = m.archetype === 'cultist' ? 1.85 : 1.15;
          if (m.archetype === 'cultist') {
            this.projectiles.push({
              x: m.x,
              y: m.y,
              vx: Math.cos(ang) * 235,
              vy: Math.sin(ang) * 235,
              radius: 5,
              skill: this.build.primarySkill,
              fromPlayer: false,
              damage: m.damage,
              isCrit: false,
              pierceLeft: 0,
              chainLeft: 0,
              forkLeft: 0,
              returning: false,
              canReturn: false,
              hitIds: new Set(),
              life: 0,
              maxLife: 2.1,
              color: '#F43F5E',
              secondaryColor: '#FB7185',
              spinAngle: ang,
              shape: 'enemy_bolt',
            });
          } else {
            this.damageExile(m.damage);
          }
        }
      } else if (dist > desiredRange) {
        const nextPos = this.resolvePillarPush(
          m.x + Math.cos(ang) * m.speed * slowFactor * dt,
          m.y + Math.sin(ang) * m.speed * slowFactor * dt,
          m.radius
        );
        m.x = nextPos.x;
        m.y = nextPos.y;
        m.walkPhase += dt * 9 * slowFactor;
      } else if (m.attackCd <= 0) {
        m.attackCd = m.archetype === 'cultist' ? 1.75 : 1.1;
        if (m.archetype === 'cultist') {
          const cnt = 1 + this.run.extraMonsterProj;
          for (let c = 0; c < cnt; c++) {
            const spread = cnt > 1 ? (c - (cnt - 1) / 2) * 0.24 : 0;
            this.projectiles.push({
              x: m.x,
              y: m.y,
              vx: Math.cos(ang + spread) * 235,
              vy: Math.sin(ang + spread) * 235,
              radius: 5,
              skill: this.build.primarySkill,
              fromPlayer: false,
              damage: m.damage,
              isCrit: false,
              pierceLeft: 0,
              chainLeft: 0,
              forkLeft: 0,
              returning: false,
              canReturn: false,
              hitIds: new Set(),
              life: 0,
              maxLife: 2.1,
              color: '#F43F5E',
              secondaryColor: '#FB7185',
              spinAngle: ang,
              shape: 'enemy_bolt',
            });
          }
        } else {
          this.damageExile(m.damage);
        }
      }

      for (let j = i - 1; j >= 0; j--) {
        const o = this.monsters[j];
        const sx = m.x - o.x;
        const sy = m.y - o.y;
        const sd = Math.hypot(sx, sy);
        const minD = m.radius + o.radius + 4;
        if (sd > 0.1 && sd < minD) {
          const push = (minD - sd) * 0.35;
          m.x += (sx / sd) * push;
          m.y += (sy / sd) * push;
          o.x -= (sx / sd) * push;
          o.y -= (sy / sd) * push;
        }
      }
    }
  }

  private fireBossBolt(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    secondaryColor: string,
    radius = 6,
    maxLife = 2.4
  ) {
    this.projectiles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      skill: this.build.primarySkill,
      fromPlayer: false,
      damage,
      isCrit: false,
      pierceLeft: 0,
      chainLeft: 0,
      forkLeft: 0,
      returning: false,
      canReturn: false,
      hitIds: new Set(),
      life: 0,
      maxLife,
      color,
      secondaryColor,
      spinAngle: angle,
      shape: 'enemy_bolt',
    });
  }

  private updateBossMechanics(m: MonsterEntity, dt: number, dist: number, ang: number, slowFactor: number) {
    const variant = m.bossVariant;
    const hpRatio = m.hp / Math.max(1, m.maxHp);

    // Phase transitions (tailored per Act Boss)
    if (variant === 'act4_herald' || variant === 'pinnacle_sovereign') {
      if (hpRatio < 0.65 && m.bossPhase === 1) {
        m.bossPhase = 2;
        const c = variant === 'act4_herald' ? '#C084FC' : '#D4A853';
        this.shockwaves.push({ x: m.x, y: m.y, maxRadius: 220, color: c, secondaryColor: '#D4A853', life: 0, maxLife: 0.65, pillar: true });
        this.announceBossAbility(variant === 'act4_herald' ? 'Phase 2: Abyssal Eclipse!' : 'Phase 2: Sovereign Wrath!');
        this.screenShake = Math.max(this.screenShake, 10);
      } else if (hpRatio < 0.35 && m.bossPhase === 2) {
        m.bossPhase = 3;
        const c = variant === 'act4_herald' ? '#A855F7' : '#EF4444';
        this.shockwaves.push({ x: m.x, y: m.y, maxRadius: 250, color: c, secondaryColor: '#FDE047', life: 0, maxLife: 0.75, pillar: true });
        this.announceBossAbility(variant === 'act4_herald' ? 'Phase 3: Ashen Crown Cataclysm!' : 'Phase 3: Eternal Cinders!');
        this.screenShake = Math.max(this.screenShake, 12);
      }
    } else {
      const threshold = variant === 'act3_forgetitan' ? 0.5 : 0.55;
      if (hpRatio < threshold && m.bossPhase === 1) {
        m.bossPhase = 2;
        const phaseColor =
          variant === 'act2_archlich' ? '#38BDF8' : variant === 'act3_forgetitan' ? '#F97316' : '#EF4444';
        this.shockwaves.push({ x: m.x, y: m.y, maxRadius: 210, color: phaseColor, secondaryColor: '#FDE047', life: 0, maxLife: 0.65, pillar: true });
        if (variant === 'act1_prelate') this.announceBossAbility('Phase 2: Sanctified Inquisition!');
        else if (variant === 'act2_archlich') this.announceBossAbility('Phase 2: Awaken the Sepulchre!');
        else if (variant === 'act3_forgetitan') {
          this.announceBossAbility('Phase 2: Overheated Crucible!');
          m.speed *= 1.24;
        }
        this.screenShake = Math.max(this.screenShake, 9);
      }
    }

    m.bossSlamCd -= dt * slowFactor;
    m.bossBarrageCd -= dt * slowFactor;
    m.bossSpecialCd = (m.bossSpecialCd ?? 6.5) - dt * slowFactor;
    m.bossSpinAngle = (m.bossSpinAngle ?? 0) + dt * (m.bossPhase > 1 ? 1.15 : 0.7);

    // =========================================================================
    // ACT 1 BOSS: MALAKOR, BONE PRELATE — Consecrated Pyre Pillars & Rotating Cross
    // =========================================================================
    if (variant === 'act1_prelate') {
      if (m.bossSlamCd <= 0 && dist < 540) {
        m.bossSlamCd = m.bossPhase >= 2 ? 2.6 : 3.5;
        this.announceBossAbility(m.bossPhase >= 2 ? 'Sanctified Pillar Barrage' : 'Consecrated Pyre');
        const pillarCount = m.bossPhase >= 2 ? 3 : 2;
        for (let k = 0; k < pillarCount; k++) {
          const offsetDist = k * 72;
          const tx = Math.max(90, Math.min(WORLD_W - 90, this.px + Math.cos(ang) * offsetDist * 0.45 + (Math.random() - 0.5) * 40));
          const ty = Math.max(90, Math.min(WORLD_H - 90, this.py + Math.sin(ang) * offsetDist * 0.45 + (Math.random() - 0.5) * 40));
          this.telegraphs.push({
            x: tx,
            y: ty,
            radius: 72,
            elapsed: -k * 0.22,
            duration: 1.05,
            damage: Math.round(m.damage * 1.75),
            color: '#EF4444',
            secondaryColor: '#F59E0B',
            pillar: true,
          });
        }
      }
      if (m.bossBarrageCd <= 0 && dist < 580) {
        m.bossBarrageCd = m.bossPhase >= 2 ? 2.4 : 3.4;
        const arms = m.bossPhase >= 2 ? 8 : 4;
        const baseSpin = m.bossSpinAngle ?? 0;
        for (let a = 0; a < arms; a++) {
          const ba = baseSpin + (Math.PI * 2 * a) / arms;
          this.fireBossBolt(m.x, m.y, ba, 235, Math.round(m.damage * 0.8), '#F59E0B', '#EF4444', 6, 2.5);
          if (m.bossPhase >= 2) {
            this.fireBossBolt(m.x, m.y, ba + 0.14, 195, Math.round(m.damage * 0.72), '#EF4444', '#FDE047', 5, 2.5);
          }
        }
      }
      return;
    }

    // =========================================================================
    // ACT 2 BOSS: ARCH-LICH VESPERA — Rime Shatter, Bone-Lance Spiral & Ossuary Summons
    // =========================================================================
    if (variant === 'act2_archlich') {
      if (m.bossSlamCd <= 0 && dist < 540) {
        m.bossSlamCd = m.bossPhase >= 2 ? 2.7 : 3.6;
        this.announceBossAbility(m.bossPhase >= 2 ? 'Twin Rime Shatter' : 'Rime Shatter Nova');
        const rings = m.bossPhase >= 2 ? 2 : 1;
        for (let r = 0; r < rings; r++) {
          const rx = Math.max(90, Math.min(WORLD_W - 90, this.px + (r === 0 ? 0 : (Math.random() - 0.5) * 140)));
          const ry = Math.max(90, Math.min(WORLD_H - 90, this.py + (r === 0 ? 0 : (Math.random() - 0.5) * 140)));
          this.telegraphs.push({
            x: rx,
            y: ry,
            radius: 86,
            elapsed: -r * 0.25,
            duration: 1.0,
            damage: Math.round(m.damage * 1.7),
            color: '#38BDF8',
            secondaryColor: '#A7F3D0',
          });
        }
      }
      if (m.bossBarrageCd <= 0 && dist < 580) {
        m.bossBarrageCd = m.bossPhase >= 2 ? 2.2 : 3.1;
        const lances = (m.bossPhase >= 2 ? 10 : 7) + this.run.extraMonsterProj;
        const spin = m.bossSpinAngle ?? 0;
        for (let b = 0; b < lances; b++) {
          const ba = ang + spin * 0.5 + (Math.PI * 2 * b) / lances;
          this.fireBossBolt(m.x, m.y, ba, 260, Math.round(m.damage * 0.78), '#38BDF8', '#A7F3D0', 6, 2.4);
        }
      }
      // Phase 2 Signature Mechanic: Summon Sepulchre Skeleton Guards (solo mode)
      if (!this.coopBridge && m.bossPhase >= 2 && (m.bossSpecialCd ?? 0) <= 0) {
        m.bossSpecialCd = 9.0;
        const currentAdds = this.monsters.filter((o) => o.rarity !== 'boss').length;
        if (currentAdds < 6) {
          this.announceBossAbility('Awaken Sepulchre Guard!');
          const lvl = this.run.areaLevel;
          const addHp = Math.round(44 * Math.pow(1.175, lvl - 1) * 0.9 * this.run.monsterLifeMult);
          const addDmg = Math.round(7.5 * Math.pow(1.115, lvl - 1) * 0.95 * this.run.monsterDamageMult);
          for (let s = 0; s < 3; s++) {
            const sa = (Math.PI * 2 * s) / 3 + Math.random() * 0.4;
            const pos = this.resolvePillarPush(m.x + Math.cos(sa) * 95, m.y + Math.sin(sa) * 95, 16);
            this.monsters.push({
              id: this.nextMonsterId++,
              x: pos.x,
              y: pos.y,
              vx: 0,
              vy: 0,
              facing: ang,
              radius: 14,
              hp: addHp,
              maxHp: addHp,
              damage: addDmg,
              speed: 96 * this.run.monsterSpeedMult,
              rarity: 'magic',
              archetype: 'skeleton',
              attackCd: 0.9,
              hitFlash: 0,
              igniteTimer: 0,
              igniteDps: 0,
              shockTimer: 0,
              chillTimer: 0,
              bleedTimer: 0,
              bleedDps: 0,
              bossSlamCd: 3,
              bossBarrageCd: 4,
              bossPhase: 1,
              aggroed: true,
              walkPhase: Math.random() * Math.PI * 2,
              label: 'Sepulchre Guard',
            });
            this.shockwaves.push({ x: pos.x, y: pos.y, maxRadius: 58, color: '#38BDF8', secondaryColor: '#A7F3D0', life: 0, maxLife: 0.4 });
          }
        }
      }
      return;
    }

    // =========================================================================
    // ACT 3 BOSS: FORGE-TITAN IGNIS — Anvil Quake Cascade & Molten Slag Mortar
    // =========================================================================
    if (variant === 'act3_forgetitan') {
      if (m.bossSlamCd <= 0 && dist < 560) {
        m.bossSlamCd = m.bossPhase >= 2 ? 2.5 : 3.4;
        if (m.bossPhase >= 2) {
          this.announceBossAbility('Overheated Triple-Anvil Cascade');
          for (let k = -1; k <= 1; k++) {
            const a = ang + k * 0.42;
            const d = Math.min(260, Math.max(95, dist));
            const tx = Math.max(90, Math.min(WORLD_W - 90, m.x + Math.cos(a) * d));
            const ty = Math.max(90, Math.min(WORLD_H - 90, m.y + Math.sin(a) * d));
            this.telegraphs.push({
              x: tx,
              y: ty,
              radius: 88,
              elapsed: -(k + 1) * 0.24,
              duration: 1.05,
              damage: Math.round(m.damage * 1.9),
              color: '#F97316',
              secondaryColor: '#FDE047',
            });
          }
        } else {
          this.announceBossAbility('Anvil Quake Slam');
          this.telegraphs.push({
            x: this.px,
            y: this.py,
            radius: 98,
            elapsed: 0,
            duration: 1.15,
            damage: Math.round(m.damage * 2.05),
            color: '#F97316',
            secondaryColor: '#FDE047',
          });
        }
      }
      if (m.bossBarrageCd <= 0 && dist < 580) {
        m.bossBarrageCd = m.bossPhase >= 2 ? 2.3 : 3.3;
        const orbs = (m.bossPhase >= 2 ? 11 : 7) + this.run.extraMonsterProj;
        this.shockwaves.push({ x: m.x, y: m.y, maxRadius: 115, color: '#F97316', secondaryColor: '#FDE047', life: 0, maxLife: 0.35 });
        for (let b = 0; b < orbs; b++) {
          const ba = ang + (Math.PI * 2 * b) / orbs;
          this.fireBossBolt(m.x, m.y, ba, m.bossPhase >= 2 ? 275 : 230, Math.round(m.damage * 0.85), '#F97316', '#FDE047', 7, 2.3);
        }
      }
      return;
    }

    // =========================================================================
    // ACT 4 FINALE: HERALD OF THE ASHEN CROWN (& Pinnacle Sovereign) — 3-Phase Eclipse Fight
    // =========================================================================
    if (variant === 'act4_herald' || variant === 'pinnacle_sovereign') {
      const primaryCol = variant === 'act4_herald' ? '#C084FC' : '#EF4444';
      const goldCol = '#D4A853';

      if (m.bossSlamCd <= 0 && dist < 600) {
        m.bossSlamCd = m.bossPhase >= 3 ? 2.3 : m.bossPhase === 2 ? 2.8 : 3.5;
        if (m.bossPhase >= 3) {
          this.announceBossAbility(variant === 'act4_herald' ? 'Eclipse Cataclysm Ring' : 'Sovereign Judgment Ring');
          for (let k = 0; k < 4; k++) {
            const a = (Math.PI * 2 * k) / 4 + (m.bossSpinAngle ?? 0);
            const tx = Math.max(90, Math.min(WORLD_W - 90, this.px + Math.cos(a) * 105));
            const ty = Math.max(90, Math.min(WORLD_H - 90, this.py + Math.sin(a) * 105));
            this.telegraphs.push({
              x: tx,
              y: ty,
              radius: 74,
              elapsed: -k * 0.14,
              duration: 1.05,
              damage: Math.round(m.damage * 1.85),
              color: primaryCol,
              secondaryColor: goldCol,
              pillar: true,
            });
          }
        } else {
          this.announceBossAbility(variant === 'act4_herald' ? 'Eclipse Rift' : 'Ashen Rift');
          for (const side of [-1, 1]) {
            const perp = ang + (Math.PI / 2) * side;
            const tx = Math.max(90, Math.min(WORLD_W - 90, this.px + Math.cos(perp) * 62));
            const ty = Math.max(90, Math.min(WORLD_H - 90, this.py + Math.sin(perp) * 62));
            this.telegraphs.push({
              x: tx,
              y: ty,
              radius: 76,
              elapsed: side === 1 ? -0.18 : 0,
              duration: 1.05,
              damage: Math.round(m.damage * 1.8),
              color: primaryCol,
              secondaryColor: goldCol,
              pillar: true,
            });
          }
        }
      }

      if (m.bossBarrageCd <= 0 && dist < 620) {
        m.bossBarrageCd = m.bossPhase >= 3 ? 1.95 : m.bossPhase === 2 ? 2.4 : 3.1;
        const bolts = (m.bossPhase >= 3 ? 12 : m.bossPhase === 2 ? 10 : 8) + this.run.extraMonsterProj;
        const dir = m.bossPhase % 2 === 0 ? -1 : 1;
        const spin = (m.bossSpinAngle ?? 0) * dir;
        for (let b = 0; b < bolts; b++) {
          const ba = spin + (Math.PI * 2 * b) / bolts;
          const isGold = b % 2 === 0;
          this.fireBossBolt(
            m.x,
            m.y,
            ba,
            m.bossPhase >= 3 ? 275 : 245,
            Math.round(m.damage * 0.82),
            isGold ? goldCol : primaryCol,
            isGold ? primaryCol : goldCol,
            6,
            2.6
          );
        }
      }

      // Phase 2 & 3 Signature Mechanic: Abyssal Blink-Slam (solo mode)
      if (!this.coopBridge && m.bossPhase >= 2 && (m.bossSpecialCd ?? 0) <= 0 && dist > 130 && dist < 680) {
        m.bossSpecialCd = m.bossPhase >= 3 ? 5.6 : 7.0;
        this.announceBossAbility('Abyssal Blink-Slam!');
        this.shockwaves.push({ x: m.x, y: m.y, maxRadius: 95, color: primaryCol, secondaryColor: goldCol, life: 0, maxLife: 0.38 });
        const blinkPos = this.resolvePillarPush(
          this.px - Math.cos(ang) * 95,
          this.py - Math.sin(ang) * 95,
          m.radius
        );
        m.x = blinkPos.x;
        m.y = blinkPos.y;
        this.shockwaves.push({ x: m.x, y: m.y, maxRadius: 115, color: goldCol, secondaryColor: primaryCol, life: 0, maxLife: 0.42 });
        this.telegraphs.push({
          x: this.px,
          y: this.py,
          radius: 86,
          elapsed: 0,
          duration: 0.95,
          damage: Math.round(m.damage * 1.9),
          color: primaryCol,
          secondaryColor: goldCol,
          pillar: true,
        });
      }
      return;
    }

    // =========================================================================
    // STANDARD ZONE & ATLAS MAP BOSSES
    // =========================================================================
    if (m.bossSlamCd <= 0 && dist < 480) {
      m.bossSlamCd = m.bossPhase === 2 ? 2.7 : 3.7;
      this.telegraphs.push({
        x: this.px + (Math.random() - 0.5) * 24,
        y: this.py + (Math.random() - 0.5) * 24,
        radius: 76,
        elapsed: 0,
        duration: 1.05,
        damage: Math.round(m.damage * 1.85),
        color: '#EF4444',
      });
    }
    if (m.bossBarrageCd <= 0 && dist < 520) {
      m.bossBarrageCd = m.bossPhase === 2 ? 2.6 : 3.6;
      const bolts = (m.bossPhase === 2 ? 8 : 5) + this.run.extraMonsterProj;
      for (let b = 0; b < bolts; b++) {
        const ba = ang + (Math.PI * 2 * b) / bolts;
        this.fireBossBolt(m.x, m.y, ba, 245, Math.round(m.damage * 0.85), '#EF4444', '#F59E0B');
      }
    }
  }

  private damageExile(rawDmg: number) {
    if (this.dashInvuln > 0) {
      this.dmgNumbers.push({ x: this.px, y: this.py, vy: -32, text: 'Dash Evade', color: '#38BDF8', isCrit: false, life: 0, maxLife: 0.45 });
      return;
    }

    const evadeChance = Math.min(55, (this.build.evasion / (this.build.evasion + 350)) * 100);
    if (Math.random() * 100 < evadeChance) {
      this.dmgNumbers.push({ x: this.px, y: this.py, vy: -30, text: 'Evade', color: '#34D399', isCrit: false, life: 0, maxLife: 0.45 });
      return;
    }

    const buffs = this.getEffectiveBuffs();
    const avgRes = (this.build.fireRes + this.build.coldRes + this.build.lightningRes) / 3;
    const mitigated = Math.max(
      1,
      Math.round(rawDmg * buffs.dmgTakenMult * (1 - this.build.damageReductionPct / 100) * (1 - avgRes / 150))
    );
    this.wardRegenDelay = 2.0;

    let rem = mitigated;
    if (this.ward > 0) {
      const absorbed = Math.min(this.ward, rem);
      this.ward -= absorbed;
      rem -= absorbed;
    }
    this.hp -= rem;
    this.screenShake = Math.max(this.screenShake, 3);

    if (this.hp <= 0) {
      this.deaths += 1;
      this.hp = this.build.maxLife;
      this.ward = this.build.maxWard;
      this.mana = this.build.maxMana;
      this.px = WORLD_W * 0.5;
      this.py = WORLD_H - 210;
      this.moveTarget = null;
      this.pendingInteraction = null;
      this.telegraphs = [];
      for (const f of this.flasks) f.charges = f.maxCharges;
      this.shockwaves.push({ x: this.px, y: this.py, maxRadius: 120, color: '#D4A853', secondaryColor: '#FFFFFF', life: 0, maxLife: 0.45 });

      if (this.coopBridge) {
        this.coopBridge.onLocalDied();
        this.dmgNumbers.push({ x: this.px, y: this.py, vy: -24, text: 'Respawned at Party Waypoint', color: '#D4A853', isCrit: true, life: 0, maxLife: 1.15 });
        return;
      }

      if (this.portalsRemaining !== null) {
        this.portalsRemaining = Math.max(0, this.portalsRemaining - 1);
        if (this.portalsRemaining <= 0) {
          this.dmgNumbers.push({ x: this.px, y: this.py, vy: -24, text: '0 Portals Remaining — Map Failed!', color: '#EF4444', isCrit: true, life: 0, maxLife: 1.4 });
          this.events.onMapPortalsExhausted?.(this.run);
          return;
        }
        this.dmgNumbers.push({
          x: this.px,
          y: this.py,
          vy: -24,
          text: `Portal Re-Entry (${this.portalsRemaining}/6 Portals Left)`,
          color: '#F59E0B',
          isCrit: true,
          life: 0,
          maxLife: 1.25,
        });
      } else {
        this.dmgNumbers.push({ x: this.px, y: this.py, vy: -24, text: 'Resurrected at Checkpoint', color: '#D4A853', isCrit: true, life: 0, maxLife: 1.1 });
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life += dt;

      if (p.fromPlayer && p.canReturn && !p.returning && p.life >= p.maxLife * 0.46) {
        p.returning = true;
        p.hitIds.clear();
      }
      if (p.returning) {
        const ang = Math.atan2(this.py - p.y, this.px - p.x);
        const spd = Math.hypot(p.vx, p.vy) || 520;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spinAngle += p.shape === 'dagger' ? dt * 22 : dt * 4;

      if (
        p.life >= p.maxLife ||
        p.x < 40 ||
        p.x > WORLD_W - 40 ||
        p.y < 40 ||
        p.y > WORLD_H - 40 ||
        this.collidesPillar(p.x, p.y, p.radius * 0.5)
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (!p.fromPlayer) {
        if (Math.hypot(p.x - this.px, p.y - this.py) < 16 + p.radius) {
          this.damageExile(p.damage);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      if (p.cosmeticOnly) continue;

      let consumed = false;
      for (const m of [...this.monsters]) {
        if (p.hitIds.has(m.id)) continue;
        if (Math.hypot(p.x - m.x, p.y - m.y) <= m.radius + p.radius + 5) {
          p.hitIds.add(m.id);
          this.applyHitToMonster(m, p.damage, p.isCrit, p.skill, false);

          // Kinetic Blast: overlapping arcane AoE shockwaves on every impact!
          if (p.skill.skillId === 'kinetic_blast') {
            const blastR = Math.round(p.skill.aoeRadius * 0.78);
            this.shockwaves.push({
              x: m.x,
              y: m.y,
              maxRadius: blastR,
              color: p.skill.color,
              secondaryColor: p.skill.secondaryColor,
              life: 0,
              maxLife: 0.24,
            });
            const blastDmg = Math.max(1, Math.round(p.damage * 0.65));
            for (const other of [...this.monsters]) {
              if (other.id === m.id) continue;
              if (Math.hypot(other.x - m.x, other.y - m.y) <= blastR + other.radius) {
                this.applyHitToMonster(other, blastDmg, false, p.skill, true);
              }
            }
          } else if (p.skill.skillId === 'shield_throw') {
            // Spectral Shield Throw: icy shatter burst hitting surrounding foes on impact!
            const shatterR = Math.round(p.skill.aoeRadius * 0.9);
            this.shockwaves.push({
              x: m.x,
              y: m.y,
              maxRadius: shatterR,
              color: p.skill.color,
              secondaryColor: p.skill.secondaryColor,
              life: 0,
              maxLife: 0.26,
            });
            const shardDmg = Math.max(1, Math.round(p.damage * 0.55));
            for (const other of [...this.monsters]) {
              if (other.id === m.id) continue;
              if (Math.hypot(other.x - m.x, other.y - m.y) <= shatterR + other.radius) {
                this.applyHitToMonster(other, shardDmg, false, p.skill, true);
              }
            }
          }

          if (p.pierceLeft > 0) {
            p.pierceLeft -= 1;
            continue;
          }
          if (p.forkLeft > 0) {
            p.forkLeft -= 1;
            const curAng = Math.atan2(p.vy, p.vx);
            const spd = Math.hypot(p.vx, p.vy);
            for (const offset of [-0.45, 0.45]) {
              const fa = curAng + offset;
              this.projectiles.push({
                ...p,
                x: m.x + Math.cos(fa) * 14,
                y: m.y + Math.sin(fa) * 14,
                vx: Math.cos(fa) * spd,
                vy: Math.sin(fa) * spd,
                forkLeft: 0,
                hitIds: new Set([m.id]),
                life: 0,
                maxLife: 0.55,
              });
            }
            consumed = true;
            break;
          }
          if (p.chainLeft > 0) {
            p.chainLeft -= 1;
            let best: MonsterEntity | null = null;
            let bestD = 260;
            for (const cand of this.monsters) {
              if (p.hitIds.has(cand.id)) continue;
              const d = Math.hypot(cand.x - m.x, cand.y - m.y);
              if (d < bestD) {
                bestD = d;
                best = cand;
              }
            }
            if (best) {
              const ca = Math.atan2(best.y - m.y, best.x - m.x);
              const spd = Math.hypot(p.vx, p.vy);
              p.vx = Math.cos(ca) * spd;
              p.vy = Math.sin(ca) * spd;
              p.life = Math.max(0, p.life - 0.25);
              this.chainArcs.push({
                points: [{ x: m.x, y: m.y }, { x: (m.x + best.x) / 2, y: (m.y + best.y) / 2 }, { x: best.x, y: best.y }],
                color: p.color,
                life: 0,
                maxLife: 0.16,
              });
              arpgAudio.playChain();
              continue;
            }
          }
          if (p.canReturn && !p.returning) {
            p.returning = true;
            p.hitIds.clear();
            continue;
          }
          consumed = true;
          break;
        }
      }
      if (consumed) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number) {
    if (this.moveClickRing) {
      this.moveClickRing.life -= dt;
      if (this.moveClickRing.life <= 0) this.moveClickRing = null;
    }
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life += dt;
      if (this.slashArcs[i].life >= this.slashArcs[i].maxLife) this.slashArcs.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life += dt;
      if (this.shockwaves[i].life >= this.shockwaves[i].maxLife) this.shockwaves.splice(i, 1);
    }
    for (let i = this.chainArcs.length - 1; i >= 0; i--) {
      this.chainArcs[i].life += dt;
      if (this.chainArcs[i].life >= this.chainArcs[i].maxLife) this.chainArcs.splice(i, 1);
    }
    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].life += dt;
      if (this.dashGhosts[i].life >= this.dashGhosts[i].maxLife) this.dashGhosts.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life >= pt.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.dmgNumbers.length - 1; i >= 0; i--) {
      const dn = this.dmgNumbers[i];
      dn.life += dt;
      dn.y += dn.vy * dt * 0.25;
      if (dn.life >= dn.maxLife) this.dmgNumbers.splice(i, 1);
    }
    for (let i = this.lootBeams.length - 1; i >= 0; i--) {
      this.lootBeams[i].life += dt;
      if (this.lootBeams[i].life >= this.lootBeams[i].maxLife) this.lootBeams.splice(i, 1);
    }
  }

  private formatNum(n: number): string {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  getRenderSnapshot(): IsometricWorldSnapshot {
    return {
      time: this.time,
      biome: this.run.biome,
      isTown: Boolean(this.run.isTown),
      isHideout: Boolean(this.run.isHideout),
      layoutVersion: this.layoutVersion,
      origin: this.build.origin,
      primarySkillColor: this.build.primarySkill.color,
      px: this.px,
      py: this.py,
      pFacing: this.pFacing,
      walkCycle: this.walkCycle,
      swingAnim: this.swingAnim,
      hp: this.hp,
      maxHp: this.build.maxLife,
      ward: this.ward,
      maxWard: this.build.maxWard,
      dashInvuln: this.dashInvuln,
      screenShake: this.screenShake,
      mouseWorldX: this.mouseWorldX,
      mouseWorldY: this.mouseWorldY,
      moveClickRing: this.moveClickRing,
      portalOpen: this.portalOpen,
      portalX: this.portalX,
      portalY: this.portalY,
      portalLabel: this.run.isTown
        ? this.run.nextZoneLabel
          ? `RETURN PORTAL -> ${this.run.nextZoneLabel.toUpperCase()}`
          : 'TOWN PORTAL'
        : this.run.mode === 'campaign'
        ? this.run.nextZoneLabel
          ? `PORTAL -> ${this.run.nextZoneLabel.toUpperCase()}`
          : 'CAMPAIGN COMPLETE — ENTER HIDEOUT & ATLAS'
        : 'MAP CLEARED — RETURN TO HIDEOUT',
      pillars: this.pillars,
      braziers: this.braziers,
      interactables: this.interactables,
      monsters: this.monsters,
      projectiles: this.projectiles,
      slashArcs: this.slashArcs,
      shockwaves: this.shockwaves,
      chainArcs: this.chainArcs,
      telegraphs: this.telegraphs,
      dashGhosts: this.dashGhosts,
      particles: this.particles,
      dmgNumbers: this.dmgNumbers,
      lootBeams: this.lootBeams,
      remoteAllies: Array.from(this.remoteAllies.values()),
      rfActive: this.rfActive && Boolean(this.getEquippedRfSkill()?.usable),
      rfRadius: this.getEquippedRfSkill()?.aoeRadius || 0,
      rfColor: this.getEquippedRfSkill()?.color || '#F97316',
      rfSecondaryColor: this.getEquippedRfSkill()?.secondaryColor || '#FDE047',
    };
  }
}
