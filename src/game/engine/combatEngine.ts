import { ActiveRunTarget, BuildSnapshot, CombatHudSnapshot, CompiledSkillStats, FlaskHudState } from '../types';
import { arpgAudio } from './audio';

export interface CombatEvents {
  onMonsterKilled: (info: { isRare: boolean; isMagic: boolean; isBoss: boolean; xp: number; x: number; y: number }) => void;
  onZoneCleared: (run: ActiveRunTarget) => void;
  onHudUpdate: (hud: CombatHudSnapshot) => void;
}

interface Pillar {
  x: number;
  y: number;
  r: number;
}

interface Brazier {
  x: number;
  y: number;
}

interface FloorDecal {
  x: number;
  y: number;
  r: number;
  color: string;
  alpha: number;
}

interface Monster {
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
  bossPhase: number;
  aggroed: boolean;
  label?: string;
}

interface Projectile {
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
}

interface SlashArcEffect {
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

interface ShockwaveEffect {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  pillar?: boolean;
}

interface ChainArcEffect {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
}

interface TelegraphEffect {
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
  damage: number;
  color: string;
}

interface DashGhost {
  x: number;
  y: number;
  facing: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface DamageNumber {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  isCrit: boolean;
  life: number;
  maxLife: number;
}

interface LootBeam {
  id: number;
  x: number;
  y: number;
  color: string;
  label: string;
  tier: 'currency' | 'rare' | 'exalted' | 'unique';
  life: number;
  maxLife: number;
  pickedUp?: boolean;
}

interface PendingEcho {
  delay: number;
  skill: CompiledSkillStats;
  targetX: number;
  targetY: number;
  originX?: number;
  originY?: number;
}

const WORLD_W = 2400;
const WORLD_H = 1800;

const BIOME_PALETTES: Record<
  ActiveRunTarget['biome'],
  { floorA: string; floorB: string; grout: string; inlay: string; wall: string; carpet: string; torch: string; fog: string }
> = {
  cathedral: {
    floorA: '#15121B',
    floorB: '#1A1622',
    grout: '#0B090F',
    inlay: 'rgba(212, 168, 83, 0.22)',
    wall: '#262030',
    carpet: 'rgba(136, 22, 32, 0.34)',
    torch: '#F59E0B',
    fog: 'rgba(8, 7, 11, 0.62)',
  },
  ossuary: {
    floorA: '#11151E',
    floorB: '#161C28',
    grout: '#080B12',
    inlay: 'rgba(148, 163, 184, 0.22)',
    wall: '#232B3B',
    carpet: 'rgba(30, 64, 125, 0.28)',
    torch: '#38BDF8',
    fog: 'rgba(7, 10, 18, 0.64)',
  },
  foundry: {
    floorA: '#1A1111',
    floorB: '#221515',
    grout: '#0D0707',
    inlay: 'rgba(249, 115, 22, 0.24)',
    wall: '#33201E',
    carpet: 'rgba(180, 45, 22, 0.32)',
    torch: '#F97316',
    fog: 'rgba(15, 7, 7, 0.6)',
  },
  sanctum: {
    floorA: '#18151F',
    floorB: '#201C2A',
    grout: '#0C0A12',
    inlay: 'rgba(234, 179, 8, 0.26)',
    wall: '#30293D',
    carpet: 'rgba(161, 110, 26, 0.3)',
    torch: '#FBBF24',
    fog: 'rgba(11, 9, 16, 0.58)',
  },
  voidspire: {
    floorA: '#130E1D',
    floorB: '#1B142A',
    grout: '#08050F',
    inlay: 'rgba(192, 132, 252, 0.26)',
    wall: '#2D2142',
    carpet: 'rgba(107, 33, 168, 0.34)',
    torch: '#C084FC',
    fog: 'rgba(9, 6, 16, 0.65)',
  },
};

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
  private camX = WORLD_W * 0.5;
  private camY = WORLD_H - 220;
  private viewportW = 1280;
  private viewportH = 720;

  private hp = 150;
  private ward = 20;
  private wardRegenDelay = 0;
  private primaryCd = 0;
  private primaryMaxCd = 0.5;
  private secondaryCd = 0;
  private secondaryMaxCd = 1.4;
  private cocInternalCd = 0;
  private swingAnim = 0;
  private walkCycle = 0;

  // Dash / Blink skill (Spacebar)
  private dashCd = 0;
  private readonly dashMaxCd = 2.4;
  private dashInvuln = 0;

  // 4 PoE-Style Flasks (Keys 1-4, refilled by slaying monsters!)
  private flasks: FlaskHudState[] = [
    { id: 'life', key: '1', name: 'Crimson Life Flask', charges: 60, maxCharges: 60, activeRemaining: 0, duration: 3.0, color: '#DC2626' },
    { id: 'quicksilver', key: '2', name: 'Quicksilver Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#34D399' },
    { id: 'diamond', key: '3', name: 'Diamond Sulphur Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 5.0, color: '#F59E0B' },
    { id: 'granite', key: '4', name: 'Obsidian Ward Flask', charges: 50, maxCharges: 50, activeRemaining: 0, duration: 4.5, color: '#60A5FA' },
  ];

  // Manual Input State (PoE Mouse + WASD Hybrid!)
  private autoPilot = false;
  private keysDown = new Set<string>();
  private mouseScreenX = 640;
  private mouseScreenY = 360;
  private mouseWorldX = WORLD_W * 0.5;
  private mouseWorldY = WORLD_H - 320;
  private leftMouseDown = false;
  private rightMouseDown = false;
  private moveTarget: { x: number; y: number } | null = null;
  private moveClickRing: { x: number; y: number; life: number } | null = null;

  // Dungeon Geometry
  private pillars: Pillar[] = [];
  private braziers: Brazier[] = [];
  private decals: FloorDecal[] = [];

  // Entities & Effects
  private monsters: Monster[] = [];
  private projectiles: Projectile[] = [];
  private slashArcs: SlashArcEffect[] = [];
  private shockwaves: ShockwaveEffect[] = [];
  private chainArcs: ChainArcEffect[] = [];
  private telegraphs: TelegraphEffect[] = [];
  private dashGhosts: DashGhost[] = [];
  private particles: Particle[] = [];
  private dmgNumbers: DamageNumber[] = [];
  private lootBeams: LootBeam[] = [];
  private pendingEchoes: PendingEcho[] = [];

  private nextMonsterId = 1;
  private nextLootId = 1;
  private spawnTimer = 0.5;
  private killsInZone = 0;
  private bossSpawned = false;
  private portalOpen = false;
  private portalX = WORLD_W * 0.5;
  private portalY = 230;
  private portalTransitionTimer = 0;

  private screenShake = 0;
  private damageHistory: { t: number; dmg: number }[] = [];
  private time = 0;
  private hudTimer = 0;
  private zoneClears = 0;
  private deaths = 0;
  private exileAction = 'Ready — WASD or Click to move';
  private paused = false;
  private speedMult: 1 | 2 = 1;

  constructor(build: BuildSnapshot, run: ActiveRunTarget, events: CombatEvents) {
    this.build = build;
    this.run = run;
    this.events = events;
    this.hp = build.maxLife;
    this.ward = build.maxWard;
    this.buildDungeonLayout();
    this.spawnDungeonPacks();
  }

  // === INPUT API CALLED FROM REACT CANVAS COMPONENT ===
  setAutoPilot(enabled: boolean) {
    this.autoPilot = enabled;
    if (enabled) {
      this.moveTarget = null;
    }
  }

  isAutoPilot(): boolean {
    return this.autoPilot;
  }

  setKey(code: string, down: boolean) {
    if (down) {
      this.keysDown.add(code);
      if (code === 'Space') this.triggerDash();
      if (code === 'Digit1') this.useFlask(0);
      if (code === 'Digit2') this.useFlask(1);
      if (code === 'Digit3') this.useFlask(2);
      if (code === 'Digit4') this.useFlask(3);
    } else {
      this.keysDown.delete(code);
    }
  }

  clearInputs() {
    this.keysDown.clear();
    this.leftMouseDown = false;
    this.rightMouseDown = false;
  }

  setPointerPosition(screenX: number, screenY: number) {
    this.mouseScreenX = screenX;
    this.mouseScreenY = screenY;
    this.syncMouseWorld();
  }

  private syncMouseWorld() {
    this.mouseWorldX = this.camX - this.viewportW * 0.5 + this.mouseScreenX;
    this.mouseWorldY = this.camY - this.viewportH * 0.5 + this.mouseScreenY;
  }

  handleMouseDown(button: number, screenX: number, screenY: number, shiftKey: boolean) {
    this.setPointerPosition(screenX, screenY);

    if (button === 0) {
      this.leftMouseDown = true;

      // Check if clicking directly on a ground loot label to scoop it up with chime!
      for (let i = this.lootBeams.length - 1; i >= 0; i--) {
        const lb = this.lootBeams[i];
        if (Math.abs(this.mouseWorldX - lb.x) < 72 && Math.abs(this.mouseWorldY - (lb.y - 16)) < 20) {
          this.lootBeams.splice(i, 1);
          arpgAudio.playLootBeam('currency');
          this.dmgNumbers.push({
            x: lb.x,
            y: lb.y - 20,
            vy: -32,
            text: `Looted ${lb.label}`,
            color: lb.color,
            isCrit: false,
            life: 0,
            maxLife: 0.75,
          });
          return;
        }
      }

      // Check if clicking the open Portal
      if (this.portalOpen && Math.hypot(this.mouseWorldX - this.portalX, this.mouseWorldY - this.portalY) < 55) {
        this.moveTarget = { x: this.portalX, y: this.portalY };
        this.moveClickRing = { x: this.portalX, y: this.portalY, life: 0.35 };
        return;
      }

      // Check if clicking on a monster or holding Shift -> Cast Primary Skill at cursor!
      const clickedMonster = this.findMonsterNear(this.mouseWorldX, this.mouseWorldY, 36);
      if (shiftKey || clickedMonster) {
        this.moveTarget = null;
        this.tryCastPrimary(this.mouseWorldX, this.mouseWorldY);
      } else {
        // Classic PoE Click-to-Move!
        this.moveTarget = {
          x: Math.max(70, Math.min(WORLD_W - 70, this.mouseWorldX)),
          y: Math.max(70, Math.min(WORLD_H - 70, this.mouseWorldY)),
        };
        this.moveClickRing = { x: this.moveTarget.x, y: this.moveTarget.y, life: 0.35 };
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

  triggerDash() {
    if (this.dashCd > 0) return;
    this.dashCd = this.dashMaxCd;
    this.dashInvuln = 0.32;
    this.moveTarget = null;

    // Dash toward cursor (or WASD direction if moving)
    let dx = this.mouseWorldX - this.px;
    let dy = this.mouseWorldY - this.py;
    const wasd = this.getWasdVector();
    if (wasd.x !== 0 || wasd.y !== 0) {
      dx = wasd.x;
      dy = wasd.y;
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
    const fl = this.flasks[index];
    if (!fl || fl.charges < 20) return;
    fl.charges = Math.max(0, fl.charges - 20);
    fl.activeRemaining = fl.duration;

    if (fl.id === 'life') {
      const instantHeal = Math.round(this.build.maxLife * 0.42);
      this.hp = Math.min(this.build.maxLife, this.hp + instantHeal);
      this.dmgNumbers.push({ x: this.px, y: this.py - 28, vy: -36, text: `+${instantHeal} Life`, color: '#4ADE80', isCrit: false, life: 0, maxLife: 0.7 });
    } else if (fl.id === 'granite') {
      this.ward = Math.max(this.ward, Math.round(this.build.maxWard + this.build.maxLife * 0.22));
      this.dmgNumbers.push({ x: this.px, y: this.py - 28, vy: -36, text: 'Obsidian Ward', color: '#60A5FA', isCrit: false, life: 0, maxLife: 0.7 });
    } else if (fl.id === 'quicksilver') {
      this.dmgNumbers.push({ x: this.px, y: this.py - 28, vy: -36, text: 'Quicksilver Haste', color: '#34D399', isCrit: false, life: 0, maxLife: 0.7 });
    } else if (fl.id === 'diamond') {
      this.dmgNumbers.push({ x: this.px, y: this.py - 28, vy: -36, text: 'Diamond Fury', color: '#FBBF24', isCrit: false, life: 0, maxLife: 0.7 });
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

  private getWasdVector(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) y -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) y += 1;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) x -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) x += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  private findMonsterNear(wx: number, wy: number, pad: number): Monster | null {
    for (const m of this.monsters) {
      if (Math.hypot(m.x - wx, m.y - wy) <= m.radius + pad) return m;
    }
    return null;
  }

  private buildDungeonLayout() {
    this.pillars = [];
    this.braziers = [];
    this.decals = [];

    // Grand gothic cathedral nave columns flanking the central crimson carpet leading north to the Boss Sanctum!
    const colXs = [WORLD_W * 0.5 - 240, WORLD_W * 0.5 + 240];
    for (let y = 340; y <= WORLD_H - 300; y += 260) {
      for (const x of colXs) {
        this.pillars.push({ x, y, r: 28 });
        this.braziers.push({ x: x + (x < WORLD_W * 0.5 ? 44 : -44), y });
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
    this.build = build;
    this.hp = Math.min(build.maxLife, Math.max(1, Math.round(hpRatio * build.maxLife)));
    this.ward = Math.min(build.maxWard, this.ward);
  }

  setRun(run: ActiveRunTarget) {
    this.run = run;
    this.resetChamber(true);
  }

  setControls(paused: boolean, speedMult: 1 | 2) {
    this.paused = paused;
    this.speedMult = speedMult;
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
      maxLife: tier === 'unique' || tier === 'exalted' ? 14 : 8,
    });
    arpgAudio.playLootBeam(tier);
  }

  private resetChamber(fullHeal: boolean) {
    this.monsters = [];
    this.projectiles = [];
    this.telegraphs = [];
    this.pendingEchoes = [];
    this.decals = [];
    this.killsInZone = 0;
    this.bossSpawned = false;
    this.portalOpen = false;
    this.portalTransitionTimer = 0;
    this.px = WORLD_W * 0.5;
    this.py = WORLD_H - 210;
    this.camX = this.px;
    this.camY = this.py;
    this.moveTarget = null;
    if (fullHeal) {
      this.hp = this.build.maxLife;
      this.ward = this.build.maxWard;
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
    this.spawnDungeonPacks();
  }

  private spawnDungeonPacks() {
    // Populate 8 rich monster packs spread across the nave and side chambers so exploration feels authentically PoE!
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
      const rarity: Monster['rarity'] = isRare ? 'rare' : isMagic ? 'magic' : 'normal';
      const archetypes: Monster['archetype'][] = ['skeleton', 'cultist', 'knight', 'golem'];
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
      });
    }
  }

  private spawnBoss() {
    this.bossSpawned = true;
    const count = this.run.twinBoss ? 2 : 1;
    const lvl = this.run.areaLevel;
    const bossHp = Math.round(
      44 * Math.pow(1.175, lvl - 1) * (this.run.mode === 'pinnacle' ? 24 : 11.5) * this.run.monsterLifeMult
    );
    const bossDmg = Math.round(7.5 * Math.pow(1.115, lvl - 1) * 2.1 * this.run.monsterDamageMult);

    // Spawn boss in the Northern Boss Sanctum (or slightly ahead of player if already north)
    const sanctumX = WORLD_W * 0.5;
    const sanctumY = Math.min(340, Math.max(210, this.py - 260));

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
        radius: this.run.mode === 'pinnacle' ? 32 : 27,
        hp: bossHp,
        maxHp: bossHp,
        damage: bossDmg,
        speed: 74 * this.run.monsterSpeedMult,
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
        bossSlamCd: 2.2 + i * 0.8,
        bossBarrageCd: 3.4 + i * 0.6,
        bossPhase: 1,
        aggroed: true,
        label: this.run.bossName,
      });
      this.shockwaves.push({
        x: bx,
        y: by,
        maxRadius: 175,
        color: '#C82828',
        secondaryColor: '#D4A853',
        life: 0,
        maxLife: 0.7,
      });
    }
    this.screenShake = Math.max(this.screenShake, 9);
    arpgAudio.playExplode();
  }

  private getEffectiveFlaskBuffs() {
    const quick = this.flasks[1].activeRemaining > 0;
    const diamond = this.flasks[2].activeRemaining > 0;
    const granite = this.flasks[3].activeRemaining > 0;
    return {
      moveSpeedMult: quick ? 1.45 : 1,
      speedMult: quick ? 1.25 : 1,
      critBonus: diamond ? 38 : 0,
      dmgMult: diamond ? 1.35 : 1,
      dmgTakenMult: granite ? 0.65 : 1,
    };
  }

  private tryCastPrimary(targetX: number, targetY: number) {
    if (this.primaryCd > 0) return;
    const pSkill = this.build.primarySkill;
    const buffs = this.getEffectiveFlaskBuffs();
    this.primaryMaxCd = 1 / Math.max(0.25, pSkill.castsPerSec * buffs.speedMult);
    this.primaryCd = this.primaryMaxCd;
    this.swingAnim = 1;
    this.pFacing = Math.atan2(targetY - this.py, targetX - this.px);
    this.executeSkill(pSkill, targetX, targetY, false);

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
    if (this.secondaryCd > 0) return;
    const sSkill = this.build.secondarySkill;
    const buffs = this.getEffectiveFlaskBuffs();
    this.secondaryMaxCd = Math.max(0.65, (1 / Math.max(0.25, sSkill.castsPerSec * buffs.speedMult)) * 1.35);
    this.secondaryCd = this.secondaryMaxCd;
    this.swingAnim = 0.8;
    this.pFacing = Math.atan2(targetY - this.py, targetX - this.px);
    this.executeSkill(sSkill, targetX, targetY, false);
  }

  step(rawDt: number) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt) * (this.autoPilot ? this.speedMult : 1);
    this.time += dt;
    this.hudTimer += dt;
    this.primaryCd = Math.max(0, this.primaryCd - dt);
    this.secondaryCd = Math.max(0, this.secondaryCd - dt);
    this.cocInternalCd = Math.max(0, this.cocInternalCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.dashInvuln = Math.max(0, this.dashInvuln - dt);
    this.swingAnim = Math.max(0, this.swingAnim - dt * 5);
    this.screenShake = Math.max(0, this.screenShake - dt * 24);
    this.wardRegenDelay = Math.max(0, this.wardRegenDelay - dt);

    // Tick active flask timers & Life flask HoT
    for (const fl of this.flasks) {
      if (fl.activeRemaining > 0) {
        fl.activeRemaining = Math.max(0, fl.activeRemaining - dt);
        if (fl.id === 'life') {
          this.hp = Math.min(this.build.maxLife, this.hp + this.build.maxLife * 0.18 * dt);
        }
      }
    }

    // Passive Life Regen & Ward Recharge
    if (this.hp < this.build.maxLife) {
      this.hp = Math.min(this.build.maxLife, this.hp + this.build.lifeRegen * dt);
    }
    if (this.wardRegenDelay <= 0 && this.ward < this.build.maxWard) {
      this.ward = Math.min(this.build.maxWard, this.ward + (this.build.maxWard * 0.35 + 14) * dt);
    }

    // Reinforce packs if player cleared enough before Boss
    if (!this.bossSpawned) {
      if (this.killsInZone >= this.run.killsToBoss) {
        this.spawnBoss();
      } else if (this.monsters.length < 14) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 1.6;
          // Spawn a fresh patrol pack ahead of the player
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
        this.portalY = Math.max(150, this.py - 110);
        this.portalTransitionTimer = 0;
        this.zoneClears += 1;
        this.events.onZoneCleared(this.run);
      }
    }

    // Movement & Skill Execution (Manual PoE Controls vs Optional Auto-Pilot!)
    this.syncMouseWorld();
    if (this.autoPilot) {
      this.updateAutoPilotAI(dt);
    } else {
      this.updateManualPlayer(dt);
    }

    // Smooth Camera Follow centered on Exile
    const camLerp = 1 - Math.exp(-9 * dt);
    const halfW = this.viewportW * 0.5;
    const halfH = this.viewportH * 0.5;
    const targetCamX = Math.max(halfW, Math.min(WORLD_W - halfW, this.px));
    const targetCamY = Math.max(halfH, Math.min(WORLD_H - halfH, this.py));
    this.camX += (targetCamX - this.camX) * camLerp;
    this.camY += (targetCamY - this.camY) * camLerp;

    // Auto-enter open portal when player walks into it
    if (this.portalOpen && Math.hypot(this.px - this.portalX, this.py - this.portalY) < 34) {
      this.portalTransitionTimer += dt;
      if (this.portalTransitionTimer >= 0.45) {
        this.resetChamber(false);
      }
    } else {
      this.portalTransitionTimer = 0;
    }

    // Pending Echo / Double-Cast queue
    for (let i = this.pendingEchoes.length - 1; i >= 0; i--) {
      const e = this.pendingEchoes[i];
      e.delay -= dt;
      if (e.delay <= 0) {
        this.pendingEchoes.splice(i, 1);
        this.executeSkill(e.skill, e.targetX, e.targetY, true, e.originX, e.originY);
      }
    }

    // Update Boss Telegraphs
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      if (tg.elapsed >= tg.duration) {
        this.telegraphs.splice(i, 1);
        this.shockwaves.push({
          x: tg.x,
          y: tg.y,
          maxRadius: tg.radius,
          color: '#EF4444',
          secondaryColor: '#F59E0B',
          life: 0,
          maxLife: 0.4,
        });
        this.screenShake = Math.max(this.screenShake, 8);
        arpgAudio.playExplode();
        if (Math.hypot(this.px - tg.x, this.py - tg.y) <= tg.radius + 10) {
          this.damageExile(tg.damage);
        }
      }
    }

    this.updateMonsters(dt);
    this.updateProjectiles(dt);
    this.updateEffects(dt);

    const cutoff = this.time - 3.0;
    while (this.damageHistory.length > 0 && this.damageHistory[0].t < cutoff) {
      this.damageHistory.shift();
    }

    // Emit HUD snapshot (~12 Hz)
    if (this.hudTimer >= 0.085) {
      this.hudTimer = 0;
      const liveBoss = this.monsters.find((m) => m.rarity === 'boss');
      const totalDmg3s = this.damageHistory.reduce((s, d) => s + d.dmg, 0);
      this.events.onHudUpdate({
        hp: Math.round(this.hp),
        maxHp: this.build.maxLife,
        ward: Math.round(this.ward),
        maxWard: this.build.maxWard,
        killsInZone: Math.min(this.killsInZone, this.run.killsToBoss),
        killsToBoss: this.run.killsToBoss,
        bossActive: Boolean(liveBoss),
        bossName: liveBoss?.label || this.run.bossName,
        bossHp: liveBoss ? Math.max(0, Math.round(liveBoss.hp)) : 0,
        bossMaxHp: liveBoss ? liveBoss.maxHp : 1,
        bossPhase: liveBoss ? liveBoss.bossPhase : 1,
        activeMonsters: this.monsters.length,
        liveDps: Math.round(totalDmg3s / 3),
        zoneClears: this.zoneClears,
        deaths: this.deaths,
        exileAction: this.exileAction,
        dashCdRemaining: Number(this.dashCd.toFixed(1)),
        dashMaxCd: this.dashMaxCd,
        primaryCdRatio: this.primaryMaxCd > 0 ? Math.min(1, this.primaryCd / this.primaryMaxCd) : 0,
        secondaryCdRatio: this.secondaryMaxCd > 0 ? Math.min(1, this.secondaryCd / this.secondaryMaxCd) : 0,
        flasks: this.flasks.map((f) => ({ ...f })),
        groundLootCount: this.lootBeams.length,
        autoPilot: this.autoPilot,
      });
    }
  }

  private updateManualPlayer(dt: number) {
    const buffs = this.getEffectiveFlaskBuffs();
    const moveSpd = 215 * (this.build.moveSpeed / 100) * buffs.moveSpeedMult;

    let mx = 0;
    let my = 0;
    const wasd = this.getWasdVector();

    if (wasd.x !== 0 || wasd.y !== 0) {
      // Smooth PoE2-style WASD movement
      mx = wasd.x;
      my = wasd.y;
      this.moveTarget = null;
      this.exileAction = 'Moving (WASD)';
    } else if (this.leftMouseDown && !this.keysDown.has('ShiftLeft') && !this.keysDown.has('ShiftRight')) {
      // Holding LMB moves smoothly toward cursor (or attacks if hovering an enemy!)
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
        this.exileAction = 'Moving';
      } else {
        this.moveTarget = null;
      }
    }

    // Apply movement + pillar collision resolution
    this.pvx = mx * moveSpd;
    this.pvy = my * moveSpd;
    if (mx !== 0 || my !== 0) {
      const nextPos = this.resolvePillarPush(this.px + this.pvx * dt, this.py + this.pvy * dt, 15);
      this.px = nextPos.x;
      this.py = nextPos.y;
      this.walkCycle += dt * 11;
      if (this.swingAnim <= 0) {
        this.pFacing = Math.atan2(my, mx);
      }
    }

    // Continuous Skill Casting via Hotkeys (Q / E) or Mouse (Shift+LMB / RMB)!
    if (this.keysDown.has('KeyQ') || (this.leftMouseDown && (this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight')))) {
      this.tryCastPrimary(this.mouseWorldX, this.mouseWorldY);
      this.exileAction = `Casting ${this.build.primarySkill.name}`;
    }
    if (this.rightMouseDown || this.keysDown.has('KeyE')) {
      this.tryCastSecondary(this.mouseWorldX, this.mouseWorldY);
      this.exileAction = `Casting ${this.build.secondarySkill.name}`;
    }

    // Aim character slightly toward cursor when idle
    if (mx === 0 && my === 0) {
      this.pFacing = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);
      if (!this.leftMouseDown && !this.rightMouseDown) {
        this.exileAction = this.portalOpen ? 'Walk into Portal for next chamber' : 'Manual Control (WASD / Click / Q / RMB / Space)';
      }
    }

    // Auto-pickup currency/gold loot beams when walking right over them
    for (let i = this.lootBeams.length - 1; i >= 0; i--) {
      const lb = this.lootBeams[i];
      if (Math.hypot(this.px - lb.x, this.py - lb.y) < 34) {
        this.lootBeams.splice(i, 1);
      }
    }
  }

  private updateAutoPilotAI(dt: number) {
    const buffs = this.getEffectiveFlaskBuffs();
    const moveSpd = 190 * (this.build.moveSpeed / 100) * buffs.moveSpeedMult;

    // Auto-drink Life flask when HP drops below 55%
    if (this.hp < this.build.maxLife * 0.55 && this.flasks[0].charges >= 20 && this.flasks[0].activeRemaining <= 0) {
      this.useFlask(0);
    }
    // Auto-drink Quicksilver/Diamond during boss fights
    if (this.bossSpawned && this.flasks[2].charges >= 20 && this.flasks[2].activeRemaining <= 0) {
      this.useFlask(2);
    }

    // Dodge red telegraphs
    for (const tg of this.telegraphs) {
      const dist = Math.hypot(this.px - tg.x, this.py - tg.y);
      if (dist < tg.radius + 26) {
        const ang = Math.atan2(this.py - tg.y, this.px - tg.x);
        const pos = this.resolvePillarPush(this.px + Math.cos(ang) * moveSpd * 1.3 * dt, this.py + Math.sin(ang) * moveSpd * 1.3 * dt, 15);
        this.px = pos.x;
        this.py = pos.y;
        this.walkCycle += dt * 12;
        this.exileAction = 'Auto-Evading boss slam';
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
      this.exileAction = 'Auto: Entering next chamber portal';
      return;
    }

    let nearest: Monster | null = null;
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
    const idealDist = pSkill.tags.includes('melee') || pSkill.skillId === 'rift_nova' ? Math.max(64, pSkill.aoeRadius * 0.65) : Math.min(250, pSkill.range * 0.72);
    const ang = Math.atan2(nearest.y - this.py, nearest.x - this.px);
    this.pFacing = ang;

    if (bestDist > idealDist + 20) {
      const pos = this.resolvePillarPush(this.px + Math.cos(ang) * moveSpd * dt, this.py + Math.sin(ang) * moveSpd * dt, 15);
      this.px = pos.x;
      this.py = pos.y;
      this.walkCycle += dt * 10;
      this.exileAction = 'Auto: Hunting pack';
    } else {
      this.exileAction = `Auto: Casting ${pSkill.name}`;
    }

    if (bestDist <= Math.max(pSkill.range, pSkill.aoeRadius + 40)) {
      this.tryCastPrimary(nearest.x, nearest.y);
      this.tryCastSecondary(nearest.x, nearest.y);
    }
  }

  private rollHitDamage(skill: CompiledSkillStats): { damage: number; isCrit: boolean } {
    const buffs = this.getEffectiveFlaskBuffs();
    const raw = (skill.minHit + Math.random() * Math.max(1, skill.maxHit - skill.minHit)) * buffs.dmgMult;
    const isCrit = Math.random() * 100 < Math.min(98, skill.critChance + buffs.critBonus);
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
    const ox = customOriginX ?? this.px;
    const oy = customOriginY ?? this.py;
    const baseAngle = Math.atan2(targetY - oy, targetX - ox);

    if (skill.skillId === 'cinder_cleave') {
      const radius = skill.aoeRadius;
      this.slashArcs.push({
        x: ox,
        y: oy,
        angle: baseAngle,
        radius,
        fullRing: skill.novaRingCast,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        life: 0,
        maxLife: 0.28,
      });

      let hitAny = false;
      for (const m of [...this.monsters]) {
        const dx = m.x - ox;
        const dy = m.y - oy;
        const dist = Math.hypot(dx, dy);
        if (dist <= radius + m.radius) {
          if (!skill.novaRingCast) {
            let diff = Math.atan2(dy, dx) - baseAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) > 1.32) continue;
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
        this.fireProjectiles(skill, ox, oy, baseAngle, 'orb');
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
      // Clamp cast distance to skill range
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

    const shape: Projectile['shape'] =
      skill.skillId === 'tempest_lance'
        ? 'spear'
        : skill.skillId === 'sanguine_blades'
        ? 'dagger'
        : 'arrow';
    this.fireProjectiles(skill, ox, oy, baseAngle, shape, skill.novaRingCast);
  }

  private fireProjectiles(
    skill: CompiledSkillStats,
    ox: number,
    oy: number,
    baseAngle: number,
    shape: Projectile['shape'],
    forceRing = false
  ) {
    const count = Math.max(1, Math.min(18, skill.projectiles));
    const speed = shape === 'spear' ? 620 : shape === 'arrow' ? 650 : shape === 'dagger' ? 540 : 460;
    const isRing = forceRing || skill.novaRingCast;

    for (let i = 0; i < count; i++) {
      let ang = baseAngle;
      if (isRing) {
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
    m: Monster,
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

    // Subtle knockback punch on non-boss enemies
    if (m.rarity !== 'boss') {
      const ka = Math.atan2(m.y - this.py, m.x - this.px);
      m.x += Math.cos(ka) * (isCrit ? 8 : 4);
      m.y += Math.sin(ka) * (isCrit ? 8 : 4);
    }

    if (skill.lifeLeechPct > 0) {
      const heal = Math.min(this.build.maxLife * 0.08, finalDmg * (skill.lifeLeechPct / 100));
      this.hp = Math.min(this.build.maxLife, this.hp + heal);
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

    if (this.dmgNumbers.length < 52 || isCrit) {
      this.dmgNumbers.push({
        x: m.x + (Math.random() - 0.5) * 18,
        y: m.y - m.radius - 8,
        vy: isCrit ? -62 : -40,
        text: isCrit ? `${this.formatNum(finalDmg)}!` : this.formatNum(finalDmg),
        color: isCrit ? '#FBBF24' : skill.color,
        isCrit,
        life: 0,
        maxLife: isCrit ? 0.72 : 0.52,
      });
    }

    const pCount = isCrit ? 8 : 4;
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
      if (skill.castOnCritEnabled && !isTriggeredOrEcho && this.cocInternalCd <= 0) {
        this.cocInternalCd = 0.24;
        this.executeSkill(this.build.secondarySkill, m.x, m.y, true, m.x, m.y);
      }
    }
    arpgAudio.playHit(isCrit);

    if (m.hp <= 0) {
      this.handleMonsterDeath(m, skill);
    }
  }

  private handleMonsterDeath(victim: Monster, killingSkill: CompiledSkillStats) {
    const idx = this.monsters.indexOf(victim);
    if (idx === -1) return;
    this.monsters.splice(idx, 1);

    // Refill PoE Flask Charges on every kill!
    const chargeGain = victim.rarity === 'boss' ? 35 : victim.rarity === 'rare' ? 12 : victim.rarity === 'magic' ? 6 : 3;
    for (const fl of this.flasks) {
      fl.charges = Math.min(fl.maxCharges, fl.charges + chargeGain);
    }

    // Leave subtle scorch/blood decal on cathedral flagstones
    if (this.decals.length < 70) {
      this.decals.push({
        x: victim.x,
        y: victim.y,
        r: victim.rarity === 'boss' ? 42 : 16 + Math.random() * 10,
        color: killingSkill.damageType === 'cold' ? '#1E3A5F' : killingSkill.damageType === 'fire' ? '#2B1610' : '#3B0F14',
        alpha: 0.45,
      });
    }

    for (let i = 0; i < (victim.rarity === 'boss' ? 32 : 12); i++) {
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
      isRare: victim.rarity === 'rare',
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
    fromMonster: Monster,
    skill: CompiledSkillStats,
    chainsLeft: number,
    visited: Set<number>
  ) {
    if (chainsLeft <= 0) return;
    let next: Monster | null = null;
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
        if (Math.random() < 0.2) {
          this.particles.push({ x: m.x + (Math.random() - 0.5) * 12, y: m.y, vx: (Math.random() - 0.5) * 20, vy: 18, size: 2.1, color: '#DC2626', life: 0, maxLife: 0.32 });
        }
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

      // Authentic ARPG Aggro Radius (monsters wake up when you approach or strike them!)
      if (!m.aggroed && dist < 440) {
        m.aggroed = true;
      }
      if (!m.aggroed) continue;

      m.facing = ang;
      const slowFactor = m.chillTimer > 0 ? 0.56 : 1;

      if (m.rarity === 'boss') {
        if (m.hp < m.maxHp * 0.5 && m.bossPhase === 1) {
          m.bossPhase = 2;
          this.shockwaves.push({ x: m.x, y: m.y, maxRadius: 185, color: '#EF4444', secondaryColor: '#D4A853', life: 0, maxLife: 0.55 });
        }
        m.bossSlamCd -= dt * slowFactor;
        m.bossBarrageCd -= dt * slowFactor;

        if (m.bossSlamCd <= 0 && dist < 480) {
          m.bossSlamCd = m.bossPhase === 2 ? 2.7 : 3.7;
          this.telegraphs.push({
            x: this.px + (Math.random() - 0.5) * 24,
            y: this.py + (Math.random() - 0.5) * 24,
            radius: this.run.mode === 'pinnacle' ? 92 : 76,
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
            this.projectiles.push({
              x: m.x,
              y: m.y,
              vx: Math.cos(ba) * 245,
              vy: Math.sin(ba) * 245,
              radius: 6,
              skill: this.build.primarySkill,
              fromPlayer: false,
              damage: Math.round(m.damage * 0.85),
              isCrit: false,
              pierceLeft: 0,
              chainLeft: 0,
              forkLeft: 0,
              returning: false,
              canReturn: false,
              hitIds: new Set(),
              life: 0,
              maxLife: 2.3,
              color: '#EF4444',
              secondaryColor: '#F59E0B',
              spinAngle: ba,
              shape: 'enemy_bolt',
            });
          }
        }
      }

      const desiredRange = m.archetype === 'cultist' ? 210 : m.radius + 22;
      if (dist > desiredRange) {
        const nextPos = this.resolvePillarPush(
          m.x + Math.cos(ang) * m.speed * slowFactor * dt,
          m.y + Math.sin(ang) * m.speed * slowFactor * dt,
          m.radius
        );
        m.x = nextPos.x;
        m.y = nextPos.y;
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

  private damageExile(rawDmg: number) {
    if (this.dashInvuln > 0) {
      this.dmgNumbers.push({ x: this.px, y: this.py - 26, vy: -32, text: 'Dash Evade', color: '#38BDF8', isCrit: false, life: 0, maxLife: 0.45 });
      return;
    }

    const evadeChance = Math.min(55, (this.build.evasion / (this.build.evasion + 350)) * 100);
    if (Math.random() * 100 < evadeChance) {
      this.dmgNumbers.push({ x: this.px, y: this.py - 24, vy: -30, text: 'Evade', color: '#34D399', isCrit: false, life: 0, maxLife: 0.45 });
      return;
    }

    const buffs = this.getEffectiveFlaskBuffs();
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
      this.px = WORLD_W * 0.5;
      this.py = WORLD_H - 210;
      this.moveTarget = null;
      this.telegraphs = [];
      for (const f of this.flasks) f.charges = f.maxCharges;
      this.shockwaves.push({ x: this.px, y: this.py, maxRadius: 120, color: '#D4A853', secondaryColor: '#FFFFFF', life: 0, maxLife: 0.45 });
      this.dmgNumbers.push({ x: this.px, y: this.py - 34, vy: -24, text: 'Resurrected at Checkpoint', color: '#D4A853', isCrit: true, life: 0, maxLife: 1.1 });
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
        if (Math.hypot(this.px - p.x, this.py - p.y) < 18) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spinAngle += dt * 16;

      if (
        p.life >= p.maxLife ||
        (!p.returning && (p.x < 35 || p.x > WORLD_W - 35 || p.y < 35 || p.y > WORLD_H - 35 || this.collidesPillar(p.x, p.y, p.radius)))
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (!p.fromPlayer) {
        if (Math.hypot(p.x - this.px, p.y - this.py) < p.radius + 15) {
          this.damageExile(p.damage);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      let consumed = false;
      for (const m of [...this.monsters]) {
        if (p.hitIds.has(m.id)) continue;
        if (Math.hypot(p.x - m.x, p.y - m.y) <= p.radius + m.radius + 4) {
          p.hitIds.add(m.id);
          this.applyHitToMonster(m, p.damage, p.isCrit, p.skill, false);

          if (p.pierceLeft > 0) {
            p.pierceLeft -= 1;
            continue;
          }

          if (p.forkLeft > 0) {
            p.forkLeft -= 1;
            const baseAng = Math.atan2(p.vy, p.vx);
            const spd = Math.hypot(p.vx, p.vy);
            for (const offset of [-0.52, 0.52]) {
              const fa = baseAng + offset;
              this.projectiles.push({
                ...p,
                x: m.x,
                y: m.y,
                vx: Math.cos(fa) * spd,
                vy: Math.sin(fa) * spd,
                forkLeft: 0,
                hitIds: new Set([m.id]),
                life: 0,
                maxLife: 0.6,
              });
            }
            consumed = true;
            break;
          }

          if (p.chainLeft > 0) {
            let nextTarget: Monster | null = null;
            let bestDist = 250;
            for (const cand of this.monsters) {
              if (p.hitIds.has(cand.id)) continue;
              const d = Math.hypot(cand.x - m.x, cand.y - m.y);
              if (d < bestDist) {
                bestDist = d;
                nextTarget = cand;
              }
            }
            if (nextTarget) {
              p.chainLeft -= 1;
              const ca = Math.atan2(nextTarget.y - m.y, nextTarget.x - m.x);
              const spd = Math.hypot(p.vx, p.vy);
              p.vx = Math.cos(ca) * spd;
              p.vy = Math.sin(ca) * spd;
              this.chainArcs.push({
                points: [
                  { x: m.x, y: m.y },
                  { x: (m.x + nextTarget.x) / 2 + (Math.random() - 0.5) * 18, y: (m.y + nextTarget.y) / 2 + (Math.random() - 0.5) * 18 },
                  { x: nextTarget.x, y: nextTarget.y },
                ],
                color: p.color,
                life: 0,
                maxLife: 0.18,
              });
              arpgAudio.playChain();
              continue;
            }
          }

          consumed = true;
          break;
        }
      }
      if (consumed) this.projectiles.splice(i, 1);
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
      dn.y += dn.vy * dt;
      dn.vy *= 0.92;
      if (dn.life >= dn.maxLife) this.dmgNumbers.splice(i, 1);
    }
    for (let i = this.lootBeams.length - 1; i >= 0; i--) {
      this.lootBeams[i].life += dt;
      if (this.lootBeams[i].life >= this.lootBeams[i].maxLife) this.lootBeams.splice(i, 1);
    }
  }

  // === HIGH-CRAFT FULL-SCREEN GOTHIC ARPG RENDERER ===
  render(ctx: CanvasRenderingContext2D, cssW: number, cssH: number) {
    this.viewportW = cssW;
    this.viewportH = cssH;

    const pal = BIOME_PALETTES[this.run.biome];
    const sx = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const sy = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const camLeft = this.camX - cssW * 0.5 + sx;
    const camTop = this.camY - cssH * 0.5 + sy;

    ctx.save();
    ctx.fillStyle = pal.grout;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.translate(-camLeft, -camTop);

    // 1. Visible Flagstone Tiles (Culled to Camera Viewport for crisp 60 FPS!)
    const tile = 64;
    const startX = Math.max(0, Math.floor(camLeft / tile) * tile);
    const endX = Math.min(WORLD_W, camLeft + cssW + tile);
    const startY = Math.max(0, Math.floor(camTop / tile) * tile);
    const endY = Math.min(WORLD_H, camTop + cssH + tile);

    for (let y = startY; y < endY; y += tile) {
      for (let x = startX; x < endX; x += tile) {
        const checker = ((x / tile + y / tile) | 0) % 2 === 0;
        ctx.fillStyle = checker ? pal.floorA : pal.floorB;
        ctx.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
      }
    }

    // 2. Grand Gothic Cathedral Nave Carpet & Gold Mosaic Ritual Circles
    ctx.fillStyle = pal.carpet;
    ctx.fillRect(WORLD_W * 0.5 - 110, 140, 220, WORLD_H - 260);
    ctx.strokeStyle = pal.inlay;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(WORLD_W * 0.5 - 110, 140, 220, WORLD_H - 260);

    // Outer Dungeon Stone Perimeter Wall
    ctx.strokeStyle = pal.wall;
    ctx.lineWidth = 44;
    ctx.strokeRect(22, 22, WORLD_W - 44, WORLD_H - 44);
    ctx.strokeStyle = pal.inlay;
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 46, WORLD_W - 92, WORLD_H - 92);

    // Three Gold Mosaic Sanctum Circles along the Nave
    for (const cy of [250, WORLD_H * 0.52, WORLD_H - 210]) {
      ctx.save();
      ctx.strokeStyle = pal.inlay;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(WORLD_W * 0.5, cy, 155, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(WORLD_W * 0.5, cy, 108, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI * 2 * k) / 8;
        ctx.beginPath();
        ctx.moveTo(WORLD_W * 0.5 + Math.cos(a) * 108, cy + Math.sin(a) * 108);
        ctx.lineTo(WORLD_W * 0.5 + Math.cos(a) * 155, cy + Math.sin(a) * 155);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Floor Scorch & Blood Decals
    for (const d of this.decals) {
      ctx.fillStyle = d.color;
      ctx.globalAlpha = d.alpha;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Click-to-Move Ground Indicator Ring
    if (this.moveClickRing) {
      const alpha = this.moveClickRing.life / 0.35;
      ctx.save();
      ctx.strokeStyle = `rgba(212, 168, 83, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.moveClickRing.x, this.moveClickRing.y, 18 * (1.2 - alpha * 0.5), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Flickering Braziers (Additive Warm Light Pools)
    for (const br of this.braziers) {
      if (br.x < camLeft - 140 || br.x > camLeft + cssW + 140 || br.y < camTop - 140 || br.y > camTop + cssH + 140) continue;
      const flicker = 0.88 + Math.sin(this.time * 8 + br.x * 0.1) * 0.12;
      const g = ctx.createRadialGradient(br.x, br.y, 4, br.x, br.y, 115 * flicker);
      g.addColorStop(0, `${pal.torch}48`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(br.x, br.y, 115 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#251F2E';
      ctx.beginPath();
      ctx.arc(br.x, br.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.torch;
      ctx.beginPath();
      ctx.arc(br.x, br.y, 5 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Stone Columns / Pillars with Gothic Capitals & Shadows
    for (const p of this.pillars) {
      if (p.x < camLeft - 80 || p.x > camLeft + cssW + 80 || p.y < camTop - 80 || p.y > camTop + cssH + 80) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(p.x + 8, p.y + 12, p.r * 1.15, p.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.wall;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.inlay;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner carved relief
      ctx.fillStyle = '#18141F';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 3, p.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Exit Portal
    if (this.portalOpen) {
      ctx.save();
      const pulse = 1 + Math.sin(this.time * 5) * 0.08;
      const pg = ctx.createRadialGradient(this.portalX, this.portalY, 4, this.portalX, this.portalY, 54 * pulse);
      pg.addColorStop(0, '#FEF3C7');
      pg.addColorStop(0.45, '#D4A853BB');
      pg.addColorStop(1, 'transparent');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(this.portalX, this.portalY, 54 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#F5E6C8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(this.portalX, this.portalY, 26 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#F5E6C8';
      ctx.font = '700 12px "Cinzel", serif';
      ctx.textAlign = 'center';
      ctx.fillText('NEXT CHAMBER PORTAL (WALK IN)', this.portalX, this.portalY - 36);
      ctx.restore();
    }

    // 8. Boss Telegraphs
    for (const tg of this.telegraphs) {
      const pct = Math.min(1, tg.elapsed / tg.duration);
      ctx.save();
      ctx.fillStyle = `rgba(220, 38, 38, ${0.14 + pct * 0.25})`;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F87171';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.radius * pct, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Dash Afterimages
    for (const dg of this.dashGhosts) {
      const a = Math.max(0, 1 - dg.life / dg.maxLife) * 0.55;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = dg.color;
      ctx.beginPath();
      ctx.arc(dg.x, dg.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Shockwaves & Solar Pillars
    for (const sw of this.shockwaves) {
      const t = sw.life / sw.maxLife;
      const rad = sw.maxRadius * (0.25 + 0.75 * Math.pow(t, 0.55));
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      if (sw.pillar) {
        const beamW = sw.maxRadius * (0.55 - t * 0.35);
        const grad = ctx.createLinearGradient(sw.x - beamW, 0, sw.x + beamW, 0);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.5, `${sw.color}${Math.round(alpha * 200).toString(16).padStart(2, '0')}`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(sw.x - beamW, sw.y - 520, beamW * 2, 520);
      }

      const rg = ctx.createRadialGradient(sw.x, sw.y, rad * 0.3, sw.x, sw.y, rad);
      rg.addColorStop(0, 'transparent');
      rg.addColorStop(0.75, `${sw.color}${Math.round(alpha * 120).toString(16).padStart(2, '0')}`);
      rg.addColorStop(1, `${sw.secondaryColor}${Math.round(alpha * 230).toString(16).padStart(2, '0')}`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3.2 * alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 11. Slash Arcs
    for (const sa of this.slashArcs) {
      const t = sa.life / sa.maxLife;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalAlpha = alpha;
      const startA = sa.fullRing ? 0 : sa.angle - 1.3;
      const endA = sa.fullRing ? Math.PI * 2 : sa.angle + 1.3;

      ctx.fillStyle = `${sa.secondaryColor}4A`;
      ctx.beginPath();
      ctx.moveTo(sa.x, sa.y);
      ctx.arc(sa.x, sa.y, sa.radius * (0.88 + t * 0.16), startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = sa.color;
      ctx.lineWidth = 11 * alpha + 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, sa.radius * (0.85 + t * 0.16), startA, endA);
      ctx.stroke();

      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 3.5 * alpha;
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, sa.radius * (0.91 + t * 0.14), startA, endA);
      ctx.stroke();
      ctx.restore();
    }

    // 12. Monsters (Culled to Viewport + Articulated Silhouettes)
    for (const m of this.monsters) {
      if (m.x < camLeft - 80 || m.x > camLeft + cssW + 80 || m.y < camTop - 80 || m.y > camTop + cssH + 80) continue;
      this.drawMonster(ctx, m);
    }

    // 13. Articulated Gothic Exile Hero
    this.drawExile(ctx);

    // 14. Projectiles
    for (const p of this.projectiles) {
      if (p.x < camLeft - 60 || p.x > camLeft + cssW + 60 || p.y < camTop - 60 || p.y > camTop + cssH + 60) continue;
      this.drawProjectile(ctx, p);
    }

    // 15. Chain Lightning Arcs
    for (const arc of this.chainArcs) {
      const alpha = Math.max(0, 1 - arc.life / arc.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      arc.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      arc.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.restore();
    }

    // 16. Particles
    for (const pt of this.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 17. Clickable PoE Ground Loot Beams & Filter Plates
    for (const lb of this.lootBeams) {
      if (lb.x < camLeft - 120 || lb.x > camLeft + cssW + 120 || lb.y < camTop - 260 || lb.y > camTop + cssH + 80) continue;
      const fade = lb.life > lb.maxLife - 1.0 ? Math.max(0, (lb.maxLife - lb.life) / 1.0) : 1;
      const beamH = lb.tier === 'unique' ? 250 : lb.tier === 'exalted' ? 210 : lb.tier === 'rare' ? 140 : 95;
      const beamW = lb.tier === 'unique' ? 15 : lb.tier === 'exalted' ? 12 : 8;

      ctx.save();
      ctx.globalAlpha = fade;
      const grad = ctx.createLinearGradient(lb.x, lb.y, lb.x, lb.y - beamH);
      grad.addColorStop(0, lb.color);
      grad.addColorStop(0.55, `${lb.color}55`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(lb.x - beamW / 2, lb.y - beamH, beamW, beamH);

      ctx.strokeStyle = lb.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(lb.x, lb.y, 14, 6, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(lb.label).width;
      ctx.fillStyle = 'rgba(11, 10, 13, 0.9)';
      ctx.fillRect(lb.x - tw / 2 - 7, lb.y - 26, tw + 14, 18);
      ctx.strokeStyle = lb.color;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(lb.x - tw / 2 - 7, lb.y - 26, tw + 14, 18);
      ctx.fillStyle = lb.color;
      ctx.textAlign = 'center';
      ctx.fillText(lb.label, lb.x, lb.y - 13);
      ctx.restore();
    }

    // 18. Floating Damage Numbers
    for (const dn of this.dmgNumbers) {
      const alpha = Math.max(0, 1 - dn.life / dn.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = dn.isCrit ? '700 16px "JetBrains Mono", monospace' : '500 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09080B';
      ctx.fillText(dn.text, dn.x + 1, dn.y + 1);
      ctx.fillStyle = dn.color;
      ctx.fillText(dn.text, dn.x, dn.y);
      ctx.restore();
    }

    ctx.restore();

    // 19. Dynamic Torchlight Vignette around Screen Edges
    const vig = ctx.createRadialGradient(cssW * 0.5, cssH * 0.5, Math.min(cssW, cssH) * 0.34, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, pal.fog);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cssW, cssH);

    // 20. Authentic PoE Corner Minimap Overlay (Top-Right)
    this.drawMinimap(ctx, cssW);
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, cssW: number) {
    const mw = 176;
    const mh = 132;
    const mx = cssW - mw - 16;
    const my = 16;
    const sx = mw / WORLD_W;
    const sy = mh / WORLD_H;

    ctx.save();
    ctx.fillStyle = 'rgba(11, 10, 15, 0.76)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mx, my, mw, mh);

    // Nave carpet line
    ctx.fillStyle = 'rgba(136, 22, 32, 0.25)';
    ctx.fillRect(mx + (WORLD_W * 0.5 - 110) * sx, my + 140 * sy, 220 * sx, (WORLD_H - 260) * sy);

    // Pillars
    ctx.fillStyle = '#4B425E';
    for (const p of this.pillars) {
      ctx.fillRect(mx + p.x * sx - 1.5, my + p.y * sy - 1.5, 3, 3);
    }

    // Monster blips
    for (const m of this.monsters) {
      ctx.fillStyle = m.rarity === 'boss' ? '#EF4444' : m.rarity === 'rare' ? '#EAB308' : m.rarity === 'magic' ? '#60A5FA' : 'rgba(239,68,68,0.65)';
      const r = m.rarity === 'boss' ? 4.2 : m.rarity === 'rare' ? 2.6 : 1.7;
      ctx.beginPath();
      ctx.arc(mx + m.x * sx, my + m.y * sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Unique / Exalted loot stars on minimap!
    for (const lb of this.lootBeams) {
      if (lb.tier === 'unique' || lb.tier === 'exalted') {
        ctx.fillStyle = lb.color;
        ctx.fillRect(mx + lb.x * sx - 2.5, my + lb.y * sy - 2.5, 5, 5);
      }
    }

    // Portal blip
    if (this.portalOpen) {
      ctx.strokeStyle = '#F5E6C8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx + this.portalX * sx, my + this.portalY * sy, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player bright gold arrow/dot
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(mx + this.px * sx, my + this.py * sy, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0B0A0D';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  private drawExile(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.px, this.py);

    // Ground shadow + Subtle Light Aura around Exile
    const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 120);
    aura.addColorStop(0, 'rgba(212, 168, 83, 0.14)');
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active Flask / Ward Auras
    if (this.ward > 0) {
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.flasks[1].activeRemaining > 0) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bob = Math.sin(this.walkCycle) * 2.2;
    const mantle = this.build.origin === 'vanguard' ? '#991B1B' : this.build.origin === 'shadow' ? '#065F46' : '#1E3A8A';

    // Flowing Gothic Cape trailing behind facing direction
    ctx.save();
    ctx.rotate(this.pFacing + Math.PI);
    ctx.fillStyle = mantle;
    ctx.beginPath();
    ctx.moveTo(4, -10);
    ctx.lineTo(24 + Math.sin(this.walkCycle) * 3, -13);
    ctx.lineTo(26, 0);
    ctx.lineTo(24 - Math.sin(this.walkCycle) * 3, 13);
    ctx.lineTo(4, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Armored Shoulders / Pauldrons
    ctx.save();
    ctx.rotate(this.pFacing);
    ctx.fillStyle = '#262230';
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -11, 7, 5, 0.2, 0, Math.PI * 2);
    ctx.ellipse(0, 11, 7, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Weapon held in right hand with animated slash swing!
    const swingOffset = this.swingAnim > 0 ? Math.sin(this.swingAnim * Math.PI) * 1.45 - 0.5 : 0.15;
    ctx.save();
    ctx.rotate(swingOffset);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(31, 6);
    ctx.stroke();
    ctx.strokeStyle = this.build.primarySkill.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(12, 9.5);
    ctx.lineTo(33, 5.5);
    ctx.stroke();
    ctx.restore();

    // Torso & Hooded Helm
    ctx.fillStyle = '#1C1924';
    ctx.beginPath();
    ctx.arc(bob * 0.3, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing Visor Eyes facing forward
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(6, -3, 1.8, 0, Math.PI * 2);
    ctx.arc(6, 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  private drawMonster(ctx: CanvasRenderingContext2D, m: Monster) {
    ctx.save();
    ctx.translate(m.x, m.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, m.radius * 0.8, m.radius * 1.05, m.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rarity Aura
    if (m.rarity !== 'normal') {
      ctx.strokeStyle = m.rarity === 'boss' ? '#DC2626' : m.rarity === 'rare' ? '#EAB308' : '#60A5FA';
      ctx.lineWidth = m.rarity === 'boss' ? 2.8 : 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(m.facing);

    const bodyFill =
      m.hitFlash > 0
        ? '#FEF3C7'
        : m.rarity === 'boss'
        ? '#2B1116'
        : m.archetype === 'cultist'
        ? '#2E1C3F'
        : m.archetype === 'golem'
        ? '#3A2B24'
        : m.archetype === 'knight'
        ? '#2A2C3B'
        : '#3E3A47';

    // Monster Weapon / Staff / Cleaver
    ctx.strokeStyle = m.rarity === 'boss' ? '#F59E0B' : m.archetype === 'cultist' ? '#C084FC' : '#94A3B8';
    ctx.lineWidth = m.rarity === 'boss' ? 4.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(4, m.radius * 0.7);
    ctx.lineTo(m.radius * 1.45, m.radius * 0.45);
    ctx.stroke();

    // Armored Shoulders
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = m.chillTimer > 0 ? '#38BDF8' : m.shockTimer > 0 ? '#93C5FD' : m.rarity === 'boss' ? '#D4A853' : '#605773';
    ctx.lineWidth = m.rarity === 'boss' ? 2.8 : 1.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.radius * 0.92, m.radius * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Boss Iron Crown Spikes
    if (m.rarity === 'boss') {
      ctx.fillStyle = '#D4A853';
      for (const oy of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(m.radius * 0.45, oy - 3);
        ctx.lineTo(m.radius * 0.85, oy);
        ctx.lineTo(m.radius * 0.45, oy + 3);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Glowing Eyes
    ctx.fillStyle = m.rarity === 'boss' ? '#EF4444' : m.rarity === 'rare' ? '#FBBF24' : '#FCA5A5';
    ctx.beginPath();
    ctx.arc(m.radius * 0.45, -m.radius * 0.28, m.rarity === 'boss' ? 3.2 : 1.9, 0, Math.PI * 2);
    ctx.arc(m.radius * 0.45, m.radius * 0.28, m.rarity === 'boss' ? 3.2 : 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // HP Bar above damaged non-boss enemies
    if (m.rarity !== 'boss' && m.hp < m.maxHp) {
      const bw = m.radius * 2.4;
      const pct = Math.max(0, m.hp / m.maxHp);
      ctx.fillStyle = 'rgba(10, 9, 13, 0.88)';
      ctx.fillRect(-bw / 2, -m.radius - 11, bw, 4.5);
      ctx.fillStyle = m.rarity === 'rare' ? '#EAB308' : m.rarity === 'magic' ? '#60A5FA' : '#DC2626';
      ctx.fillRect(-bw / 2, -m.radius - 11, bw * pct, 4.5);
    }

    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const ang = Math.atan2(p.vy, p.vx);

    if (p.shape === 'spear' || p.shape === 'arrow') {
      ctx.rotate(ang);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.shape === 'spear' ? 4 : 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
    } else if (p.shape === 'dagger') {
      ctx.rotate(p.spinAngle);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-4, 4.5);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-4, -4.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = p.secondaryColor;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, p.radius * 2.1);
      rg.addColorStop(0, '#FFFFFF');
      rg.addColorStop(0.45, p.color);
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private formatNum(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
    return `${n}`;
  }
}
